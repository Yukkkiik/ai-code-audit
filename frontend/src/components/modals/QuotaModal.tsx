"use client";
import { btn } from "@/components/ui";
import { Modal } from "@/components/ui/Modal";
import { useSession } from "@/components/ui/Session";

export function QuotaModal({ onClose }: { onClose: () => void }) {
  const { quota } = useSession();
  return (
    <Modal title="Kuota AI hari ini habis" onClose={onClose}>
      <p className="text-sm text-muted">
        {quota.used} dari {quota.limit} permintaan terpakai. Kuota direset pada <span className="font-mono">{quota.resets_on}</span> pukul 00:00 WIB.
      </p>
      <button className={`${btn.primary} mt-5 w-full`} onClick={onClose}>Mengerti</button>
    </Modal>
  );
}
