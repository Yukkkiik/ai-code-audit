<?php

namespace Tests\Feature;

use Tests\TestCase;

class CorsTest extends TestCase
{
    public function test_api_does_not_allow_cross_origin_requests(): void
    {
        $origin = ['Origin' => 'https://situs-lain.example'];

        $this->getJson('/api/v1/auth/me', $origin)->assertHeaderMissing('Access-Control-Allow-Origin');
        $this->options('/api/v1/audits', [], $origin + ['Access-Control-Request-Method' => 'POST'])
            ->assertHeaderMissing('Access-Control-Allow-Origin');
    }
}
