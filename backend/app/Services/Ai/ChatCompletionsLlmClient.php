<?php

namespace App\Services\Ai;

use App\Enums\LlmFailureReason;
use Illuminate\Http\Client\Response;

/**
 * Driver untuk API berformat "chat completions" (`POST {base_url}/chat/completions`, kunci sebagai `Bearer`).
 * Dipakai penyedia seperti DeepSeek lewat agregator; alamat dan model dari `.env`.
 *
 * JSON mode (`response_format: json_object`) hanya menjamin JSON valid, bukan skema lima field: validasi
 * ketat tetap di 9.3. Dapat dimatikan lewat `AI_JSON_MODE=false` bila penyedia menolaknya. `effort`, skema
 * JSON, dan `temperature` sengaja tidak dikirim.
 */
class ChatCompletionsLlmClient extends HttpLlmClient
{
    public const PROVIDER = 'chat_completions';

    protected function provider(): string
    {
        return self::PROVIDER;
    }

    protected function path(): string
    {
        return '/chat/completions';
    }

    protected function authHeaders(): array
    {
        return ['Authorization' => 'Bearer '.$this->config['api_key']];
    }

    protected function body(RemediationPrompt $prompt): array
    {
        $body = [
            'model' => $this->config['model'],
            'max_tokens' => (int) $this->config['max_output_tokens'],
            'messages' => [
                ['role' => 'system', 'content' => $prompt->system],
                ['role' => 'user', 'content' => $prompt->user],
            ],
        ];

        if (! empty($this->config['json_mode'])) {
            $body['response_format'] = ['type' => 'json_object'];
        }

        return $body;
    }

    protected function extract(Response $response, int $latencyMs): LlmResponse
    {
        $status = $response->status();
        $json = $response->json();
        $choice = is_array($json) && is_array($json['choices'] ?? null) ? ($json['choices'][0] ?? null) : null;

        if (! is_array($choice)) {
            throw $this->fail(LlmFailureReason::InvalidResponse, $status);
        }

        $finishReason = $choice['finish_reason'] ?? null;

        if ($finishReason === 'content_filter') {
            throw $this->fail(LlmFailureReason::Refused, $status);
        }

        if ($finishReason === 'length') {
            throw $this->fail(LlmFailureReason::Truncated, $status);
        }

        $text = is_array($choice['message'] ?? null) ? ($choice['message']['content'] ?? null) : null;

        if (! is_string($text) || $text === '') {
            throw $this->fail(LlmFailureReason::InvalidResponse, $status);
        }

        return new LlmResponse(
            text: $text,
            provider: self::PROVIDER,
            model: is_string($json['model'] ?? null) ? $json['model'] : (string) $this->config['model'],
            latencyMs: $latencyMs,
            inputTokens: is_int($json['usage']['prompt_tokens'] ?? null) ? $json['usage']['prompt_tokens'] : null,
            outputTokens: is_int($json['usage']['completion_tokens'] ?? null) ? $json['usage']['completion_tokens'] : null,
        );
    }
}
