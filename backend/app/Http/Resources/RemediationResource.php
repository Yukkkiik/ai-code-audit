<?php

namespace App\Http\Resources;

use App\Models\AiRefactoring;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Satu AI remediation (API_CONTRACT.md §2.4). Teks jawaban dan `original_code` adalah data tidak tepercaya:
 * dikirim apa adanya dan wajib di-escape oleh klien; `suggested_code` tidak pernah diterapkan otomatis.
 * `validation_errors` dan latensi tidak dikirim.
 *
 * @mixin AiRefactoring
 */
class RemediationResource extends JsonResource
{
    public const ADVISORY_NOTICE = 'Saran ini bersifat advisory dan wajib ditinjau developer sebelum diterapkan.';

    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'source' => $this->source->value,
            'status' => $this->status->value,
            'target' => $this->scan_finding_id !== null
                ? ['type' => 'finding', 'id' => $this->scan_finding_id]
                : ['type' => 'vulnerability', 'id' => $this->vulnerability_id],
            'original_code' => $this->original_code,
            'suggested_code' => $this->suggested_code,
            'root_cause' => $this->root_cause,
            'impact' => $this->impact,
            'recommendation' => $this->recommendation,
            'rationale' => $this->rationale,
            'advisory_notice' => self::ADVISORY_NOTICE,
            'provider' => $this->provider,
            'model' => $this->model,
            'created_at' => $this->created_at?->utc()->toIso8601ZuluString(),
        ];
    }
}
