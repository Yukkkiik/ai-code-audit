<?php

namespace App\Http\Resources;

use App\Models\AuditAiReport;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Rekomendasi AI per audit (API_CONTRACT.md §2.4.0). `content` adalah teks LLM yang sudah divalidasi tetapi tetap
 * data tidak tepercaya: wajib di-escape oleh klien dan tidak pernah diterapkan otomatis. `coverage` dihitung
 * backend. `validation_errors` dan latensi tidak dikirim.
 *
 * @mixin AuditAiReport
 */
class AuditAiReportResource extends JsonResource
{
    private const ADVISORY_NOTICE = 'Saran ini bersifat advisory dan wajib ditinjau developer sebelum diterapkan.';

    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'status' => $this->status->value,
            'source' => $this->source->value,
            'content' => $this->content,
            'coverage' => $this->coverage,
            'advisory_notice' => self::ADVISORY_NOTICE,
            'provider' => $this->provider,
            'model' => $this->model,
            'created_at' => $this->created_at?->utc()->toIso8601ZuluString(),
        ];
    }
}
