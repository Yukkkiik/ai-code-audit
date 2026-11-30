<?php

namespace App\Services\Ai;

use App\Enums\FixMatchStatus;
use JsonException;

/**
 * Memeriksa jawaban mentah LLM (teks tidak tepercaya). Murni: tanpa jaringan atau database, tidak pernah
 * melempar exception, dan hasilnya sama untuk masukan yang sama.
 *
 * Aturan versi, nama file, nomor baris, URL, perintah, dan secret adalah HEURISTIK yang sengaja ketat:
 * jawaban yang ditolak diganti template statis (9.4). Validator TIDAK dapat memastikan isi jawaban benar
 * (mis. kode saran yang memakai nama yang tidak ada di cuplikan tetap lolos), sehingga jawaban selalu
 * advisory dan tidak pernah diterapkan otomatis.
 */
class RemediationOutputValidator
{
    private const FIELDS = ['root_cause', 'impact', 'recommendation', 'suggested_code', 'rationale'];

    private const PROSE_FIELDS = ['root_cause', 'impact', 'recommendation', 'rationale'];

    private const JSON_DEPTH = 8;

    private const VERSION = '/(?<![\w.])v?(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)(?!\d)/';

    private const FILE = '/[\w@.\/-]+\.(?:jsx|mjs|cjs|mts|cts|tsx|ts|json|js)\b/i';

    private const LINE = '/\b(?:baris|lines?)\s+(\d+)(?:\s*[-–]\s*(\d+))?/iu';

    private const URL = '/(?:https?|ftp):\/\/[^\s"\'<>)\]]+/i';

    private const COMMANDS = [
        '/\bcurl\s/i',
        '/\bwget\s/i',
        '/\|\s*(?:sudo\s+)?(?:ba)?sh\b/i',
        '/\b(?:ba)?sh\s+-c\b/i',
        '/\brm\s+-[a-zA-Z]*[rR]/',
        '/\bsudo\s/i',
        '/\bchmod\s+(?:-[A-Za-z]+\s+)?0?777\b/i',
    ];

    private const SECRETS = [
        '/\bsk-[A-Za-z0-9_-]{20,}/',
        '/\bAKIA[0-9A-Z]{16}\b/',
        '/\bghp_[A-Za-z0-9]{30,}/',
        '/-----BEGIN [A-Z ]*PRIVATE KEY-----/',
        '/\bxox[baprs]-[A-Za-z0-9-]{10,}/',
    ];

    public function validate(string $raw, FindingPromptInput|VulnerabilityPromptInput $input): RemediationValidation
    {
        $config = config('audit.ai.output');

        if (strlen($raw) > (int) $config['max_raw_chars']) {
            return RemediationValidation::rejected(['too_large']);
        }

        $data = $this->decode($raw, $error);

        if ($error !== null) {
            return RemediationValidation::rejected([$error]);
        }

        $errors = $this->structure($data, $config);

        if ($errors !== []) {
            return RemediationValidation::rejected($errors);
        }

        $errors = $this->content($data, $input);

        if ($errors !== []) {
            return RemediationValidation::rejected($errors);
        }

        return RemediationValidation::accepted(new RemediationOutput(
            $data['root_cause'], $data['impact'], $data['recommendation'], $data['suggested_code'], $data['rationale'],
        ));
    }

    /**
     * @return array<mixed>
     */
    private function decode(string $raw, ?string &$error): array
    {
        $error = null;

        // Satu pagar kode Markdown di luar ditoleransi; pagar ganda tetap gagal diurai.
        if (preg_match('/\A\s*```(?:json)?[ \t]*\R(.*?)\R```\s*\z/s', $raw, $m) === 1) {
            $raw = $m[1];
        }

        try {
            $data = json_decode($raw, true, self::JSON_DEPTH, JSON_THROW_ON_ERROR);
        } catch (JsonException) {
            $error = 'invalid_json';

            return [];
        }

        if (! is_array($data) || array_is_list($data)) {
            $error = 'not_an_object';

            return [];
        }

        return $data;
    }

    /**
     * @param  array<mixed>  $data
     * @param  array<string, int>  $config
     * @return list<string>
     */
    private function structure(array $data, array $config): array
    {
        $errors = [];

        foreach (self::FIELDS as $field) {
            if (! array_key_exists($field, $data)) {
                $errors[] = "missing_field:{$field}";
            }
        }

        if (array_diff(array_keys($data), self::FIELDS) !== []) {
            $errors[] = 'unexpected_field';
        }

        $limits = [
            'root_cause' => 'max_root_cause_chars', 'impact' => 'max_impact_chars', 'recommendation' => 'max_recommendation_chars',
            'rationale' => 'max_rationale_chars', 'suggested_code' => 'max_suggested_code_chars',
        ];

        foreach (self::FIELDS as $field) {
            if (! array_key_exists($field, $data)) {
                continue;
            }

            $value = $data[$field];

            if ($field === 'suggested_code' && $value === null) {
                continue;
            }

            if (! is_string($value)) {
                $errors[] = "invalid_type:{$field}";
            } elseif ($field !== 'suggested_code' && trim($value) === '') {
                $errors[] = "empty_field:{$field}";
            } elseif (mb_strlen($value) > (int) $config[$limits[$field]]) {
                $errors[] = "too_long:{$field}";
            }
        }

        return $errors;
    }

