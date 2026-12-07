import type { ReactNode } from "react";
import { AuditProvider } from "@/components/audit/AuditProvider";
import { AuditShell } from "@/components/audit/AuditShell";

export default async function AuditLayout({ children, params }: { children: ReactNode; params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AuditProvider key={id} id={id}><AuditShell>{children}</AuditShell></AuditProvider>;
}
