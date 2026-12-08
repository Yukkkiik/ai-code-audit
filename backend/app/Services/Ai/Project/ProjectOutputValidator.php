<?php

namespace App\Services\Ai\Project;

use JsonException;

/**
 * Memeriksa jawaban mentah LLM untuk rekomendasi project (teks tidak tepercaya). Murni: tanpa jaringan atau
 * database dan tidak pernah melempar exception.
 *
 * Struktur dan referensi (`refs`) diperiksa tegas. Aturan versi, nama berkas, nomor baris, URL, perintah, dan
 * secret adalah HEURISTIK yang sengaja ketat. Validator TIDAK dapat
 * memastikan isi jawaban benar, sehingga hasilnya tetap advisory dan tidak pernah diterapkan otomatis.
 */
class ProjectOutputValidator
{
    private const JSON_DEPTH = 8;

    public const VERSION = '/(?<![\w.])v?(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)(?!\d)/';

    private const FILE = '/[\w@.\/-]+\.(?:jsx|mjs|cjs|mts|cts|tsx|ts|json|js)\b/i';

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

    private const KEYS = ['overview', 'sast', 'sca', 'next_steps'];

    private const SECTION_KEYS = ['summary', 'priorities'];

    private const PRIORITY_KEYS = ['title', 'reason', 'action', 'refs'];

    private const LINE = '/\b(?:baris|lines?)\s+(\d+)(?:\s*[-–]\s*(\d+))?/iu';

