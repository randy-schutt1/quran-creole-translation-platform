import { AppShellClient } from "./app-shell-client";
import { OnboardingTour } from "@/components/shared/onboarding-tour";
import { getActorLabel, isCurrentUserAdmin } from "@/lib/auth/actor";
import { hasWriteAccess } from "@/lib/auth/roles";
import { getLocale } from "@/lib/i18n/server";
import { getReferenceSettings } from "@/lib/db/settings";

export async function AppShell({ children }: { children: React.ReactNode }) {
  const [actorLabel, isAdmin, canWrite, locale, references] = await Promise.all([
    getActorLabel(),
    isCurrentUserAdmin(),
    hasWriteAccess(),
    getLocale(),
    getReferenceSettings(),
  ]);
  return (
    <>
      <AppShellClient
        actorLabel={actorLabel}
        isAdmin={isAdmin}
        canWrite={canWrite}
        initialLocale={locale}
        initialReferences={references}
      >
        {children}
      </AppShellClient>
      <OnboardingTour />
    </>
  );
}
