{{-- Laporan PDF audit (A-53). Semua teks dari repositori, OSV, dan AI adalah data tidak tepercaya: hanya {{ }}, tidak pernah {!! !!}. --}}
<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<title>Laporan Audit {{ $audit['id'] }}</title>
<style>
    @page { margin: 28px 32px; }
    body { font-family: 'DejaVu Sans', sans-serif; font-size: 9.5px; color: #121317; line-height: 1.45; }
    h1 { font-size: 18px; margin: 0 0 2px; }
    h2 { font-size: 13px; margin: 18px 0 6px; padding-bottom: 3px; border-bottom: 1px solid #E6E8EE; }
    h3 { font-size: 10.5px; margin: 10px 0 4px; }
    p { margin: 0 0 5px; }
    .muted { color: #5F6368; }
    .mono { font-family: 'DejaVu Sans Mono', monospace; font-size: 8.5px; }
    .notice { background: #F7F8FB; border: 1px solid #E6E8EE; padding: 6px 8px; margin: 8px 0; }
    .label { font-weight: bold; }
    table { width: 100%; border-collapse: collapse; margin: 4px 0 8px; table-layout: fixed; }
    th, td { border: 1px solid #E6E8EE; padding: 3px 4px; text-align: left; vertical-align: top; word-wrap: break-word; }
    th { background: #F7F8FB; font-weight: bold; }
    pre { margin: 2px 0 0; white-space: pre-wrap; word-wrap: break-word; font-family: 'DejaVu Sans Mono', monospace; font-size: 8px; }
    ul, ol { margin: 2px 0 6px 16px; padding: 0; }
</style>
</head>
<body>

<h1>AuditKode — Laporan Audit</h1>
<p class="mono">{{ $audit['id'] }}</p>
<table>
    <tr><th style="width: 22%">Repositori</th><td>{{ $audit['repository_name'] }}</td></tr>
    <tr><th>Sumber</th><td>{{ $audit['source_type'] === 'git' ? 'URL Git' : 'Arsip ZIP' }}@if ($audit['repository_url']) — <span class="mono">{{ $audit['repository_url'] }}</span>@endif</td></tr>
    <tr><th>Commit</th><td class="mono">{{ $audit['commit_sha'] ?? 'tidak tersedia' }}</td></tr>
    <tr><th>Status audit</th><td>{{ $audit['status'] }}</td></tr>
    <tr><th>Selesai (UTC)</th><td>{{ $audit['finished_at'] ?? 'tidak tersedia' }}</td></tr>
    <tr><th>Laporan dibuat (UTC)</th><td>{{ $report['generated_at'] }}</td></tr>
</table>
<div class="notice">{{ $report['notice'] }}</div>
<!--text-note-->

<h2>Status tahap</h2>
<table>
    <tr><th style="width: 15%">Tahap</th><th style="width: 25%">Status</th><th>Pesan</th></tr>
    <tr><td>SAST</td><td>{{ $sast['label'] }} ({{ $sast['status'] }})</td><td>{{ $sast['message'] ?? '—' }}</td></tr>
    <tr><td>SCA</td><td>{{ $sca['label'] }} ({{ $sca['status'] }})</td><td>{{ $sca['message'] ?? '—' }}</td></tr>
</table>

{{-- ===================== SAST ===================== --}}
<h2>Hasil SAST (JavaScript/TypeScript)</h2>
<p><span class="label">Status:</span> {{ $sast['label'] }}</p>
<p><span class="label">Skor kesehatan: {{ $sast['health_score'] === null ? 'tidak dihitung' : $sast['health_score'].' ('.$sast['health_category'].')' }}</span></p>
@if ($sast['note'])<p>{{ $sast['note'] }}</p>@endif

@if ($sast['tools'] !== [])
    <table>
        <tr><th>Tool</th><th>Status</th><th>File diperiksa</th><th>Temuan</th><th>Pesan</th></tr>
        @foreach ($sast['tools'] as $tool)
            <tr>
                <td>{{ $tool['tool'] }}</td>
                <td>{{ $tool['status'] }}</td>
                <td>{{ $tool['files_scanned'] ?? 'tidak tersedia' }}</td>
                <td>{{ $tool['findings_count'] ?? 'tidak tersedia' }}</td>
                <td>{{ $tool['error_message'] ?? '—' }}</td>
            </tr>
        @endforeach
    </table>
@endif

<h3>Temuan</h3>
@if ($findings === null)
    <p class="muted">Tidak ada daftar temuan karena tahap SAST {{ $sast['label'] }}.</p>
@elseif ($findings['rows'] === [])
    <p class="muted">Tidak ada temuan tersimpan; ini bukan jaminan bebas kerentanan.</p>
@else
    @if ($findings['total'] > count($findings['rows']))
        <p class="label">Ditampilkan {{ count($findings['rows']) }} dari {{ $findings['total'] }} temuan. Daftar lengkap ada di report.json.</p>
    @endif
    <table>
        <tr><th style="width: 11%">Keparahan</th><th style="width: 9%">Tool</th><th style="width: 20%">Rule / CWE</th><th style="width: 20%">Lokasi</th><th>Pesan dan cuplikan</th></tr>
        @foreach ($findings['rows'] as $finding)
            <tr>
                <td>{{ $finding['severity'] }}</td>
                <td>{{ $finding['tool'] }}</td>
                <td class="mono">{{ $finding['rule_id'] }}@if ($finding['cwe'])<br>{{ $finding['cwe'] }}@endif</td>
                <td class="mono">{{ $finding['file_path'] }}@if ($finding['line_start'] !== null):{{ $finding['line_start'] }}@endif</td>
                <td>{{ $finding['message'] }}@if ($finding['code_snippet'] !== null)<pre>{{ $finding['code_snippet'] }}</pre>@endif</td>
            </tr>
        @endforeach
    </table>
@endif

<h3>Ringkasan metrik</h3>
@if ($metrics === null)
    <p class="muted">Tidak ada metrik karena tahap SAST {{ $sast['label'] }}.</p>
@elseif ($metrics['files'] === 0)
    <p class="muted">Tidak ada metrik kode yang tersimpan; ini bukan indikasi kompleksitas rendah.</p>
@else
    <p>{{ $metrics['files'] }} file diukur. Rata-rata Maintainability Index: {{ $metrics['avg_mi'] ?? 'tidak tersedia' }}. Rata-rata Cyclomatic Complexity per file: {{ $metrics['avg_cc'] ?? 'tidak tersedia' }}.</p>
    @if ($metrics['top_functions'] !== [])
        <p class="muted">Fungsi dengan kompleksitas tertinggi (maksimal {{ count($metrics['top_functions']) }}):</p>
        <table>
            <tr><th style="width: 40%">Lokasi</th><th>Fungsi</th><th style="width: 10%">CC</th><th style="width: 10%">LOC</th><th style="width: 10%">MI</th></tr>
            @foreach ($metrics['top_functions'] as $fn)
                <tr>
                    <td class="mono">{{ $fn['file_path'] }}@if ($fn['line_start'] !== null):{{ $fn['line_start'] }}@endif</td>
                    <td class="mono">{{ $fn['function_name'] ?? '—' }}</td>
                    <td>{{ $fn['cyclomatic_complexity'] ?? 'tidak tersedia' }}</td>
                    <td>{{ $fn['loc'] ?? 'tidak tersedia' }}</td>
                    <td>{{ $fn['maintainability_index'] ?? 'tidak tersedia' }}</td>
                </tr>
            @endforeach
        </table>
    @endif
@endif

{{-- ===================== SCA ===================== --}}
<h2>Hasil SCA (dependensi npm)</h2>
<p><span class="label">Status:</span> {{ $sca['label'] }}</p>
@if ($sca['note'])<p>{{ $sca['note'] }}</p>@endif
<table>
    <tr><th>Dependensi</th><th>Diperiksa ke OSV.dev</th><th>Gagal diperiksa</th><th>Tidak diperiksa</th><th>Tanpa versi pasti</th><th>Baris kerentanan</th><th>Tanpa detail</th></tr>
    <tr>
        <td>{{ $sca['coverage']['dependencies_total'] }}</td>
        <td>{{ $sca['coverage']['checked'] }}</td>
        <td>{{ $sca['coverage']['check_failed'] }}</td>
        <td>{{ $sca['coverage']['not_checked'] }}</td>
        <td>{{ $sca['coverage']['unresolved'] }}</td>
        <td>{{ $sca['coverage']['advisories'] }}</td>
        <td>{{ $sca['coverage']['advisories_without_detail'] }}</td>
    </tr>
</table>

<h3>Dependensi dengan advisori</h3>
@if ($dependencies === null)
    <p class="muted">Tidak ada daftar dependensi karena tahap SCA {{ $sca['label'] }}.</p>
@elseif ($dependencies['rows'] === [])
    <p class="muted">Tidak ada dependensi dengan advisori pada OSV.dev; ini bukan jaminan bebas kerentanan.</p>
@else
    @if ($dependencies['total'] > count($dependencies['rows']))
        <p class="label">Ditampilkan {{ count($dependencies['rows']) }} dari {{ $dependencies['total'] }} dependensi. Daftar lengkap ada di report.json.</p>
    @endif
    <table>
        <tr><th>Paket</th><th style="width: 18%">Scope</th><th style="width: 18%">Relasi</th><th style="width: 14%">Advisori</th></tr>
        @foreach ($dependencies['rows'] as $dep)
            <tr>
                <td class="mono">{{ $dep['name'].'@'.($dep['version'] ?? 'versi tidak diketahui') }}</td>
                <td>{{ $dep['scope'] }}</td>
                <td>{{ $dep['relation'] }}</td>
                <td>{{ $dep['vulnerabilities_count'] }}</td>
            </tr>
        @endforeach
    </table>
@endif

<h3>Advisori</h3>
@if ($vulnerabilities === null)
    <p class="muted">Tidak ada daftar advisori karena tahap SCA {{ $sca['label'] }}.</p>
@elseif ($vulnerabilities['rows'] === [])
    <p class="muted">Tidak ditemukan advisori pada OSV.dev; ini bukan jaminan bebas kerentanan.</p>
@else
    <p class="muted">Satu baris = satu pasangan paket dan advisori. Teks lengkap advisori dan referensi ada di report.json.</p>
    @if ($vulnerabilities['total'] > count($vulnerabilities['rows']))
        <p class="label">Ditampilkan {{ count($vulnerabilities['rows']) }} dari {{ $vulnerabilities['total'] }} baris kerentanan. Daftar lengkap ada di report.json.</p>
    @endif
    <table>
        <tr><th style="width: 11%">Keparahan</th><th style="width: 23%">Advisori</th><th style="width: 23%">Paket</th><th>Ringkasan</th></tr>
        @foreach ($vulnerabilities['rows'] as $vuln)
            <tr>
                <td>{{ $vuln['severity'] }}</td>
                <td class="mono">{{ $vuln['osv_id'] }}@foreach ($vuln['aliases'] as $alias)<br>{{ $alias }}@endforeach</td>
                <td class="mono">{{ $vuln['package'] }}</td>
                <td>{{ $vuln['detail_available'] ? ($vuln['summary'] ?? '—') : 'Detail advisori tidak berhasil diambil.' }}</td>
            </tr>
        @endforeach
    </table>
@endif

{{-- ===================== Rekomendasi AI ===================== --}}
<h2>Rekomendasi AI</h2>
@if ($ai_recommendation['status'] !== 'completed')
    <p class="muted">{{ $ai_recommendation['note'] }}</p>
@else
    @php($content = $ai_recommendation['content'])
    @php($coverage = $ai_recommendation['coverage'])
    <div class="notice">{{ $ai_recommendation['advisory_notice'] }}</div>
    <p class="muted">
        Cakupan: SAST {{ $coverage['sast'] === null ? 'tidak ada hasil' : $coverage['sast']['findings_included'].' dari '.$coverage['sast']['findings_total'].' temuan' }};
        SCA {{ $coverage['sca'] === null ? 'tidak ada hasil' : $coverage['sca']['advisories_included'].' dari '.$coverage['sca']['advisories_total'].' advisori unik ('.$coverage['sca']['vulnerability_rows_total'].' baris kerentanan)' }}.
    </p>
    <p>{{ $content['overview'] }}</p>
    @foreach (['sast' => 'SAST', 'sca' => 'SCA'] as $key => $title)
        @if ($content[$key] !== null)
            <h3>{{ $title }}</h3>
            <p>{{ $content[$key]['summary'] }}</p>
            @if ($content[$key]['priorities'] !== [])
                <ol>
                    @foreach ($content[$key]['priorities'] as $priority)
                        <li><span class="label">{{ $priority['title'] }}</span> — {{ $priority['reason'] }} {{ $priority['action'] }}@if ($priority['refs'] !== []) <span class="mono">({{ implode(', ', $priority['refs']) }})</span>@endif</li>
                    @endforeach
                </ol>
            @endif
        @endif
    @endforeach
    <h3>Langkah lanjutan</h3>
    <ul>
        @foreach ($content['next_steps'] as $step)
            <li>{{ $step }}</li>
        @endforeach
    </ul>
    <p class="muted">Model: {{ $ai_recommendation['model'] ?? 'tidak tersedia' }} · dibuat {{ $ai_recommendation['created_at'] }} (UTC)</p>
@endif

<p class="muted" style="margin-top: 14px">Data lengkap audit ini tersedia di report.json.</p>
</body>
</html>
