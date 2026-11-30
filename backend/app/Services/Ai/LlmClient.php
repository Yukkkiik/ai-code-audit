<?php

namespace App\Services\Ai;

/**
 * Antarmuka tunggal pemanggil LLM. Pemanggil (9.5) mengurus kuota dan penyimpanan; driver hanya mengirim
 * prompt dan mengembalikan teks mentah. Satu panggilan, tanpa retry otomatis (biaya).
 */
interface LlmClient
{
    /**
     * @throws LlmException
     */
    public function complete(RemediationPrompt $prompt): LlmResponse;
}
