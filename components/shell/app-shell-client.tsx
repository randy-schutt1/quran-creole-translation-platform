"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Sidebar } from "./sidebar";
import { TopHeader } from "./top-header";
import { I18nProvider } from "@/components/i18n/i18n-provider";
import { ReferenceProvider } from "@/components/shared/reference-provider";
import type { Locale } from "@/lib/i18n/config";

const COLLAPSE_KEY = "qctp_sidebar_collapsed";

export function AppShellClient({
  actorLabel,
  isAdmin,
  isCommenter = false,
  initialLocale,
  initialReferences,
  children,
}: {
  actorLabel: string | null;
  isAdmin: boolean;
  isCommenter?: boolean;
  initialLocale?: Locale;
  initialReferences?: { fr: boolean; en: boolean };
  children: React.ReactNode;
}) {
  // Desktop: collapsed (icon-only) sidebar, persisted across sessions.
  const [collapsed, setCollapsed] = useState(false);
  // Mobile / tablet: slide-in drawer.
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem(COLLAPSE_KEY) === "1");
    } catch {
      /* ignore */
    }
  }, []);

  // Close the mobile drawer whenever the route changes.
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  function toggleCollapse() {
    setCollapsed((c) => {
      const next = !c;
      try {
        localStorage.setItem(COLLAPSE_KEY, next ? "1" : "0");
      } catch {
        /* ignore */
      }
      return next;
    });
  }

  return (
    <I18nProvider initialLocale={initialLocale}>
      <ReferenceProvider initial={initialReferences}>
      <div className="flex min-h-screen">
        <Sidebar
          isAdmin={isAdmin}
          isCommenter={isCommenter}
          collapsed={collapsed}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
          onToggleCollapse={toggleCollapse}
        />
        <div className="flex flex-1 flex-col min-w-0">
          <TopHeader
            actorLabel={actorLabel}
            isAdmin={isAdmin}
            isCommenter={isCommenter}
            onOpenMenu={() => setMobileOpen(true)}
          />
          <main className="flex-1 p-4 sm:p-6">{children}</main>
        </div>
      </div>
      </ReferenceProvider>
    </I18nProvider>
  );
}
