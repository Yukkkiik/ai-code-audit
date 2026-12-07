<?php

namespace App\Services\Ai\Project;

/**
 * Hasil validasi jawaban project: `content` bila lolos, atau daftar kode alasan penolakan (disimpan di
 * `audit_ai_reports.validation_errors`). Kode tidak pernah memuat teks jawaban.
 */
final readonly class ProjectValidation
{
    /**
     * @param  array<string, mixed>|null  $content
     * @param  list<string>  $errors
     */
    private function __construct(public ?array $content, public array $errors) {}

    /**
     * @param  array<string, mixed>  $content
     */
    public static function accepted(array $content): self
    {
        return new self($content, []);
    }

    /**
     * @param  list<string>  $errors
     */
    public static function rejected(array $errors): self
    {
        return new self(null, array_values(array_unique($errors)));
    }

    public function isValid(): bool
    {
        return $this->content !== null;
    }
}
