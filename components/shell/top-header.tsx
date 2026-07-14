"use client";

import { Bell, HelpCircle, LogOut, Menu, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { logoutAction } from "@/lib/actions/auth";
import { useT } from "@/components/i18n/i18n-provider";
import { LocaleToggle } from "@/components/i18n/locale-toggle";

function initialsFor(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "—";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function TopHeader({
  actorLabel,
  isAdmin = false,
  isCommenter = false,
  onOpenMenu,
}: {
  actorLabel: string | null;
  isAdmin?: boolean;
  isCommenter?: boolean;
  onOpenMenu?: () => void;
}) {
  const router = useRouter();
  const t = useT();
  const displayName = actorLabel?.trim() || t("common.reviewer");
  const initials = initialsFor(displayName);
  const roleLabel = isAdmin
    ? t("common.projectAdmin")
    : isCommenter
      ? t("common.volunteer")
      : t("common.reviewer");
  function goToSearch(query: string) {
    const clean = query.trim();
    router.push(clean ? `/surahs?query=${encodeURIComponent(clean)}` : "/surahs");
  }

  return (
    <header className="h-16 bg-white border-b border-line flex items-center px-4 sm:px-6 gap-3 sm:gap-4 sticky top-0 z-20">
      {/* Mobile / tablet menu button */}
      <button
        type="button"
        aria-label={t("common.openMenu")}
        onClick={onOpenMenu}
        className="grid h-9 w-9 shrink-0 place-items-center rounded-md border border-line bg-white text-slate-600 hover:bg-slate-50 lg:hidden"
      >
        <Menu className="h-5 w-5" />
      </button>
      <form
        data-tour="search"
        className="flex-1 max-w-2xl relative"
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          goToSearch(String(data.get("q") ?? ""));
        }}
      >
        <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          name="q"
          placeholder={t("common.search")}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              goToSearch(event.currentTarget.value);
            }
          }}
          className="h-9 w-full rounded-md border border-line bg-slate-50/60 pl-9 pr-3 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-ring/40"
        />
      </form>
      <div className="ml-auto flex items-center gap-2 sm:gap-3">
        <LocaleToggle />
        <button
          type="button"
          data-tour="help"
          onClick={() => window.dispatchEvent(new Event("start-onboarding"))}
          className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-line bg-white text-[12.5px] font-medium text-haiti-blue hover:bg-blue-50 hover:border-blue-200 transition-colors"
        >
          <HelpCircle className="h-4 w-4" />
          <span className="hidden sm:inline">{t("common.guide")}</span>
        </button>
        <button
          type="button"
          aria-label="Notifications"
          onClick={() => router.push("/review-queue")}
          className="relative h-9 w-9 rounded-md border border-line bg-white grid place-items-center hover:bg-slate-50"
        >
          <Bell className="h-4 w-4 text-slate-600" />
          <span className="absolute -top-1 -right-1 h-4 min-w-4 px-1 rounded-full bg-haiti-red text-white text-[10px] font-semibold grid place-items-center">
            3
          </span>
        </button>
        <div
          data-tour="profile"
          className="flex items-center gap-2 pl-3 pr-2 py-1 rounded-full bg-slate-50 border border-line"
        >
          <div className="h-7 w-7 rounded-full bg-haiti-blue text-white grid place-items-center text-[11px] font-semibold">
            {initials}
          </div>
          <div className="leading-tight">
            <div className="text-[12.5px] font-semibold">{displayName}</div>
            <div className="text-[10.5px] text-muted">{roleLabel}</div>
          </div>
          <form action={logoutAction}>
            <button
              type="submit"
              aria-label={t("common.signOut")}
              title={t("common.signOut")}
              className="h-7 w-7 grid place-items-center rounded-full text-slate-500 hover:text-haiti-red hover:bg-white transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
