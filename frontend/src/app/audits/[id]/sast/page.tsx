import { SastView } from "@/components/audit/SastView";
import { StagePage } from "@/components/audit/StagePage";
import type { PageProps } from "@/lib/preview";

export default function Page(props: PageProps) {
  return <StagePage {...props} stage="sast">{(empty) => <SastView empty={empty} />}</StagePage>;
}
