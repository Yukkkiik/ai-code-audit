import { LoginPage } from "@/components/modals/LoginPage";

const messages: Record<string, string> = {
  oauth_failed: "Login Google gagal. Silakan coba lagi.",
  oauth_cancelled: "Login Google dibatalkan.",
};

export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return <LoginPage error={error ? messages[error] : undefined} />;
}
