import { Topbar } from "@/components/topbar";
import { getAdminActor } from "@/lib/admin-guard";
import { HopThu } from "./hop-thu-client";

export const dynamic = "force-dynamic";
export const metadata = { title: "Hộp thư đa kênh" };

export default async function HopThuPage() {
  const actor = await getAdminActor();
  return (
    <>
      <Topbar title="Hộp thư đa kênh" subtitle="Fanpage inbox + bình luận · nền tảng riêng LBT" />
      <HopThu laChu={actor?.role === "owner"} />
    </>
  );
}
