<?php

namespace Database\Factories;

use App\Enums\AiSource;
use App\Enums\AiStatus;
use App\Models\AuditAiReport;
use App\Models\AuditScan;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<AuditAiReport>
 */
class AuditAiReportFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'audit_scan_id' => AuditScan::factory(),
            'requested_by_user_id' => null,
            'source' => AiSource::Llm,
            'provider' => 'test-provider',
            'model' => 'test-model',
            'prompt_version' => 'project-v1',
            'status' => AiStatus::Completed,
            'content' => [
                'overview' => 'Ringkasan contoh.',
                'sast' => null,
                'sca' => null,
                'next_steps' => ['Tinjau temuan teratas.'],
            ],
            'coverage' => ['sast' => null, 'sca' => null],
        ];
    }
}
