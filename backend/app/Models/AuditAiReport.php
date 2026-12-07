<?php

namespace App\Models;

use App\Enums\AiSource;
use App\Enums\AiStatus;
use Database\Factories\AuditAiReportFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Rekomendasi AI untuk satu audit (SAST + SCA gabungan, A-51). `content` adalah jawaban LLM yang sudah
 * divalidasi (tetap data tidak tepercaya); `coverage` dihitung backend, bukan oleh LLM.
 */
#[Fillable([
    'audit_scan_id', 'requested_by_user_id', 'source', 'provider', 'model', 'prompt_version',
    'status', 'content', 'coverage', 'validation_errors', 'latency_ms',
])]
class AuditAiReport extends Model
{
    /** @use HasFactory<AuditAiReportFactory> */
    use HasFactory;

    /**
     * @var array<string, string>
     */
    protected $attributes = [
        'status' => 'pending',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'source' => AiSource::class,
            'status' => AiStatus::class,
            'content' => 'array',
            'coverage' => 'array',
            'validation_errors' => 'array',
            'latency_ms' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<AuditScan, $this>
     */
    public function auditScan(): BelongsTo
    {
        return $this->belongsTo(AuditScan::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function requestedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'requested_by_user_id');
    }
}
