import { AppShellClient } from "./app-shell-client";
import { OnboardingTour } from "@/components/shared/onboarding-tour";
import { getActorLabel, isCurrentUserAdmin } from "@/lib/auth/actor";

export async function AppShell({ children }: { children: React.ReactNode }) {
  const [actorLabel, isAdmin] = await Promise.all([
    getActorLabel(),
    isCurrentUserAdmin(),
  ]);
  return (
    <>
      <AppShellClient actorLabel={actorLabel} isAdmin={isAdmin}>
        {children}
      </AppShellClient>
      <OnboardingTour />
    </>
  );
}
