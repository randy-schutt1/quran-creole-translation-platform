import { AppShellClient } from "./app-shell-client";
import { OnboardingTour } from "@/components/shared/onboarding-tour";
import { getActorLabel, isCurrentUserAdmin } from "@/lib/auth/actor";
import { getLocale } from "@/lib/i18n/server";

export async function AppShell({ children }: { children: React.ReactNode }) {
  const [actorLabel, isAdmin, locale] = await Promise.all([
    getActorLabel(),
    isCurrentUserAdmin(),
    getLocale(),
  ]);
  return (
    <>
      <AppShellClient actorLabel={actorLabel} isAdmin={isAdmin} initialLocale={locale}>
        {children}
      </AppShellClient>
      <OnboardingTour />
    </>
  );
}
