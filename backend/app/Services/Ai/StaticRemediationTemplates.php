<?php

namespace App\Services\Ai;

use App\Enums\FixMatchStatus;

/**
 * Template jawaban statis saat LLM gagal atau jawabannya ditolak validator (9.4). Murni: tanpa jaringan atau database.
 * Teks ditulis tangan dan sengaja umum (tanpa file, baris, perintah, atau URL); `suggestedCode` selalu null karena
 * template tidak mengenal kode pengguna. Nilai yang disisipkan (nama paket, versi, ID advisori) tetap data tidak
 * tepercaya dan wajib di-escape saat ditampilkan.
 */
class StaticRemediationTemplates
{
    /** Nilai kolom `ai_refactorings.prompt_version` untuk jawaban dari template. */
    public const VERSION = 'static-v1';

    /** `tool:ruleId` → topik. Mencakup semua rule aktif di konfigurasi Semgrep dan ESLint platform. */
    private const RULES = [
        'semgrep:js-eval-injection' => 'eval',
        'eslint:no-eval' => 'eval',
        'eslint:security/detect-eval-with-expression' => 'eval',
        'semgrep:js-new-function' => 'new_function',
        'eslint:no-new-func' => 'new_function',
        'eslint:no-implied-eval' => 'implied_eval',
        'semgrep:js-child-process-dynamic-command' => 'command',
        'eslint:security/detect-child-process' => 'command',
        'semgrep:js-innerhtml-assignment' => 'html',
        'semgrep:js-document-write' => 'html',
        'eslint:no-script-url' => 'script_url',
        'semgrep:js-weak-hash-algorithm' => 'weak_hash',
        'semgrep:js-tls-verification-disabled' => 'tls',
        'eslint:security/detect-buffer-noassert' => 'buffer_noassert',
        'eslint:security/detect-new-buffer' => 'new_buffer',
        'eslint:security/detect-disable-mustache-escape' => 'mustache_escape',
        'eslint:security/detect-no-csrf-before-method-override' => 'csrf',
        'eslint:security/detect-non-literal-fs-filename' => 'fs_path',
        'eslint:security/detect-non-literal-regexp' => 'dynamic_regexp',
        'eslint:security/detect-non-literal-require' => 'dynamic_require',
        'eslint:security/detect-possible-timing-attacks' => 'timing',
        'eslint:security/detect-pseudoRandomBytes' => 'weak_random',
        'eslint:security/detect-unsafe-regex' => 'redos',
        'eslint:security/detect-bidi-characters' => 'bidi',
        'eslint:security/detect-invisible-characters' => 'invisible',
        'eslint:no-debugger' => 'debugger',
        'eslint:no-fallthrough' => 'fallthrough',
        'eslint:no-unsafe-finally' => 'unsafe_finally',
        'eslint:no-unsafe-negation' => 'unsafe_negation',
        'eslint:no-self-assign' => 'self_assign',
    ];

