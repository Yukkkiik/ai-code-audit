import Link from "next/link";
import { btn, container, Empty } from "@/components/ui";

export default function NotFound() {
  return <div className={`${container} py-16`}><Empty title="Tidak ditemukan"><Link href="/" className={`${btn.primary} mt-3`}>Ke beranda</Link></Empty></div>;
}
