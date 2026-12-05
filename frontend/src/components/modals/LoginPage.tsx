"use client";
import { useRouter } from "next/navigation";
import { LoginModal } from "@/components/modals/LoginModal";
import { useSession } from "@/components/ui/Session";

export function LoginPage({ error }: { error?: string }) {
  const router = useRouter();
  const { login } = useSession();
  return <LoginModal error={error} onClose={() => router.push("/")} onSuccess={() => { login(); router.push("/"); }} />;
}
