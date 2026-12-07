"use client";
import { useRouter } from "next/navigation";
import { LoginModal } from "@/components/modals/LoginModal";

export function LoginPage({ error }: { error?: string }) {
  const router = useRouter();
  return <LoginModal error={error} onClose={() => router.push("/")} />;
}
