<?php

namespace Tests\Unit\Ai;

use App\Enums\LlmFailureReason;
use App\Services\Ai\ChatCompletionsLlmClient;
use App\Services\Ai\FindingPromptInput;
use App\Services\Ai\LlmClient;
use App\Services\Ai\LlmException;
use App\Services\Ai\RemediationPrompt;
use App\Services\Ai\RemediationPromptBuilder;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Factory;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class ChatCompletionsLlmClientTest extends TestCase
{
    private const KEY = 'sk-test-SECRET-abcdef123456';

    private const MODEL = 'deepseek/deepseek-v4.1-flash:free';

    private const OUTPUT = '{"root_cause":"a","impact":"b","recommendation":"c","suggested_code":null,"rationale":"d"}';

    protected function setUp(): void
    {
        parent::setUp();

        Http::preventStrayRequests();
    }

    public function test_sends_the_documented_request_shape(): void
    {
        Http::fake(['api.sandbase.ai/*' => Http::response($this->success())]);

        $this->client()->complete($this->prompt());

        Http::assertSentCount(1);
        Http::assertSent(function (Request $request) {
            $body = $request->data();

            return $request->url() === 'https://api.sandbase.ai/v1/chat/completions'
                && $request->method() === 'POST'
                && $request->header('Authorization') === ['Bearer '.self::KEY]
                && $request->header('x-api-key') === []
                && $body['model'] === self::MODEL
                && $body['max_tokens'] === 4000
                && $body['messages'] === [
                    ['role' => 'system', 'content' => 'SYSTEM TEXT'],
                    ['role' => 'user', 'content' => 'USER TEXT'],
                ]
                && $body['response_format'] === ['type' => 'json_object'];
        });
    }

    public function test_json_mode_can_be_turned_off(): void
    {
        Http::fake(['api.sandbase.ai/*' => Http::response($this->success())]);

        $this->client(['json_mode' => false])->complete($this->prompt());

        Http::assertSent(fn (Request $request) => ! array_key_exists('response_format', $request->data()));
    }

    public function test_does_not_send_parameters_of_other_providers_or_that_cost_extra(): void
    {
        Http::fake(['api.sandbase.ai/*' => Http::response($this->success())]);

        $this->client()->complete($this->prompt());

        Http::assertSent(function (Request $request) {
            foreach (['temperature', 'top_p', 'top_k', 'thinking', 'output_config', 'fallbacks', 'tool_choice', 'tools', 'stream', 'system'] as $key) {
                if (array_key_exists($key, $request->data())) {
                    return false;
                }
            }

            return true;
        });
    }

    public function test_returns_the_raw_text_with_metadata(): void
    {
        Http::fake(['api.sandbase.ai/*' => Http::response($this->success())]);

        $response = $this->client()->complete($this->prompt());

        $this->assertSame(self::OUTPUT, $response->text);
        $this->assertSame('chat_completions', $response->provider);
        $this->assertSame(self::MODEL, $response->model);
        $this->assertSame(120, $response->inputTokens);
        $this->assertSame(45, $response->outputTokens);
        $this->assertGreaterThanOrEqual(0, $response->latencyMs);
    }

    /**
     * @return array<string, array{string, LlmFailureReason}>
     */
    public static function finishReasons(): array
    {
        return [
            'length' => ['length', LlmFailureReason::Truncated],
            'content_filter' => ['content_filter', LlmFailureReason::Refused],
        ];
    }

    #[DataProvider('finishReasons')]
    public function test_truncation_and_filtering_are_reported(string $finishReason, LlmFailureReason $reason): void
    {
        Http::fake(['api.sandbase.ai/*' => Http::response($this->success(finishReason: $finishReason))]);

        $this->assertFails($reason);
    }

    /**
     * @return array<string, array{mixed}>
     */
    public static function malformedBodies(): array
    {
        return [
            'not json' => ['not json'],
            'no choices' => [['choices' => []]],
            'choices not a list' => [['choices' => 'oops']],
            'no message' => [['choices' => [['finish_reason' => 'stop']]]],
            'null content' => [['choices' => [['message' => ['content' => null], 'finish_reason' => 'stop']]]],
            'empty content' => [['choices' => [['message' => ['content' => ''], 'finish_reason' => 'stop']]]],
            'content not a string' => [['choices' => [['message' => ['content' => ['x']], 'finish_reason' => 'stop']]]],
        ];
    }

    #[DataProvider('malformedBodies')]
    public function test_malformed_responses_are_invalid(mixed $body): void
    {
        Http::fake(['api.sandbase.ai/*' => Http::response($body, 200)]);

        $this->assertFails(LlmFailureReason::InvalidResponse);
    }

    /**
     * @return array<string, array{int, LlmFailureReason}>
     */
    public static function httpFailures(): array
    {
        return [
            '429' => [429, LlmFailureReason::RateLimited],
            '500' => [500, LlmFailureReason::UpstreamError],
            '503' => [503, LlmFailureReason::UpstreamError],
            '400' => [400, LlmFailureReason::ClientError],
            '401' => [401, LlmFailureReason::ClientError],
            '402' => [402, LlmFailureReason::ClientError],
            '302' => [302, LlmFailureReason::ClientError],
        ];
    }

    #[DataProvider('httpFailures')]
    public function test_http_failures_map_to_a_reason_and_are_not_retried(int $status, LlmFailureReason $reason): void
    {
        Http::fake(['api.sandbase.ai/*' => Http::response(['error' => 'LEAK '.self::KEY], $status)]);

        $this->assertFails($reason);
        Http::assertSentCount(1);
    }

    public function test_timeout_and_connection_failures_are_reported_and_not_retried(): void
    {
        foreach ([['cURL error 28: Operation timed out', LlmFailureReason::Timeout], ['cURL error 6: Could not resolve host', LlmFailureReason::Connection]] as [$message, $reason]) {
            $calls = 0;
            Http::fake(['api.sandbase.ai/*' => function () use (&$calls, $message) {
                $calls++;

                throw new ConnectionException($message);
            }]);

            $this->assertFails($reason);
            $this->assertSame(1, $calls);
            Http::swap(new Factory);
            Http::preventStrayRequests();
        }
    }

    public function test_missing_key_and_insecure_url_fail_before_any_request(): void
    {
        $this->assertFails(LlmFailureReason::NotConfigured, $this->client(['api_key' => '']));
        $this->assertFails(LlmFailureReason::NotConfigured, $this->client(['api_key' => null]));
        $this->assertFails(LlmFailureReason::NotConfigured, $this->client(['base_url' => 'http://llm.example.test/v1']));

        Http::assertNothingSent();
    }

    public function test_missing_model_fails_before_any_request(): void
    {
        $this->assertFails(LlmFailureReason::NotConfigured, $this->client(['model' => '']));
        $this->assertFails(LlmFailureReason::NotConfigured, $this->client(['model' => null]));

        Http::assertNothingSent();
    }

    public function test_an_unknown_provider_fails_only_when_the_client_is_used(): void
    {
        config(['audit.ai.llm.provider' => 'does-not-exist']);

        $this->assertFails(LlmFailureReason::NotConfigured, $this->app->make(LlmClient::class));
        Http::assertNothingSent();
    }

    public function test_the_prompt_from_the_builder_is_sent_unchanged(): void
    {
        Http::fake(['api.sandbase.ai/*' => Http::response($this->success())]);
        $prompt = (new RemediationPromptBuilder)->build(new FindingPromptInput(
            tool: 'semgrep', ruleId: 'r', severity: 'high', category: 'security', cwe: null,
            filePath: 'a.js', lineStart: 1, lineEnd: 1, message: 'm', codeSnippet: 'eval(x)',
        ));

        $this->client()->complete($prompt);

        Http::assertSent(fn (Request $r) => $r->data()['messages'][0]['content'] === $prompt->system && $r->data()['messages'][1]['content'] === $prompt->user);
    }

    public function test_the_api_key_never_reaches_exceptions_or_logs(): void
    {
        Log::spy();
        Http::fake(['api.sandbase.ai/*' => Http::response(['error' => 'bad '.self::KEY.' USER TEXT'], 500)]);

        try {
            $this->client()->complete($this->prompt());
            $this->fail('Harus gagal.');
        } catch (LlmException $e) {
            $this->assertStringNotContainsString(self::KEY, $e->getMessage().$e->getTraceAsString());
            $this->assertStringNotContainsString('bad', $e->getMessage());
        }

        Log::shouldHaveReceived('warning')->atLeast()->once()->withArgs(function (string $message, array $context = []) {
            $logged = $message.json_encode($context);

            return ! str_contains($logged, self::KEY) && ! str_contains($logged, 'USER TEXT') && ! str_contains($logged, 'SYSTEM TEXT');
        });
    }

    public function test_container_resolves_this_driver_for_the_chat_completions_provider(): void
    {
        config(['audit.ai.llm.provider' => 'chat_completions']);

        $this->assertInstanceOf(ChatCompletionsLlmClient::class, $this->app->make(LlmClient::class));
    }

    private function assertFails(LlmFailureReason $reason, ?LlmClient $client = null): void
    {
        try {
            ($client ?? $this->client())->complete($this->prompt());
            $this->fail('Harus gagal dengan '.$reason->value);
        } catch (LlmException $e) {
            $this->assertSame($reason, $e->reason);
            $this->assertSame($reason->message(), $e->getMessage());
        }
    }

    /**
     * @param  array<string, mixed>  $override
     */
    private function client(array $override = []): ChatCompletionsLlmClient
    {
        return new ChatCompletionsLlmClient(array_merge([
            'api_key' => self::KEY,
            'model' => self::MODEL,
            'base_url' => 'https://api.sandbase.ai/v1',
            'timeout_seconds' => 60,
            'connect_timeout_seconds' => 5,
            'max_output_tokens' => 4000,
            'json_mode' => true,
            'allow_insecure_url' => false,
        ], $override));
    }

    private function prompt(): RemediationPrompt
    {
        return new RemediationPrompt('SYSTEM TEXT', 'USER TEXT', 'remediation-v1');
    }

    /**
     * @return array<string, mixed>
     */
    private function success(string $finishReason = 'stop'): array
    {
        return [
            'id' => 'cmpl-1',
            'object' => 'chat.completion',
            'model' => self::MODEL,
            'choices' => [['index' => 0, 'message' => ['role' => 'assistant', 'content' => self::OUTPUT], 'finish_reason' => $finishReason]],
            'usage' => ['prompt_tokens' => 120, 'completion_tokens' => 45, 'total_tokens' => 165],
        ];
    }
}
