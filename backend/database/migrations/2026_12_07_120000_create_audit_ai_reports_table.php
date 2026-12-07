<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Rekomendasi AI per audit (A-51): satu baris per audit. `unique(audit_scan_id)` membuat klaim atomik,
     * sehingga permintaan bersamaan tidak memakai dua kuota.
     */
    public function up(): void
    {
        Schema::create('audit_ai_reports', function (Blueprint $table) {
            $table->id();
            $table->foreignId('audit_scan_id')->unique()->constrained()->cascadeOnDelete();
            $table->foreignId('requested_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('source', 20);
            $table->string('provider', 50)->nullable();
            $table->string('model', 100)->nullable();
            $table->string('prompt_version', 20);
            $table->string('status', 25)->default('pending');
            $table->json('content')->nullable();
            $table->json('coverage')->nullable();
            $table->json('validation_errors')->nullable();
            $table->unsignedInteger('latency_ms')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('audit_ai_reports');
    }
};
