<?php

namespace Tests\Feature\Access;

use App\Exceptions\AiQuotaExceededException;
use App\Models\AiUsageLog;
use App\Models\User;
use App\Services\Access\AiQuota;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use LogicException;
use Tests\TestCase;

class AiQuotaTest extends TestCase
{
    use RefreshDatabase;

    private AiQuota $quota;

    protected function setUp(): void
    {
        parent::setUp();

        $this->quota = $this->app->make(AiQuota::class);
        $this->travelTo(Carbon::parse('2026-11-30 10:00:00', 'Asia/Jakarta'));
    }

    public function test_allows_ten_reservations_per_day_and_rejects_the_eleventh_without_changing_the_count(): void
    {
        $user = User::factory()->create();

        for ($i = 0; $i < 10; $i++) {
            $this->quota->reserve($user);
        }

        try {
            $this->quota->reserve($user);
            $this->fail('Reservasi ke-11 harus ditolak.');
        } catch (AiQuotaExceededException $e) {
            $this->assertSame(429, $e->getStatusCode());
        }

        $this->assertSame(10, $this->row($user)->request_count);
    }

    public function test_a_failed_call_gives_the_slot_back(): void
    {
        $user = User::factory()->create();
        for ($i = 0; $i < 3; $i++) {
            $this->quota->succeeded($this->quota->reserve($user));
        }

        $this->quota->failed($this->quota->reserve($user));

        $row = $this->row($user);
        $this->assertSame(3, $row->request_count);
        $this->assertSame(3, $row->success_count);
        $this->assertSame(1, $row->failed_count);
        $this->assertSame(7, $this->quota->status($user)['remaining']);
    }

    public function test_a_static_template_fallback_gives_the_slot_back(): void
    {
        $user = User::factory()->create();

        $this->quota->fellBack($this->quota->reserve($user));

        $row = $this->row($user);
        $this->assertSame(0, $row->request_count);
        $this->assertSame(1, $row->fallback_count);
        $this->assertSame(0, $row->success_count);
    }

    public function test_a_successful_call_keeps_the_slot(): void
    {
        $user = User::factory()->create();

        $this->quota->succeeded($this->quota->reserve($user));

        $row = $this->row($user);
        $this->assertSame(1, $row->request_count);
        $this->assertSame(1, $row->success_count);
    }

    public function test_a_reservation_can_only_be_settled_once(): void
    {
        $user = User::factory()->create();
        $reservation = $this->quota->reserve($user);
        $this->quota->failed($reservation);

        foreach (['succeeded', 'failed', 'fellBack'] as $method) {
            try {
                $this->quota->{$method}($reservation);
                $this->fail("{$method} kedua harus ditolak.");
            } catch (LogicException) {
                // Diharapkan: jatah tidak boleh dikembalikan dua kali.
            }
        }

        $row = $this->row($user);
        $this->assertSame(0, $row->request_count);
        $this->assertSame(1, $row->failed_count);
        $this->assertSame(0, $row->success_count);
        $this->assertSame(0, $row->fallback_count);
    }

    public function test_refund_never_takes_the_count_below_zero(): void
    {
        $user = User::factory()->create();
        $reservation = $this->quota->reserve($user);
        AiUsageLog::query()->where('user_id', $user->id)->update(['request_count' => 0]);

        $this->quota->failed($reservation);

        $this->assertSame(0, $this->row($user)->request_count);
    }

    public function test_quota_resets_on_the_next_jakarta_day(): void
    {
        $user = User::factory()->create();
        for ($i = 0; $i < 10; $i++) {
            $this->quota->reserve($user);
        }

        $this->travelTo(Carbon::parse('2026-11-30 23:59:59', 'Asia/Jakarta'));
        $this->assertSame(0, $this->quota->status($user)['remaining']);

        $this->travelTo(Carbon::parse('2026-12-01 00:00:00', 'Asia/Jakarta'));
        $this->assertSame(10, $this->quota->status($user)['remaining']);
        $this->quota->reserve($user);

        $this->assertSame(2, AiUsageLog::query()->where('user_id', $user->id)->count());
    }

    public function test_refund_goes_to_the_day_the_slot_was_taken_even_after_midnight(): void
    {
        $user = User::factory()->create();
        $this->travelTo(Carbon::parse('2026-11-30 23:59:30', 'Asia/Jakarta'));
        $reservation = $this->quota->reserve($user);

        $this->travelTo(Carbon::parse('2026-12-01 00:00:30', 'Asia/Jakarta'));
        $this->quota->reserve($user);
        $this->quota->failed($reservation);

        $this->assertSame(0, $this->row($user, '2026-11-30')->request_count);
        $this->assertSame(1, $this->row($user, '2026-12-01')->request_count);
    }

    public function test_users_do_not_share_quota(): void
    {
        [$a, $b] = User::factory()->count(2)->create();
        for ($i = 0; $i < 10; $i++) {
            $this->quota->reserve($a);
        }

        $this->quota->reserve($b);

        $this->assertSame(1, $this->row($b)->request_count);
        $this->assertSame(10, $this->row($a)->request_count);
    }

    public function test_status_reports_limit_used_remaining_and_reset_date_without_creating_a_row(): void
    {
        $user = User::factory()->create();

        $this->assertSame(
            ['limit' => 10, 'used' => 0, 'remaining' => 10, 'resets_on' => '2026-12-01'],
            $this->quota->status($user),
        );
        $this->assertSame(0, AiUsageLog::query()->count());

        $this->quota->reserve($user);
        $this->quota->reserve($user);

        $this->assertSame(
            ['limit' => 10, 'used' => 2, 'remaining' => 8, 'resets_on' => '2026-12-01'],
            $this->quota->status($user),
        );
    }

    public function test_remaining_is_never_negative_when_the_limit_is_lowered(): void
    {
        $user = User::factory()->create();
        for ($i = 0; $i < 5; $i++) {
            $this->quota->reserve($user);
        }
        config(['audit.rate_limits.user_ai_requests_per_day' => 3]);

        $status = $this->quota->status($user);

        $this->assertSame(0, $status['remaining']);
        $this->assertSame(5, $status['used']);
        $this->expectException(AiQuotaExceededException::class);
        $this->quota->reserve($user);
    }

    public function test_rejection_carries_seconds_until_midnight_jakarta(): void
    {
        $user = User::factory()->create();
        for ($i = 0; $i < 10; $i++) {
            $this->quota->reserve($user);
        }

        try {
            $this->quota->reserve($user);
            $this->fail('Harus ditolak.');
        } catch (AiQuotaExceededException $e) {
            // 10:00 -> 24:00 WIB = 14 jam.
            $this->assertSame('50400', (string) $e->getHeaders()['Retry-After']);
        }
    }

    private function row(User $user, string $date = '2026-11-30'): AiUsageLog
    {
        return AiUsageLog::query()->where('user_id', $user->id)->whereDate('usage_date', $date)->firstOrFail();
    }
}
