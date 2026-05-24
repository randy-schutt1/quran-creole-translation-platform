import { Sidebar } from "./sidebar";
import { TopHeader } from "./top-header";
import { getActorLabel } from "@/lib/auth/actor";

export async function AppShell({ children }: { children: React.ReactNode }) {
  const actorLabel = await getActorLabel();
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <TopHeader actorLabel={actorLabel} />
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
