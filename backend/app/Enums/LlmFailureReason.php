<?php

namespace App\Enums;

/**
 * Sebab satu panggilan LLM gagal. Hanya kode ini dan pesan tetap di bawah yang diteruskan keluar klien:
 * isi prompt, isi respons, URL, dan kunci API tidak pernah ikut.
 */
enum LlmFailureReason: string
{
    case NotConfigured = 'not_configured';
    case Timeout = 'timeout';
    case Connection = 'connection';
    case RateLimited = 'rate_limited';
    case UpstreamError = 'upstream_error';
    case ClientError = 'client_error';
    case InvalidResponse = 'invalid_response';
    case Refused = 'refused';
    case Truncated = 'truncated';

    /**
     * Pesan aman untuk pengguna.
     */
    public function message(): string
    {
        return match ($this) {
            self::NotConfigured => 'Layanan AI belum dikonfigurasi.',
            self::Timeout => 'Layanan AI tidak merespons dalam batas waktu.',
            self::Connection => 'Layanan AI tidak dapat dihubungi.',
            self::RateLimited => 'Layanan AI membatasi jumlah permintaan; coba lagi nanti.',
            self::UpstreamError => 'Layanan AI mengalami gangguan.',
            self::ClientError => 'Layanan AI menolak permintaan.',
            self::InvalidResponse => 'Respons layanan AI tidak valid.',
            self::Refused => 'Layanan AI menolak memproses permintaan ini.',
            self::Truncated => 'Jawaban layanan AI terpotong dan tidak lengkap.',
        };
    }
}
