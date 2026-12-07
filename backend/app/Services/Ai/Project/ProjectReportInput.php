<?php

namespace App\Services\Ai\Project;

use App\Services\Ai\RemediationOutputValidator;

/**
 * Data satu audit untuk rekomendasi project (A-51): sebagian temuan SAST dan sebagian advisori unik SCA yang
 * dikirim ke LLM, ditambah jumlah seluruhnya agar cakupan dapat ditulis jujur. `null` = tahap tidak punya hasil.
 * Semua teks sudah dibersihkan oleh ProjectReportSelector; teks repo dan advisori tetap tidak tepercaya.
 *
 * @phpstan-type Finding array{id: int, tool: string, rule_id: string, severity: string, file_path: string, line_start: int, message: string, code_snippet: ?string}
 * @phpstan-type Package array{name: string, installed_version: string, fix_version: ?string}
 * @phpstan-type Advisory array{osv_id: string, severity: string, summary: ?string, packages_total: int, packages: list<Package>}
 */
final readonly class ProjectReportInput
{
    private const SOFT_SNIPPET_CHARS = 200;

    /**
     * @param  array{total: int, by_severity: array<string, int>, top_rules: list<array{rule_id: string, count: int}>, findings: list<Finding>}|null  $sast
     * @param  array{advisories_total: int, vulnerability_rows_total: int, by_severity: array<string, int>, advisories: list<Advisory>}|null  $sca
     */
    public function __construct(public ?array $sast, public ?array $sca) {}

    /**
     * Jumlah yang benar-benar dikirim; dihitung dari isi, sehingga selalu cocok dengan prompt.
     *
     * @return array{sast: array{findings_total: int, findings_included: int}|null, sca: array{advisories_total: int, advisories_included: int, vulnerability_rows_total: int}|null}
     */
    public function coverage(): array
    {
        return [
            'sast' => $this->sast === null ? null : ['findings_total' => $this->sast['total'], 'findings_included' => count($this->sast['findings'])],
            'sca' => $this->sca === null ? null : [
                'advisories_total' => $this->sca['advisories_total'],
                'advisories_included' => count($this->sca['advisories']),
                'vulnerability_rows_total' => $this->sca['vulnerability_rows_total'],
            ],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function promptData(): array
    {
        $coverage = $this->coverage();

        return [
            'type' => 'project_audit',
            'sast' => $this->sast === null ? null : [
                'coverage' => $coverage['sast'],
                'by_severity' => $this->sast['by_severity'],
                'top_rules' => $this->sast['top_rules'],
                'findings' => $this->sast['findings'],
            ],
            'sca' => $this->sca === null ? null : [
                'coverage' => $coverage['sca'],
                'by_severity' => $this->sca['by_severity'],
                'advisories' => $this->sca['advisories'],
            ],
        ];
    }

    /**
     * Mengecilkan isi sampai ukuran JSON prompt muat: potong cuplikan kode, buang cuplikan, lalu buang item
     * paling bawah. Cakupan mengikuti isi, sehingga tidak pernah mengklaim item yang tidak terkirim.
     */
    public function withinBudget(int $maxChars): self
    {
        $input = $this;

        while ($input->size() > $maxChars && $input->hasItems()) {
            $input = $input->shrunk();
        }

        return $input;
    }

    /**
     * @return list<int>
     */
    public function findingIds(): array
    {
        return array_column($this->sast['findings'] ?? [], 'id');
    }

    /**
     * @return list<string>
     */
    public function osvIds(): array
    {
        return array_column($this->sca['advisories'] ?? [], 'osv_id');
    }

    /**
     * @return list<string>
     */
    public function filePaths(): array
    {
        return array_column($this->sast['findings'] ?? [], 'file_path');
    }

    /**
     * @return list<int>
     */
    public function lineNumbers(): array
    {
        return array_column($this->sast['findings'] ?? [], 'line_start');
    }

    /**
     * Versi yang boleh disebut: versi terpasang dan `fix_version` paket yang dikirim, serta versi yang sudah
     * tertulis di teks data.
     *
     * @return list<string>
     */
    public function allowedVersions(): array
    {
        $versions = [];

        foreach ($this->sca['advisories'] ?? [] as $advisory) {
            foreach ($advisory['packages'] as $package) {
                $versions[] = ltrim($package['installed_version'], 'vV');

                if ($package['fix_version'] !== null) {
                    $versions[] = ltrim($package['fix_version'], 'vV');
                }
            }
        }

        preg_match_all(RemediationOutputValidator::VERSION, $this->knownText(), $found);

        return array_values(array_unique([...$versions, ...$found[1]]));
    }

    /**
     * Teks yang sudah ada di data: yang tertulis di sini boleh dibahas jawaban (nama berkas, URL di pesan, dst.).
     */
    public function knownText(): string
    {
        $parts = [];

        foreach ($this->sast['findings'] ?? [] as $f) {
            array_push($parts, $f['message'], $f['rule_id'], $f['file_path'], $f['code_snippet'] ?? '');
        }

        foreach ($this->sast['top_rules'] ?? [] as $rule) {
            $parts[] = $rule['rule_id'];
        }

        foreach ($this->sca['advisories'] ?? [] as $a) {
            array_push($parts, $a['osv_id'], $a['summary'] ?? '', ...array_column($a['packages'], 'name'));
        }

        return implode("\n", $parts);
    }

    private function size(): int
    {
        return strlen(json_encode($this->promptData(), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?: '');
    }

    private function hasItems(): bool
    {
        return count($this->sast['findings'] ?? []) + count($this->sca['advisories'] ?? []) > 0;
    }

    private function shrunk(): self
    {
        $longest = max(array_map(fn (array $f) => mb_strlen((string) $f['code_snippet']), $this->sast['findings'] ?? []) ?: [0]);

        // Hasil pemotongan memuat penanda; bandingkan dengan panjang itu agar langkah ini tidak berulang tanpa akhir.
        if ($longest > self::SOFT_SNIPPET_CHARS + mb_strlen(PromptText::TRUNCATED)) {
            return $this->withSnippets(fn (?string $s) => $s === null ? null : PromptText::truncate($s, self::SOFT_SNIPPET_CHARS));
        }

        if ($longest > 0) {
            return $this->withSnippets(fn () => null);
        }

        $sast = $this->sast;
        $sca = $this->sca;

        if (count($sast['findings'] ?? []) >= count($sca['advisories'] ?? [])) {
            array_pop($sast['findings']);
        } else {
            array_pop($sca['advisories']);
        }

        return new self($sast, $sca);
    }

    /**
     * @param  callable(?string): ?string  $map
     */
    private function withSnippets(callable $map): self
    {
        $sast = $this->sast;

        if ($sast !== null) {
            $sast['findings'] = array_map(fn (array $f) => ['code_snippet' => $map($f['code_snippet'])] + $f, $sast['findings']);
        }

        return new self($sast, $this->sca);
    }
}
