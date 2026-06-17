import { AppShellClient } from "./app-shell-client";
import { OnboardingTour } from "@/components/shared/onboarding-tour";
import { getActorLabel, isCurrentUserAdmin } from "@/lib/auth/actor";
import { getLocale } from "@/lib/i18n/server";
import { getFrenchReferenceEnabled } from "@/lib/db/settings";

export async function AppShell({ children }: { children: React.ReactNode }) {
  const [actorLabel, isAdmin, locale, frenchEnabled] = await Promise.all([
    getActorLabel(),
    isCurrentUserAdmin(),
    getLocale(),
    getFrenchReferenceEnabled(),
  ]);
  return (
    <>
      <AppShellClient
        actorLabel={actorLabel}
        isAdmin={isAdmin}
        initialLocale={locale}
        initialFrenchReference={frenchEnabled}
      >
        {children}
      </AppShellClient>
      <OnboardingTour />
    </>
  );
}