    /** Topik → [root_cause, impact, recommendation, rationale]. */
    private const TOPICS = [
        'eval' => [
            'Kode mengeksekusi string sebagai kode JavaScript lewat eval(). Bila string itu dapat dipengaruhi input dari luar, isinya ikut dijalankan.',
            'Penyerang yang mengendalikan string tersebut dapat menjalankan kode sembarang dengan hak aplikasi: membaca data, mengubah logika, atau menyerang server/pengguna lain.',
            'Hapus eval(). Untuk data terstruktur gunakan JSON.parse; untuk memilih aksi gunakan pemetaan eksplisit dari nama yang diizinkan ke fungsi; jangan pernah membangun kode dari input.',
            'Tanpa eval(), input hanya diperlakukan sebagai data sehingga tidak ada jalur bagi input untuk menjadi kode yang dieksekusi.',
        ],
        'new_function' => [
            'Kode membuat fungsi dari string lewat new Function(), yang setara dengan eval(): isi string dijalankan sebagai kode.',
            'Bila string berasal dari atau dipengaruhi input, penyerang dapat menjalankan kode sembarang di dalam aplikasi.',
            'Ganti new Function() dengan fungsi yang ditulis langsung di kode, atau pemetaan eksplisit dari nama yang diizinkan ke fungsi yang sudah ada.',
            'Fungsi yang ditulis statis tidak dapat diubah isinya oleh input, sehingga risiko injeksi kode hilang.',
        ],
        'implied_eval' => [
            'setTimeout, setInterval, atau execScript dipanggil dengan argumen string. String itu dievaluasi sebagai kode, sama seperti eval().',
            'Bila string dapat dipengaruhi input, penyerang dapat menjalankan kode sembarang saat timer dijalankan.',
            'Berikan fungsi, bukan string, sebagai argumen pertama setTimeout/setInterval, misalnya fungsi panah yang memanggil logika yang diinginkan.',
            'Argumen berupa fungsi tidak melalui evaluasi string, sehingga tidak ada kode yang dibangun dari teks.',
        ],
        'command' => [
            'Kode memakai modul child_process untuk menjalankan perintah sistem operasi. Bila perintah disusun dari nilai dinamis, shell dapat menafsirkan karakter khusus di dalamnya.',
            'Penyerang yang mengendalikan sebagian perintah dapat menyisipkan perintah tambahan (command injection) dan menjalankannya dengan hak proses aplikasi.',
            'Hindari exec/execSync dengan string gabungan. Gunakan execFile atau spawn dengan nama program tetap dan argumen dalam bentuk array, tanpa opsi shell, serta validasi argumen dengan daftar nilai yang diizinkan.',
            'Dengan array argumen dan tanpa shell, setiap argumen diteruskan apa adanya sehingga karakter khusus tidak dapat memulai perintah baru.',
        ],
        'html' => [
            'Kode menulis HTML dari nilai dinamis (innerHTML, outerHTML, atau document.write). Browser mem-parse nilai itu sebagai markup, termasuk tag skrip dan atribut event.',
            'Bila nilai berasal dari input, penyerang dapat menyisipkan skrip (XSS) yang berjalan di sesi pengguna lain: mencuri sesi, mengubah tampilan, atau mengirim permintaan atas nama pengguna.',
            'Gunakan textContent untuk menampilkan teks, atau bangun elemen dengan createElement. Bila HTML memang dibutuhkan, sanitasi dengan pustaka sanitasi yang tepercaya sebelum disisipkan.',
            'textContent tidak mem-parse markup, sehingga input selalu tampil sebagai teks dan tidak dapat menjadi skrip.',
        ],
        'script_url' => [
            'Kode memakai URL berawalan javascript:, yang dieksekusi sebagai kode saat dibuka atau diklik.',
            'Bila bagian URL dipengaruhi input, penyerang dapat menjalankan skrip di halaman pengguna (XSS).',
            'Ganti URL javascript: dengan event listener (addEventListener) dan pastikan URL dinamis hanya memakai skema yang diizinkan seperti http atau https.',
            'Logika di event listener tidak dibangun dari teks URL, sehingga tidak ada kode yang berasal dari input.',
        ],
        'weak_hash' => [
            'Kode memakai MD5 atau SHA-1. Kedua algoritma ini sudah memiliki serangan collision praktis dan tidak lagi aman untuk keperluan keamanan.',
            'Penyerang dapat membuat dua data berbeda dengan hash yang sama atau mempercepat penebakan nilai asli, sehingga integritas atau kerahasiaan data melemah.',
            'Gunakan SHA-256 atau yang lebih kuat untuk integritas data. Untuk menyimpan password, gunakan fungsi khusus password seperti bcrypt, scrypt, atau Argon2.',
            'Algoritma modern belum memiliki serangan collision praktis, dan fungsi khusus password sengaja lambat sehingga penebakan massal menjadi mahal.',
        ],
        'tls' => [
            'Verifikasi sertifikat TLS dimatikan (mis. rejectUnauthorized bernilai false), sehingga aplikasi menerima sertifikat apa pun.',
            'Penyerang di jaringan dapat menyamar sebagai server tujuan (man-in-the-middle), membaca, dan mengubah data yang dikirim, termasuk kredensial.',
            'Aktifkan kembali verifikasi sertifikat. Untuk sertifikat internal atau self-signed, tambahkan CA yang tepercaya lewat opsi ca, bukan dengan mematikan verifikasi.',
            'Verifikasi sertifikat memastikan aplikasi berbicara dengan server yang benar, sehingga lalu lintas tidak dapat disadap atau dipalsukan diam-diam.',
        ],
        'buffer_noassert' => [
            'Operasi baca/tulis Buffer dipanggil dengan parameter noAssert, sehingga pemeriksaan batas offset dilewati.',
            'Offset di luar batas dapat membaca atau menulis memori yang salah, menyebabkan data rusak, kebocoran data, atau crash.',
            'Hapus argumen noAssert dan validasi offset serta panjang data sebelum membaca atau menulis Buffer.',
            'Pemeriksaan batas mencegah akses di luar ukuran Buffer, sehingga kesalahan offset berujung error yang jelas, bukan akses memori yang salah.',
        ],
        'new_buffer' => [
            'Kode memakai konstruktor Buffer lama (new Buffer) yang sudah deprecated. Dengan argumen angka, konstruktor ini dapat menghasilkan memori yang belum dibersihkan.',
            'Isi memori lama dapat ikut terkirim atau tersimpan, sehingga data sensitif bocor; perilaku argumen yang ambigu juga rawan disalahgunakan.',
            'Gunakan Buffer.from untuk data yang sudah ada dan Buffer.alloc untuk buffer kosong berukuran tertentu.',
            'Buffer.alloc selalu mengisi memori dengan nol dan Buffer.from memiliki perilaku yang jelas per jenis argumen, sehingga tidak ada memori lama yang terbawa.',
        ],
        'mustache_escape' => [
            'Escaping otomatis pada template engine dimatikan (escapeMarkup bernilai false), sehingga nilai disisipkan ke HTML tanpa di-escape.',
            'Bila nilai berasal dari input, penyerang dapat menyisipkan skrip ke halaman (XSS).',
            'Biarkan escaping otomatis aktif. Bila sebagian konten memang berupa HTML, sanitasi bagian itu secara eksplisit sebelum dirender tanpa escape.',
            'Escaping otomatis mengubah karakter khusus HTML menjadi teks, sehingga input tidak dapat menjadi markup atau skrip.',
        ],
        'csrf' => [
            'Middleware methodOverride dipasang sebelum perlindungan CSRF. Metode HTTP dapat diubah sebelum token CSRF diperiksa.',
            'Penyerang dapat mengubah permintaan menjadi metode yang tidak diperiksa sehingga perlindungan CSRF terlewati dan aksi dijalankan atas nama korban.',
            'Pasang middleware CSRF sebelum methodOverride, atau hapus methodOverride bila tidak dibutuhkan.',
            'Dengan urutan ini token CSRF selalu diperiksa terhadap permintaan asli sebelum metode diubah.',
        ],
        'fs_path' => [
            'Fungsi sistem berkas (fs) dipanggil dengan nama file yang tidak literal. Bila nama itu berasal dari input, path dapat diarahkan keluar dari folder yang dimaksud.',
            'Penyerang dapat memakai urutan seperti ../ untuk membaca, menimpa, atau menghapus file di luar folder yang diizinkan (path traversal).',
            'Tentukan folder dasar yang tetap, gabungkan dengan path.resolve, lalu pastikan hasilnya masih berada di dalam folder dasar. Bila memungkinkan, pilih file dari daftar nama yang diizinkan.',
            'Pemeriksaan bahwa path akhir berada di dalam folder dasar menutup jalur traversal, apa pun isi input.',
        ],
        'dynamic_regexp' => [
            'RegExp dibuat dari nilai yang tidak literal. Bila nilai itu berasal dari input, pola dapat dikendalikan pihak luar.',
            'Pola buatan penyerang dapat sangat lambat dievaluasi (ReDoS) sehingga proses tertahan, atau mengubah logika pencocokan.',
            'Gunakan pola literal bila memungkinkan. Bila input harus dicocokkan sebagai teks, escape karakter khusus regex terlebih dahulu dan batasi panjang input.',
            'Pola literal atau input yang di-escape tidak dapat menyisipkan konstruksi regex yang mahal atau mengubah arti pola.',
        ],
        'dynamic_require' => [
            'require() dipanggil dengan nama modul yang tidak literal, sehingga modul yang dimuat ditentukan saat runtime.',
            'Bila nama modul dipengaruhi input, penyerang dapat memuat modul atau file lain dan menjalankan kodenya.',
            'Gunakan require dengan nama modul literal, atau pilih modul dari pemetaan eksplisit nama yang diizinkan.',
            'Daftar modul yang tetap memastikan hanya kode yang memang dimaksud yang dapat dimuat.',
        ],
        'timing' => [
            'Nilai rahasia (mis. token atau password) dibandingkan dengan operator perbandingan biasa yang berhenti pada karakter pertama yang berbeda.',
            'Perbedaan waktu respons dapat dipakai penyerang untuk menebak nilai rahasia sedikit demi sedikit (timing attack).',
            'Bandingkan nilai rahasia dengan crypto.timingSafeEqual pada dua Buffer berpanjang sama, atau bandingkan hash dari kedua nilai.',
            'Perbandingan waktu-konstan membutuhkan waktu yang sama untuk semua masukan, sehingga waktu respons tidak membocorkan isi rahasia.',
        ],
        'weak_random' => [
            'Kode memakai crypto.pseudoRandomBytes, yang tidak menjamin keacakan yang aman secara kriptografi.',
            'Nilai yang dipakai sebagai token, kunci, atau ID rahasia dapat lebih mudah ditebak.',
            'Gunakan crypto.randomBytes atau crypto.randomUUID untuk nilai yang harus sulit ditebak.',
            'Fungsi tersebut memakai sumber acak kriptografis dari sistem operasi, sehingga hasilnya tidak dapat diprediksi.',
        ],
        'redos' => [
            'Pola regex berpotensi mengalami backtracking eksponensial, biasanya karena kuantifier bersarang atau alternatif yang tumpang-tindih.',
            'Input yang dirancang khusus dapat membuat evaluasi regex berjalan sangat lama dan menahan proses (ReDoS), sehingga layanan tidak responsif.',
            'Sederhanakan pola: hindari kuantifier bersarang dan alternatif yang tumpang-tindih, batasi panjang input sebelum dicocokkan, atau ganti dengan parsing manual.',
            'Pola tanpa kuantifier bersarang dievaluasi dalam waktu yang sebanding dengan panjang input, dan batas panjang input membatasi biaya terburuknya.',
        ],
        'bidi' => [
            'Kode memuat karakter kontrol arah teks Unicode (bidi). Karakter ini membuat urutan teks yang tampil berbeda dari urutan yang dibaca mesin.',
            'Kode dapat terlihat aman saat ditinjau padahal logika sebenarnya berbeda (Trojan Source), sehingga perubahan berbahaya lolos review.',
            'Hapus karakter kontrol bidi dari kode. Bila teks berbahasa kanan-ke-kiri dibutuhkan, simpan di file terjemahan atau gunakan escape Unicode yang terlihat jelas.',
            'Tanpa karakter kontrol tersembunyi, yang terlihat saat review sama dengan yang dijalankan.',
        ],
        'invisible' => [
            'Kode memuat karakter Unicode yang tidak terlihat. Karakter ini dapat membuat dua nama tampak sama padahal berbeda.',
            'Logika dapat menyimpang dari yang terlihat saat review, misalnya memanggil variabel atau fungsi yang berbeda dari yang dikira.',
            'Hapus karakter tak terlihat dari kode. Bila karakter itu memang dibutuhkan dalam string, tulis sebagai escape Unicode yang terlihat jelas.',
            'Kode tanpa karakter tersembunyi dapat ditinjau apa adanya, sehingga maksud dan perilaku kode tetap sama.',
        ],
        'debugger' => [
            'Pernyataan debugger tertinggal di kode.',
            'Di browser dengan devtools terbuka, eksekusi akan berhenti; pernyataan ini juga menandakan kode debug yang belum dibersihkan sebelum rilis.',
            'Hapus pernyataan debugger. Gunakan breakpoint di devtools atau logging yang dapat dimatikan untuk debugging.',
            'Kode rilis tanpa pernyataan debugger berperilaku sama di semua lingkungan.',
        ],
        'fallthrough' => [
            'Sebuah case pada switch berlanjut ke case berikutnya tanpa break, return, atau komentar yang menyatakan hal itu disengaja.',
            'Logika case berikutnya ikut dijalankan tanpa disadari, sehingga hasil dapat salah, termasuk pada pemeriksaan hak akses.',
            'Tambahkan break atau return di akhir case. Bila lanjut ke case berikutnya memang disengaja, tulis komentar penanda seperti falls through.',
            'Alur switch menjadi eksplisit sehingga setiap case hanya menjalankan logika yang dimaksud.',
        ],
        'unsafe_finally' => [
            'Blok finally berisi return, throw, break, atau continue yang menimpa hasil dari blok try atau catch.',
            'Error dapat tertelan diam-diam atau nilai kembalian berubah tanpa disadari, sehingga kegagalan tidak terdeteksi.',
            'Pindahkan return/throw keluar dari finally; gunakan finally hanya untuk pembersihan (mis. menutup resource).',
            'finally yang hanya membersihkan tidak mengubah hasil try/catch, sehingga error dan nilai kembalian tetap sampai ke pemanggil.',
        ],
        'unsafe_negation' => [
            'Operator negasi diterapkan pada operan kiri in atau instanceof, misalnya !key in obj, sehingga yang dinegasikan adalah key, bukan hasil pemeriksaannya.',
            'Kondisi hampir selalu bernilai salah atau tidak sesuai maksud, sehingga cabang logika (termasuk validasi) dapat terlewati.',
            'Bungkus pemeriksaan dengan tanda kurung sebelum dinegasikan, misalnya !(key in obj) atau !(value instanceof Type).',
            'Tanda kurung membuat negasi berlaku pada hasil pemeriksaan, sesuai maksud kode.',
        ],
        'self_assign' => [
            'Sebuah variabel atau properti di-assign ke dirinya sendiri, sehingga pernyataan itu tidak berpengaruh.',
            'Biasanya ini tanda salah ketik: nilai yang seharusnya diperbarui tidak berubah, sehingga logika berjalan dengan data lama.',
            'Periksa maksud pernyataan tersebut: perbaiki ruas kanan ke nilai yang benar, atau hapus pernyataan bila memang tidak diperlukan.',
            'Menghapus atau memperbaiki assignment yang tidak berpengaruh membuat kode sesuai maksud dan lebih mudah dibaca.',
        ],
    ];

