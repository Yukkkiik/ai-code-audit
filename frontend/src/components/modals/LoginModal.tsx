"use client";
import { useEffect, useRef, useState } from "react";
import { btn, SampleLabel } from "@/components/ui";
import { Modal } from "@/components/ui/Modal";

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.600l6.7-6.700C35.600 2.600 30.200 0 24 0 14.600 0 6.600 5.400 2.600 13.200l7.800 6.100C12.300 13.600 17.700 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.100-.4-4.500H24v9h12.700c-.6 3-2.300 5.500-4.800 7.200l7.600 5.900c4.400-4.100 7-10.100 7-17.600z" />
      <path fill="#FBBC05" d="M10.4 28.7a14.5 14.5 0 0 1 0-9.4l-7.8-6.1a24 24 0 0 0 0 21.6l7.8-6.1z" />
      <path fill="#34A853" d="M24 48c6.2 0 11.500-2 15.500-5.6l-7.6-5.9c-2.1 1.4-4.8 2.300-7.9 2.300-6.3 0-11.7-4.100-13.6-9.9l-7.8 6.1C6.6 42.6 14.600 48 24 48z" />
    </svg>
  );
}

export function LoginModal({ onClose, onSuccess, error }: { onClose: () => void; onSuccess: () => void; error?: string }) {
  const [loading, setLoading] = useState(false);
  const timer = useRef<number>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <Modal title="Masuk ke AuditKode" onClose={onClose}>
      <p className="text-sm text-muted">Login untuk menyimpan riwayat, meminta rekomendasi AI (berkuota harian), dan ekspor laporan.</p>
      {error && <p role="alert" className="mt-4 rounded-2xl bg-pink-soft p-3 text-sm text-pink-ink">{error}</p>}
      <button
        className={`${btn.primary} mt-5 w-full`}
        disabled={loading}
        onClick={() => {
          setLoading(true);
          // Integrasi: arahkan ke GET /api/v1/auth/google/redirect.
          timer.current = window.setTimeout(onSuccess, 900);
        }}
      >
        <span className="rounded-full bg-white p-0.5"><GoogleIcon /></span>
        {loading ? "Menghubungkan ke Google…" : "Lanjutkan dengan Google"}
      </button>
      <button className={`${btn.secondary} mt-3 w-full`} onClick={onClose}>Lanjut sebagai tamu</button>
      <p className="mt-4 flex items-center justify-center gap-2 text-xs text-muted"><SampleLabel /> Login disimulasikan.</p>
    </Modal>
  );
}
