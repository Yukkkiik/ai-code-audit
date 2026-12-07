"use client";
import { SastView } from "@/components/audit/SastView";
import { StagePage } from "@/components/audit/StagePage";

export default function Page() {
  return <StagePage stage="sast">{(empty) => <SastView empty={empty} />}</StagePage>;
}
