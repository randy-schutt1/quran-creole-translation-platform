import { AppShellClient } from "./app-shell-client";
import { OnboardingTour } from "@/components/shared/onboarding-tour";
import { getActorLabel, getGateRole, isCurrentUserAdmin } from "@/lib/auth/actor";
import { getLocale } from "@/lib/i18n/server";
import { getReferenceSettings } from "@/lib/db/settings";

export async function AppShell({ children }: { children: React.ReactNode }) {
  const [actorLabel, isAdmin, gateRole, locale, references] = await Promise.all([
    getActorLabel(),
    isCurrentUserAdmin(),
    getGateRole(),
    getLocale(),
    getReferenceSettings(),
  ]);
  // Comment-only volunteers get a slimmed sidebar (read + comment surfaces).
  const isCommenter = gateRole === "c";
  return (
    <>
      <AppShellClient
        actorLabel={actorLabel}
        isAdmin={isAdmin}
        isCommenter={isCommenter}
        initialLocale={locale}
        initialReferences={references}
      >
        {children}
      </AppShellClient>
      <OnboardingTour />
    </>
  );
}