    /**
     * @param  array<string, mixed>  $data
     * @return list<string>
     */
    private function content(array $data, FindingPromptInput|VulnerabilityPromptInput $input): array
    {
        $errors = [];
        $prose = implode("\n", array_map(fn (string $field) => $data[$field], self::PROSE_FIELDS));
        $all = $prose."\n".($data['suggested_code'] ?? '');
        $known = $this->knownText($input);

        $hasSnippet = $input instanceof FindingPromptInput && $input->codeSnippet !== null && $input->codeSnippet !== '';

        if ($data['suggested_code'] !== null && ! $hasSnippet) {
            $errors[] = 'suggested_code_not_allowed';
        }

        if ($this->unexpectedVersion($all, $input, $known)) {
            $errors[] = 'unexpected_version';
        }

        if ($this->unknownFile($prose, $input, $known)) {
            $errors[] = 'unknown_file';
        }

        if ($this->lineOutOfRange($prose, $input)) {
            $errors[] = 'line_out_of_range';
        }

        if ($this->hasUnknown(self::URL, $all, $known)) {
            $errors[] = 'unknown_url';
        }

        if ($this->hasUnknown(self::COMMANDS, $all, $known)) {
            $errors[] = 'dangerous_command';
        }

        if ($this->hasUnknown(self::SECRETS, $all, $known)) {
            $errors[] = 'secret_like';
        }

        if (preg_match('/<<<DATA-|DATA-[0-9a-f]{8,}>>>/', $all) === 1) {
            $errors[] = 'prompt_marker';
        }

        return $errors;
    }

    private function unexpectedVersion(string $text, FindingPromptInput|VulnerabilityPromptInput $input, string $known): bool
    {
        if ($input instanceof VulnerabilityPromptInput) {
            $fix = $input->combinedFix;
            $allowed = [$this->normalizeVersion($fix->installedVersion)];

            if ($fix->status === FixMatchStatus::FixAvailable && $fix->fixedVersion !== null) {
                $allowed[] = $this->normalizeVersion($fix->fixedVersion);
            }
        } else {
            preg_match_all(self::VERSION, $known, $m);
            $allowed = $m[1];
        }

        preg_match_all(self::VERSION, $text, $found);

        return array_diff($found[1], $allowed) !== [];
    }

    private function unknownFile(string $prose, FindingPromptInput|VulnerabilityPromptInput $input, string $known): bool
    {
        $allowed = ['package.json', 'package-lock.json'];

        if ($input instanceof FindingPromptInput) {
            $path = $this->normalizePath($input->filePath);
            $allowed[] = $path;
            $allowed[] = strtolower(basename($path));
        }

        preg_match_all(self::FILE, $prose, $m);

        foreach ($m[0] as $token) {
            $path = $this->normalizePath($token);
            $isPath = str_contains($path, '/') || ! str_ends_with($path, '.js');

            if ($isPath && ! in_array($path, $allowed, true) && stripos($known, $token) === false) {
                return true;
            }
        }

        return false;
    }

    private function lineOutOfRange(string $prose, FindingPromptInput|VulnerabilityPromptInput $input): bool
    {
        preg_match_all(self::LINE, $prose, $m, PREG_SET_ORDER);

        $start = $input instanceof FindingPromptInput ? $input->lineStart : null;
        $end = $input instanceof FindingPromptInput ? ($input->lineEnd ?? $start) : null;

        foreach ($m as $match) {
            foreach (array_filter([$match[1], $match[2] ?? ''], fn ($n) => $n !== '') as $number) {
                if ($start === null || (int) $number < $start || (int) $number > $end) {
                    return true;
                }
            }
        }

        return false;
    }

    /**
     * Ada kecocokan pola yang tidak tertulis di data masukan (yang sudah ada di data boleh dibahas).
     *
     * @param  string|list<string>  $patterns
     */
    private function hasUnknown(string|array $patterns, string $text, string $known): bool
    {
        foreach ((array) $patterns as $pattern) {
            preg_match_all($pattern, $text, $m);

            foreach ($m[0] as $match) {
                if (stripos($known, $match) === false) {
                    return true;
                }
            }
        }

        return false;
    }

    private function knownText(FindingPromptInput|VulnerabilityPromptInput $input): string
    {
        if ($input instanceof FindingPromptInput) {
            return $input->message."\n".($input->codeSnippet ?? '');
        }

        return implode("\n", [$input->osvId, $input->packageName, ...$input->aliases, $input->summary ?? '', $input->details ?? '']);
    }

    private function normalizeVersion(string $version): string
    {
        return ltrim($version, 'vV');
    }

    private function normalizePath(string $path): string
    {
        return strtolower(preg_replace('#^(\./)+#', '', $path) ?? $path);
    }
}
