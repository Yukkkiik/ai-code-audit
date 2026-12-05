import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { AuditHeader } from "@/components/audit/AuditHeader";
import { container } from "@/components/ui";
import { audits } from "@/lib/mock";

export default async function AuditLayout({ children, params }: { children: ReactNode; params: Promise<{ id: string }> }) {
  const { id } = await params;
  const audit = audits.find((a) => a.id === id);
  if (!audit) notFound();
  return <div className={`${container} space-y-6 py-8`}><AuditHeader audit={audit} />{children}</div>;
}