    /** Null bila rule tidak dikenal; pemanggil mencatat status `failed`. */
    public function forFinding(FindingPromptInput $input): ?RemediationOutput
    {
        $topic = self::RULES[$input->tool.':'.$input->ruleId] ?? null;

        if ($topic === null) {
            return null;
        }

        [$rootCause, $impact, $recommendation, $rationale] = self::TOPICS[$topic];

        return new RemediationOutput($rootCause, $impact, $recommendation, null, $rationale);
    }

    public function forVulnerability(VulnerabilityPromptInput $input): RemediationOutput
    {
        $fix = $input->combinedFix;
        $package = $input->packageName;

        $rootCause = "Paket {$package} versi {$fix->installedVersion} terdampak advisori {$input->osvId} menurut data OSV.";

        $impact = match ($input->severityLabel) {
            'critical' => 'Tingkat keparahan advisori ini critical: kerentanan dapat dieksploitasi dengan dampak sangat besar terhadap aplikasi.',
            'high' => 'Tingkat keparahan advisori ini high: kerentanan berpotensi dieksploitasi dengan dampak besar terhadap aplikasi.',
            'medium' => 'Tingkat keparahan advisori ini medium: dampaknya bergantung pada cara paket dipakai di aplikasi.',
            'low' => 'Tingkat keparahan advisori ini low: dampaknya terbatas, tetapi tetap perlu ditinjau.',
            default => 'Tingkat keparahan advisori ini tidak diketahui dari data OSV; tinjau deskripsi advisori untuk menilai dampaknya pada aplikasi.',
        };

        [$recommendation, $rationale] = match ($fix->status) {
            FixMatchStatus::FixAvailable => [
                "Perbarui {$package} dari versi {$fix->installedVersion} ke versi {$fix->fixedVersion} atau lebih baru, lalu jalankan pengujian aplikasi.",
                "Versi {$fix->fixedVersion} adalah versi perbaikan yang tercatat di OSV dan tidak lagi termasuk rentang terdampak advisori yang ditemukan pada audit ini. Versi itu bukan jaminan aman: advisori lain di luar data audit ini tetap mungkin berlaku.",
            ],
            FixMatchStatus::NoFixRecorded => [
                "OSV tidak mencatat versi perbaikan untuk {$package}. Pertimbangkan mengganti paket dengan alternatif yang terawat, atau batasi pemakaiannya agar fitur yang terdampak tidak menerima input dari luar.",
                'Tanpa versi perbaikan, risiko hanya dapat dikurangi dengan menghindari kode yang terdampak atau mengganti paket.',
            ],
            FixMatchStatus::Undetermined => [
                "Versi perbaikan untuk {$package} tidak dapat dipastikan dari data yang tersedia. Periksa advisori {$input->osvId} untuk mengetahui versi yang tidak terdampak sebelum memperbarui.",
                'Data rentang versi advisori tidak cukup untuk menentukan versi perbaikan secara otomatis, sehingga keputusan pembaruan perlu ditinjau manual.',
            ],
        };

        return new RemediationOutput($rootCause, $impact, $recommendation, null, $rationale);
    }
}
