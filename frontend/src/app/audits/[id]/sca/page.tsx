import { ScaView } from "@/components/audit/ScaView";
import { StagePage } from "@/components/audit/StagePage";
import type { PageProps } from "@/lib/preview";

export default function Page(props: PageProps) {
  return <StagePage {...props} stage="sca">{(empty) => <ScaView empty={empty} />}</StagePage>;
}
