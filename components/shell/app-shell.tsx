import { Sidebar } from "./sidebar";
import { TopHeader } from "./top-header";
import { OnboardingTour } from "@/components/shared/onboarding-tour";
import { getActorLabel, isCurrentUserAdmin } from "@/lib/auth/actor";

export async function AppShell({ children }: { children: React.ReactNode }) {
  const [actorLabel, isAdmin] = await Promise.all([
    getActorLabel(),
    isCurrentUserAdmin(),
  ]);
  return (
    <div className="flex min-h-screen">
      <Sidebar isAdmin={isAdmin} />
      <div className="flex-1 flex flex-col min-w-0">
        <TopHeader actorLabel={actorLabel} isAdmin={isAdmin} />
        <main className="flex-1 p-6">{children}</main>
      </div>
      <OnboardingTour />
    </div>
  );
}
