<?php

namespace App\Http\Requests\Api\V1;

use App\Models\AuditScan;
use App\Services\Audit\AuditAccessGuard;

/**
 * Daftar remediation: hanya pemilik akun (D-04), bukan pemegang token guest.
 */
class ListRemediationsRequest extends ListAuditChildrenRequest
{
    public function authorize(): bool
    {
        /** @var AuditScan $audit */
        $audit = $this->route('audit');

        app(AuditAccessGuard::class)->authorizeOwner($this->user(), $audit);

        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return $this->paginationRules();
    }
}
