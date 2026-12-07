"use client";
import { ScaView } from "@/components/audit/ScaView";
import { StagePage } from "@/components/audit/StagePage";

export default function Page() {
  return <StagePage stage="sca">{(empty) => <ScaView empty={empty} />}</StagePage>;
}