    public function validate(string $raw, ProjectReportInput $input): ProjectValidation
    {
        if (strlen($raw) > (int) config('audit.ai.output.max_raw_chars')) {
            return ProjectValidation::rejected(['too_large']);
        }

        $data = $this->decode($raw, $error);

        if ($error !== null) {
            return ProjectValidation::rejected([$error]);
        }

        $errors = $this->structure($data, $input, config('audit.ai.project'));

        if ($errors === []) {
            $errors = $this->content($data, $input);
        }

        return $errors === [] ? ProjectValidation::accepted($data) : ProjectValidation::rejected($errors);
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
     * @param  array<string, int>  $limits
     * @return list<string>
     */
    private function structure(array $data, ProjectReportInput $input, array $limits): array
    {
        $errors = [];

        foreach (self::KEYS as $key) {
            if (! array_key_exists($key, $data)) {
                $errors[] = "missing_field:{$key}";
            }
        }

        if (array_diff(array_keys($data), self::KEYS) !== []) {
            $errors[] = 'unexpected_field';
        }

        if ($errors !== []) {
            return $errors;
        }

        $this->text($data['overview'], 'overview', (int) $limits['max_overview_chars'], $errors);

        $steps = $data['next_steps'];

        if (! is_array($steps) || ! array_is_list($steps) || count($steps) < 1 || count($steps) > (int) $limits['max_next_steps']) {
            $errors[] = 'invalid_type:next_steps';
        } else {
            foreach ($steps as $step) {
                $this->text($step, 'next_steps', (int) $limits['max_next_step_chars'], $errors);
            }
        }

        foreach (['sast' => $input->sast !== null, 'sca' => $input->sca !== null] as $name => $present) {
            if (! $present && $data[$name] !== null) {
                $errors[] = "unexpected_section:{$name}";
            } elseif ($present && ! is_array($data[$name])) {
                $errors[] = "missing_section:{$name}";
            } elseif ($present) {
                $allowed = $name === 'sast' ? $input->findingIds() : $input->osvIds();
                array_push($errors, ...$this->section($data[$name], $name, $allowed, $limits));
            }
        }

        return $errors;
    }

    /**
     * @param  array<mixed>  $section
     * @param  list<int|string>  $allowedRefs
     * @param  array<string, int>  $limits
     * @return list<string>
     */
    private function section(array $section, string $name, array $allowedRefs, array $limits): array
    {
        $errors = [];

        if (array_diff(array_keys($section), self::SECTION_KEYS) !== [] || array_diff(self::SECTION_KEYS, array_keys($section)) !== []) {
            return ["unexpected_field:{$name}"];
        }

        $this->text($section['summary'], "{$name}.summary", (int) $limits['max_summary_chars'], $errors);
        $priorities = $section['priorities'];

        if (! is_array($priorities) || ! array_is_list($priorities) || count($priorities) > (int) $limits['max_priorities']) {
            return [...$errors, "invalid_type:{$name}.priorities"];
        }

        foreach ($priorities as $priority) {
            if (! is_array($priority) || array_is_list($priority) || array_diff(array_keys($priority), self::PRIORITY_KEYS) !== [] || array_diff(self::PRIORITY_KEYS, array_keys($priority)) !== []) {
                $errors[] = "unexpected_field:{$name}.priorities";

                continue;
            }

            $this->text($priority['title'], "{$name}.title", (int) $limits['max_title_chars'], $errors);
            $this->text($priority['reason'], "{$name}.reason", (int) $limits['max_reason_chars'], $errors);
            $this->text($priority['action'], "{$name}.action", (int) $limits['max_action_chars'], $errors);

            $refs = $priority['refs'];

            if (! is_array($refs) || ! array_is_list($refs) || count($refs) > (int) $limits['max_refs']) {
                $errors[] = "invalid_type:{$name}.refs";

                continue;
            }

            foreach ($refs as $ref) {
                // Tipe harus sama persis: id temuan bilangan bulat, id advisori string.
                if (! in_array($ref, $allowedRefs, true)) {
                    $errors[] = "unknown_ref:{$name}";
                }
            }
        }

        return $errors;
    }

    /**
     * @param  list<string>  $errors
     */
    private function text(mixed $value, string $field, int $max, array &$errors): void
    {
        if (! is_string($value)) {
            $errors[] = "invalid_type:{$field}";
        } elseif (trim($value) === '') {
            $errors[] = "empty_field:{$field}";
        } elseif (mb_strlen($value) > $max) {
            $errors[] = "too_long:{$field}";
        }
    }

    /**
     * @param  array<mixed>  $data
     * @return list<string>
     */
    private function content(array $data, ProjectReportInput $input): array
    {
        $text = implode("\n", $this->strings($data));
        $known = $input->knownText();
        $errors = [];

        preg_match_all(self::VERSION, $text, $found);

        if (array_diff($found[1], $input->allowedVersions()) !== []) {
            $errors[] = 'unexpected_version';
        }

        if ($this->unknownFile($text, $input, $known)) {
            $errors[] = 'unknown_file';
        }

        if ($this->lineOutOfRange($text, $input)) {
            $errors[] = 'line_out_of_range';
        }

        if ($this->hasUnknown(self::URL, $text, $known)) {
            $errors[] = 'unknown_url';
        }

        if ($this->hasUnknown(self::COMMANDS, $text, $known)) {
            $errors[] = 'dangerous_command';
        }

        if ($this->hasUnknown(self::SECRETS, $text, $known)) {
            $errors[] = 'secret_like';
        }

        if (preg_match('/<<<DATA-|DATA-[0-9a-f]{8,}>>>/', $text) === 1) {
            $errors[] = 'prompt_marker';
        }

        return $errors;
    }

    /**
     * Semua teks jawaban, tanpa `refs` (id yang sudah diperiksa terpisah).
     *
     * @param  array<mixed>  $data
     * @return list<string>
     */
    private function strings(array $data): array
    {
        $out = [$data['overview'], ...$data['next_steps']];

        foreach (['sast', 'sca'] as $name) {
            if ($data[$name] === null) {
                continue;
            }

            $out[] = $data[$name]['summary'];

            foreach ($data[$name]['priorities'] as $p) {
                array_push($out, $p['title'], $p['reason'], $p['action']);
            }
        }

        return $out;
    }

    private function unknownFile(string $text, ProjectReportInput $input, string $known): bool
    {
        $allowed = ['package.json', 'package-lock.json'];

        foreach ($input->filePaths() as $path) {
            $path = $this->normalizePath($path);
            array_push($allowed, $path, strtolower(basename($path)));
        }

        preg_match_all(self::FILE, $text, $m);

        foreach ($m[0] as $token) {
            $path = $this->normalizePath($token);
            $isPath = str_contains($path, '/') || ! str_ends_with($path, '.js');

            if ($isPath && ! in_array($path, $allowed, true) && stripos($known, $token) === false) {
                return true;
            }
        }

        return false;
    }

    private function lineOutOfRange(string $text, ProjectReportInput $input): bool
    {
        preg_match_all(self::LINE, $text, $m, PREG_SET_ORDER);
        $allowed = $input->lineNumbers();

        foreach ($m as $match) {
            foreach (array_filter([$match[1], $match[2] ?? ''], fn ($n) => $n !== '') as $number) {
                if (! in_array((int) $number, $allowed, true)) {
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

    private function normalizePath(string $path): string
    {
        return strtolower(preg_replace('#^(\./)+#', '', $path) ?? $path);
    }
}
