<?php

namespace Tests\Feature\Auth;

use App\Exceptions\AiQuotaExceededException;
use App\Models\User;
use App\Services\Access\AiQuota;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;
use Tests\Support\LogsInViaGoogle;
use Tests\TestCase;

class AuthMeQuotaTest extends TestCase
{
    use LogsInViaGoogle, RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->travelTo(Carbon::parse('2026-11-30 10:00:00', 'Asia/Jakarta'));
    }

    public function test_me_includes_ai_quota_for_a_real_login(): void
    {
        $user = User::factory()->create();
        $cookie = $this->loginViaCallback($user);
        $quota = $this->app->make(AiQuota::class);
        $quota->succeeded($quota->reserve($user));
        $quota->succeeded($quota->reserve($user));
        $quota->failed($quota->reserve($user));

        $this->withSessionCookie($cookie)->getJson('/api/v1/auth/me')
            ->assertOk()
            ->assertExactJsonStructure(['data' => [
                'id', 'name', 'email', 'avatar_url',
                'ai_quota' => ['limit', 'used', 'remaining', 'resets_on'],
            ]])
            ->assertJsonPath('data.ai_quota', ['limit' => 10, 'used' => 2, 'remaining' => 8, 'resets_on' => '2026-12-01']);
    }

    public function test_me_does_not_use_up_quota(): void
    {
        $user = User::factory()->create();
        $cookie = $this->loginViaCallback($user);

        $this->withSessionCookie($cookie)->getJson('/api/v1/auth/me')->assertOk();
        $this->withSessionCookie($cookie)->getJson('/api/v1/auth/me')
            ->assertJsonPath('data.ai_quota.used', 0);
    }

    public function test_me_still_requires_login(): void
    {
        $this->withoutSessionCookie()->getJson('/api/v1/auth/me')->assertUnauthorized();
    }

    public function test_exhausted_quota_is_rendered_as_ai_quota_exceeded_with_retry_after(): void
    {
        Route::middleware('api')->get('/api/v1/_test/quota-exceeded', fn () => throw new AiQuotaExceededException(3600));

        $this->getJson('/api/v1/_test/quota-exceeded')
            ->assertStatus(429)
            ->assertJsonPath('error.code', 'AI_QUOTA_EXCEEDED')
            ->assertHeader('Retry-After', '3600');
    }
}
