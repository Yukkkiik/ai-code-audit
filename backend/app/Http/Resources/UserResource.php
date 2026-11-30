<?php

namespace App\Http\Resources;

use App\Models\User;
use App\Services\Access\AiQuota;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Profil user untuk `GET /auth/me` (API_CONTRACT.md §2.2). `google_id` tidak pernah dikirim.
 *
 * @mixin User
 */
class UserResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'avatar_url' => $this->avatar_url,
            'ai_quota' => app(AiQuota::class)->status($this->resource),
        ];
    }
}
