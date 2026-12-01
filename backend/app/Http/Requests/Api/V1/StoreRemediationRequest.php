<?php

namespace App\Http\Requests\Api\V1;

use App\Models\AuditScan;
use App\Models\ScanFinding;
use App\Models\Vulnerability;
use App\Services\Audit\AuditAccessGuard;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Tepat satu target milik audit ini. Akses (pemilik akun, D-04) diperiksa SEBELUM validasi.
 */
class StoreRemediationRequest extends FormRequest
{
    public function authorize(): bool
    {
        app(AuditAccessGuard::class)->authorizeOwner($this->user(), $this->audit());

        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $audit = $this->audit()->id;

        return [
            'finding_id' => ['required_without:vulnerability_id', 'prohibits:vulnerability_id', 'integer', Rule::exists('scan_findings', 'id')->where('audit_scan_id', $audit)],
            'vulnerability_id' => ['required_without:finding_id', 'integer', Rule::exists('vulnerabilities', 'id')->where('audit_scan_id', $audit)],
        ];
    }

    public function target(): ScanFinding|Vulnerability
    {
        $findingId = $this->validated('finding_id');

        return $findingId !== null
            ? $this->audit()->findings()->findOrFail($findingId)
            : $this->audit()->vulnerabilities()->findOrFail($this->validated('vulnerability_id'));
    }

    private function audit(): AuditScan
    {
        /** @var AuditScan */
        return $this->route('audit');
    }
}
