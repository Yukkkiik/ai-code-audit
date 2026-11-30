<?php

namespace App\Services\Ai;

use App\Enums\LlmFailureReason;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * Kerangka driver LLM berbasis HTTP: satu request tanpa retry, pemetaan kegagalan ke
 * `LlmFailureReason`, dan log yang tidak memuat kunci, prompt, maupun isi respons. Driver hanya
 * menentukan alamat, header, body, dan cara membaca respons sukses.
 */
abstract class HttpLlmClient implements LlmClient
{
    /**
     * @param  array<string, mixed>  $config
     */
    public function __construct(protected readonly array $config) {}

    abstract protected function provider(): string;

    abstract protected function path(): string;

    /**
     * @return array<string, string>
     */
    abstract protected function authHeaders(): array;

    /**
     * @return array<string, mixed>
     */
    abstract protected function body(RemediationPrompt $prompt): array;

    /**
     * Membaca respons HTTP sukses.
     *
     * @throws LlmException
     */
    abstract protected function extract(Response $response, int $latencyMs): LlmResponse;

    public function complete(RemediationPrompt $prompt): LlmResponse
    {
        $this->assertConfigured();

        $startedAt = hrtime(true);

        try {
            $response = Http::baseUrl(rtrim((string) $this->config['base_url'], '/'))
                ->withHeaders($this->authHeaders())
                ->withoutRedirecting()
                ->acceptJson()
                ->asJson()
                ->timeout((float) $this->config['timeout_seconds'])
                ->connectTimeout((float) $this->config['connect_timeout_seconds'])
                ->post($this->path(), $this->body($prompt));
        } catch (ConnectionException $e) {
            $reason = str_contains($e->getMessage(), 'cURL error 28') || str_contains($e->getMessage(), 'timed out')
                ? LlmFailureReason::Timeout
                : LlmFailureReason::Connection;

            throw $this->fail($reason);
        }

        $status = $response->status();

        if (! $response->successful()) {
            throw $this->fail(match (true) {
                $status === 429 => LlmFailureReason::RateLimited,
                $status >= 500 => LlmFailureReason::UpstreamError,
                default => LlmFailureReason::ClientError,
            }, $status);
        }

        return $this->extract($response, (int) round((hrtime(true) - $startedAt) / 1_000_000));
    }

    private function assertConfigured(): void
    {
        $key = $this->config['api_key'] ?? null;
        $model = $this->config['model'] ?? null;
        $secure = str_starts_with((string) $this->config['base_url'], 'https://');

        if (! is_string($key) || $key === '' || ! is_string($model) || $model === '' || (! $secure && empty($this->config['allow_insecure_url']))) {
            throw $this->fail(LlmFailureReason::NotConfigured);
        }
    }

    /**
     * Log hanya memuat alasan, status HTTP, provider, dan model.
     */
    protected function fail(LlmFailureReason $reason, ?int $status = null): LlmException
    {
        Log::warning('LlmClient: pemanggilan LLM gagal.', [
            'provider' => $this->provider(),
            'reason' => $reason->value,
            'status' => $status,
            'model' => $this->config['model'] ?? null,
        ]);

        return new LlmException($reason, $status);
    }
}
