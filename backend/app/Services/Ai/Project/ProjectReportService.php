<?php

namespace App\Services\Ai\Project;

use App\Enums\AiSource;
use App\Enums\AiStatus;
use App\Enums\AuditStatus;
use App\Enums\LlmFailureReason;
use App\Exceptions\AiReportInProgressException;
use App\Exceptions\AiUpstreamException;
use App\Models\AuditAiReport;
use App\Models\AuditScan;
use App\Models\User;
use App\Services\Access\AiQuota;
use App\Services\Ai\LlmClient;
use App\Services\Ai\LlmException;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpException;

/**
 * Rekomendasi AI per audit, sinkron (A-51, D-11): satu permintaan = satu rekomendasi gabungan SAST + SCA = satu
 * kuota. Hasil yang sudah ada dikembalikan tanpa kuota dan tanpa memanggil LLM. Tanpa template fallback: bila LLM
 * gagal atau jawabannya ditolak validator, baris ditandai gagal, kuota dikembalikan (D-03), dan permintaan baru
 * boleh mencoba lagi. Isi prompt dan jawaban tidak pernah dicatat di log.
 */
class ProjectReportService
{
    public function __construct(
        private readonly AiQuota $quota,
        private readonly ProjectReportSelector $selector,
        private readonly ProjectPromptBuilder $builder,
        private readonly LlmClient $llm,
        private readonly ProjectOutputValidator $validator,
    ) {}

    /**
     * @return array{0: AuditAiReport, 1: bool} laporan dan apakah baru dibuat (memakai kuota)
     *
     * @throws HttpException 409 audit belum selesai
     * @throws AiReportInProgressException laporan audit ini sedang diproses
     * @throws ValidationException tidak ada yang dapat dibuatkan rekomendasi
     * @throws AiUpstreamException LLM gagal atau jawaban ditolak (baris tetap tersimpan)
     */
    public function request(User $user, AuditScan $audit): array
    {
        $existing = AuditAiReport::where('audit_scan_id', $audit->id)->first();

        if ($existing?->status === AiStatus::Completed) {
            return [$existing, false];
        }

        if ($existing?->status === AiStatus::Pending) {
            throw new AiReportInProgressException;
        }

        if (! in_array($audit->status, [AuditStatus::Completed, AuditStatus::Partial], true)) {
            throw new HttpException(409);
        }

        $input = $this->selector->select($audit);

        if (($input->sast['total'] ?? 0) === 0 && ($input->sca['advisories_total'] ?? 0) === 0) {
            throw ValidationException::withMessages(['audit' => ['Tidak ada temuan atau kerentanan untuk dibuatkan rekomendasi.']]);
        }

        $reservation = $this->quota->reserve($user);
        $settle = fn () => $this->quota->failed($reservation);
        $report = null;

        try {
            $report = $this->claim($user, $audit, $existing, $input);
            $this->extendTimeLimit();

            $response = null;
            $failure = null;
            $errors = null;

            try {
                $response = $this->llm->complete($this->builder->build($input));
                $validation = $this->validator->validate($response->text, $input);

                if ($validation->isValid()) {
                    $settle = fn () => $this->quota->succeeded($reservation);

                    $report->update([
                        'status' => AiStatus::Completed, 'content' => $validation->content,
                        'provider' => $response->provider, 'model' => $response->model, 'latency_ms' => $response->latencyMs,
                    ]);

                    return [$report, true];
                }

                $errors = $validation->errors;
            } catch (LlmException $e) {
                $failure = $e->reason;
                Log::warning('AI report: panggilan LLM gagal.', ['reason' => $e->reason->value, 'http_status' => $e->httpStatus, 'audit' => $audit->id]);
            }

            $report->update([
                'status' => $errors !== null ? AiStatus::RejectedValidation : AiStatus::Failed,
                'provider' => $response->provider ?? config('audit.ai.llm.provider'),
                'model' => $response->model ?? config('audit.ai.llm.model'),
                'latency_ms' => $response?->latencyMs,
                'validation_errors' => $errors,
            ]);

            throw new AiUpstreamException($failure === LlmFailureReason::Timeout);
        } finally {
            // Exception tak terduga tidak boleh meninggalkan baris `pending` (akan terbaca sebagai "sedang diproses").
            if ($report?->status === AiStatus::Pending) {
                $report->update(['status' => AiStatus::Failed]);
            }

            $settle();
        }
    }

    /**
     * Mengklaim baris audit ini secara atomik: `unique(audit_scan_id)` untuk baris baru, kunci baris untuk
     * percobaan ulang setelah gagal. Kalah balapan = laporan sedang diproses.
     */
    private function claim(User $user, AuditScan $audit, ?AuditAiReport $existing, ProjectReportInput $input): AuditAiReport
    {
        $attributes = [
            'requested_by_user_id' => $user->id, 'source' => AiSource::Llm,
            'provider' => config('audit.ai.llm.provider'), 'model' => config('audit.ai.llm.model'),
            'prompt_version' => ProjectPromptBuilder::VERSION, 'status' => AiStatus::Pending,
            'content' => null, 'coverage' => $input->coverage(), 'validation_errors' => null, 'latency_ms' => null,
        ];

        if ($existing === null) {
            try {
                return AuditAiReport::create($attributes + ['audit_scan_id' => $audit->id]);
            } catch (UniqueConstraintViolationException) {
                throw new AiReportInProgressException;
            }
        }

        return DB::transaction(function () use ($existing, $attributes) {
            $row = AuditAiReport::whereKey($existing->id)->lockForUpdate()->first();

            if ($row === null || ! in_array($row->status, [AiStatus::Failed, AiStatus::RejectedValidation], true)) {
                throw new AiReportInProgressException;
            }

            return tap($row)->update($attributes);
        });
    }

    /**
     * Request sinkron menunggu LLM; batas waktu PHP web (sering 30 dtk) tidak boleh memotongnya sebelum
     * `finally` menyelesaikan kuota.
     */
    private function extendTimeLimit(): void
    {
        $llm = config('audit.ai.llm');

        set_time_limit((int) $llm['timeout_seconds'] + (int) $llm['connect_timeout_seconds'] + 30);
    }
}
