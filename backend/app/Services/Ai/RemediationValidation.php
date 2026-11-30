<?php

namespace App\Services\Ai;

/**
 * Hasil validasi: `output` bila lolos, atau daftar kode alasan penolakan (disimpan di
 * `ai_refactorings.validation_errors`). Kode tidak pernah memuat teks jawaban.
 */
final readonly class RemediationValidation
{
    /**
     * @param  list<string>  $errors
     */
    private function __construct(
        public ?RemediationOutput $output,
        public array $errors,
    ) {}

    public static function accepted(RemediationOutput $output): self
    {
        return new self($output, []);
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
        return $this->output !== null;
    }
}
