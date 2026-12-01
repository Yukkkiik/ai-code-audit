<?php

namespace App\Services\Ai;

use App\Enums\AiSource;
use App\Enums\AiStatus;
use App\Enums\LlmFailureReason;
use App\Exceptions\AiUpstreamException;
use App\Models\AiRefactoring;
use App\Models\ScanFinding;
use App\Models\User;
use App\Models\Vulnerability;
use App\Services\Access\AiQuota;
use App\Services\Sca\CombinedFixResolver;
use Illuminate\Support\Facades\Log;

/**
 * Satu permintaan AI remediation sinkron (D-11): kuota → prompt → LLM → validasi → simpan, dengan fallback
 * template statis (9.4). Kuota hanya terpakai bila jawaban LLM lolos validasi (D-03). Isi prompt dan jawaban
 * tidak pernah dicatat di log.
 */
class RemediationService
{
    public function __construct(
        private readonly AiQuota $quota,
        private readonly RemediationPromptBuilder $builder,
        private readonly LlmClient $llm,
        private readonly RemediationOutputValidator $validator,
        private readonly StaticRemediationTemplates $templates,
        private readonly CombinedFixResolver $fixResolver,
    ) {}

    /**
     * @throws AiUpstreamException LLM gagal/ditolak dan tidak ada template (baris tetap tersimpan)
     */
    public function request(User $user, ScanFinding|Vulnerability $target): AiRefactoring
    {
        $input = $target instanceof ScanFinding ? $this->findingInput($target) : $this->vulnerabilityInput($target);
        $reservation = $this->quota->reserve($user);
        $settle = fn () => $this->quota->failed($reservation);

        try {
            $this->extendTimeLimit();

            $response = null;
            $failure = null;
            $errors = null;

            try {
                $response = $this->llm->complete($this->builder->build($input));
                $validation = $this->validator->validate($response->text, $input);

                if ($validation->isValid()) {
                    $settle = fn () => $this->quota->succeeded($reservation);

                    return $this->store($user, $target, [
                        'source' => AiSource::Llm, 'status' => AiStatus::Completed,
                        'provider' => $response->provider, 'model' => $response->model, 'latency_ms' => $response->latencyMs,
                        'prompt_version' => RemediationPromptBuilder::VERSION,
                    ] + $this->outputColumns($validation->output));
                }

                $errors = $validation->errors;
            } catch (LlmException $e) {
                $failure = $e->reason;
                Log::warning('AI remediation: panggilan LLM gagal.', ['reason' => $e->reason->value, 'http_status' => $e->httpStatus, 'target' => $this->targetLabel($target)]);
            }

            $template = $input instanceof FindingPromptInput ? $this->templates->forFinding($input) : $this->templates->forVulnerability($input);

            if ($template !== null) {
                $settle = fn () => $this->quota->fellBack($reservation);

                return $this->store($user, $target, [
                    'source' => AiSource::StaticTemplate, 'status' => AiStatus::Completed,
                    'prompt_version' => StaticRemediationTemplates::VERSION, 'validation_errors' => $errors,
                ] + $this->outputColumns($template));
            }

            $this->store($user, $target, [
                'source' => AiSource::Llm,
                'status' => $errors !== null ? AiStatus::RejectedValidation : AiStatus::Failed,
                'provider' => $response->provider ?? config('audit.ai.llm.provider'),
                'model' => $response->model ?? config('audit.ai.llm.model'),
                'latency_ms' => $response?->latencyMs,
                'prompt_version' => RemediationPromptBuilder::VERSION,
                'validation_errors' => $errors,
            ]);

            throw new AiUpstreamException($failure === LlmFailureReason::Timeout);
        } finally {
            // Exception tak terduga tetap mengembalikan jatah (default `failed`).
            $settle();
        }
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

    private function findingInput(ScanFinding $finding): FindingPromptInput
    {
        return new FindingPromptInput(
            tool: $finding->tool->value,
            ruleId: $finding->rule_id,
            severity: $finding->severity->value,
            category: $finding->category->value,
            cwe: $finding->cwe,
            filePath: $finding->file_path,
            lineStart: $finding->line_start,
            lineEnd: $finding->line_end,
            message: $finding->message,
            codeSnippet: $finding->code_snippet,
        );
    }

    private function vulnerabilityInput(Vulnerability $vulnerability): VulnerabilityPromptInput
    {
        $vulnerability->loadMissing('dependency');

        return new VulnerabilityPromptInput(
            osvId: $vulnerability->osv_id,
            aliases: $vulnerability->aliases ?? [],
            severityLabel: $vulnerability->severity_label?->value,
            summary: $vulnerability->summary,
            details: $vulnerability->details,
            packageName: $vulnerability->dependency->name,
            combinedFix: $this->fixResolver->resolve($vulnerability),
        );
    }

    /**
     * @return array<string, string|null>
     */
    private function outputColumns(RemediationOutput $output): array
    {
        return [
            'root_cause' => $output->rootCause,
            'impact' => $output->impact,
            'recommendation' => $output->recommendation,
            'suggested_code' => $output->suggestedCode,
            'rationale' => $output->rationale,
        ];
    }

    /**
     * @param  array<string, mixed>  $columns
     */
    private function store(User $user, ScanFinding|Vulnerability $target, array $columns): AiRefactoring
    {
        $finding = $target instanceof ScanFinding;

        return AiRefactoring::create($columns + [
            'audit_scan_id' => $target->audit_scan_id,
            'scan_finding_id' => $finding ? $target->id : null,
            'vulnerability_id' => $finding ? null : $target->id,
            'requested_by_user_id' => $user->id,
            'original_code' => $finding ? $target->code_snippet : null,
        ]);
    }

    private function targetLabel(ScanFinding|Vulnerability $target): string
    {
        return ($target instanceof ScanFinding ? 'finding:' : 'vulnerability:').$target->id;
    }
}
