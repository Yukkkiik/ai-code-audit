<?php

namespace App\Services\Sast;

use App\Enums\CodeLanguage;

final readonly class FileMetrics
{
    // Dihitung dari SEMUA fungsi file ini, juga setelah `functions` dipangkas (lihat keepOnly).
    public int $functionCount;

    public int $complexitySum;

    public int $complexityMax;

    /**
     * @param  list<FunctionMetrics>  $functions
     * @param  array{int, int, int}|null  $totals  jumlah fungsi, total CC, CC tertinggi
     */
    public function __construct(
        public string $path,
        public CodeLanguage $language,
        public MetricValues $values,
        public array $functions,
        ?array $totals = null,
    ) {
        if ($totals === null) {
            $complexities = array_map(fn (FunctionMetrics $function) => $function->values->cyclomaticComplexity, $functions);
            $totals = [count($complexities), array_sum($complexities), max([0, ...$complexities])];
        }

        [$this->functionCount, $this->complexitySum, $this->complexityMax] = $totals;
    }

    /**
     * @param  list<FunctionMetrics>  $functions  sebagian dari fungsi file ini
     */
    public function keepOnly(array $functions): self
    {
        return new self($this->path, $this->language, $this->values, $functions, [$this->functionCount, $this->complexitySum, $this->complexityMax]);
    }
}
