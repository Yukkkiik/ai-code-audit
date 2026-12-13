<?php

namespace App\Providers;

use App\Services\Access\AuditSubmissionLimiter;
use App\Services\Ai\ChatCompletionsLlmClient;
use App\Services\Ai\LlmClient;
use App\Services\Ai\UnconfiguredLlmClient;
use App\Services\Audit\Stages\AuditStageRunners;
use App\Services\Ingestion\DnsHostResolver;
use App\Services\Ingestion\GitUrlValidator;
use App\Services\Ingestion\HostResolver;
use App\Services\Ingestion\RepositoryFileWalker;
use App\Services\Sast\EslintRunner;
use App\Services\Sast\FindingNormalizer;
use App\Services\Sast\HealthScoreCalculator;
use App\Services\Sast\JsTsFileSelector;
use App\Services\Sast\MetricsRunner;
use App\Services\Sast\MetricsStore;
use App\Services\Sast\SastStageRunner;
use App\Services\Sast\SemgrepRunner;
use App\Services\Sast\SnippetReader;
use App\Services\Sca\OsvClient;
use App\Services\Sca\PackageJsonParser;
use App\Services\Sca\PackageLockParser;
use App\Services\Sca\ScaStageRunner;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Middleware\TrustProxies;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use InvalidArgumentException;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->bind(HostResolver::class, DnsHostResolver::class);

        $this->app->when(GitUrlValidator::class)
            ->needs('$allowedHosts')
            ->giveConfig('audit.git.allowed_hosts');

        $this->app->when(RepositoryFileWalker::class)
            ->needs('$ignoredDirectories')
            ->giveConfig('audit.ignored_directories');

        $this->app->bind(JsTsFileSelector::class, fn () => new JsTsFileSelector(
            config('audit.sast.extensions'),
            array_values(array_unique([...config('audit.ignored_directories'), ...config('audit.sast.ignored_directories')])),
            config('audit.sast.ignored_suffixes'),
            config('audit.sast.max_files'),
            config('audit.sast.max_file_bytes'),
        ));

        $this->app->bind(SnippetReader::class, fn () => new SnippetReader(
            config('audit.sast.snippet_max_lines'),
            config('audit.sast.snippet_max_line_chars'),
            config('audit.sast.max_file_bytes'),
        ));

        $this->app->bind(FindingNormalizer::class, fn ($app) => new FindingNormalizer(
            $app->make(SnippetReader::class),
            config('audit.sast.max_findings'),
        ));

        $this->app->when(HealthScoreCalculator::class)
            ->needs('$config')
            ->giveConfig('audit.sast.health');

        $this->app->when(MetricsRunner::class)
            ->needs('$config')
            ->giveConfig('audit.sast.metrics');

        $this->app->when(MetricsStore::class)
            ->needs('$maxFunctionRows')
            ->giveConfig('audit.sast.metrics.max_function_rows');

        $this->app->when(EslintRunner::class)
            ->needs('$config')
            ->giveConfig('audit.sast.eslint');

        $this->app->when(SemgrepRunner::class)
            ->needs('$config')
            ->giveConfig('audit.sast.semgrep');

        $this->app->when(PackageJsonParser::class)
            ->needs('$maxBytes')
            ->giveConfig('audit.sca.max_manifest_bytes');

        $this->app->when(PackageLockParser::class)
            ->needs('$maxBytes')
            ->giveConfig('audit.sca.max_lockfile_bytes');

        $this->app->when(OsvClient::class)
            ->needs('$config')
            ->give(function () {
                $config = config('audit.sca.osv');

                // Hanya https; http diizinkan di environment testing agar dapat diarahkan ke server tiruan.
                if (! str_starts_with((string) $config['base_url'], 'https://') && ! $this->app->environment('testing')) {
                    throw new InvalidArgumentException('URL dasar OSV harus memakai https.');
                }

                return $config;
            });

        // D-05: driver LLM dipilih lewat AI_PROVIDER; provider tidak dikenal baru gagal saat AI dipakai.
        $this->app->bind(LlmClient::class, function ($app) {
            $config = config('audit.ai.llm');

            $config['allow_insecure_url'] = $app->environment('testing');

            return match ($config['provider']) {
                ChatCompletionsLlmClient::PROVIDER => new ChatCompletionsLlmClient($config),
                default => new UnconfiguredLlmClient,
            };
        });

        $this->app->singleton(AuditStageRunners::class, fn ($app) => new AuditStageRunners([
            $app->make(SastStageRunner::class),
            $app->make(ScaStageRunner::class),
        ]));
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->trustConfiguredProxies();

        // Batas umum API (D-02): user per akun, guest per IP (hanya HMAC-nya yang masuk kunci cache).
        RateLimiter::for('api-general', function (Request $request) {
            $user = $request->user();

            return $user !== null
                ? Limit::perMinute(config('audit.rate_limits.user_requests_per_minute'))->by('user:'.$user->id)
                : Limit::perMinute(config('audit.rate_limits.guest_requests_per_minute'))->by('guest:'.AuditSubmissionLimiter::guestFingerprint($request));
        });

        // Ekspor oleh tamu (A-62): PDF dan JSON berbagi satu batas per IP; user login tidak dibatasi tambahan.
        RateLimiter::for('report-export', fn (Request $request) => $request->user() !== null
            ? Limit::none()
            : Limit::perMinute(config('audit.rate_limits.guest_reports_per_minute'))->by('guest-report:'.AuditSubmissionLimiter::guestFingerprint($request)));
    }

    /**
     * Hanya alamat yang ditulis eksplisit yang dipercaya (wildcard dibuang) dan hanya untuk IP klien.
     */
    private function trustConfiguredProxies(): void
    {
        $proxies = array_values(array_diff(
            array_filter(array_map(trim(...), explode(',', (string) config('audit.trusted_proxies')))),
            ['*', '**'],
        ));

        if ($proxies !== []) {
            TrustProxies::at($proxies);
            TrustProxies::withHeaders(Request::HEADER_X_FORWARDED_FOR);
        }
    }
}
