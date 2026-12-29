"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  LayoutDashboard,
  Library,
  BookOpen,
  BookText,
  ListChecks,
  Sparkles,
  CheckCircle2,
  BookMarked,
  BookCopy,
  ListTree,
  ScrollText,
  MessagesSquare,
  CalendarDays,
  Download,
  Settings,
  History,
  Upload,
  X,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useT } from "@/components/i18n/i18n-provider";
import { IS_DEMO } from "@/lib/demo/mode";

type NavItem = {
  href: string;
  labelKey: string;
  icon: React.ComponentType<{ className?: string }>;
  adminOnly?: boolean;
  /** Visible to comment-only volunteers (read + comment surfaces). */
  commenterOk?: boolean;
};

const items: NavItem[] = [
  { href: "/dashboard", labelKey: "nav.dashboard", icon: LayoutDashboard, commenterOk: true },
  { href: "/read", labelKey: "nav.read", icon: BookText, commenterOk: true },
  { href: "/import", labelKey: "nav.import", icon: Upload },
  { href: "/surahs", labelKey: "nav.surahs", icon: BookOpen },
  { href: "/review-queue", labelKey: "nav.reviewQueue", icon: ListChecks },
  { href: "/intros", labelKey: "nav.introEditor", icon: ScrollText },
  { href: "/sections", labelKey: "nav.sectionEditor", icon: ListTree },
  { href: "/ai-drafts", labelKey: "nav.aiDrafts", icon: Sparkles },
  { href: "/approved", labelKey: "nav.approved", icon: CheckCircle2, commenterOk: true },
  { href: "/glossary", labelKey: "nav.glossary", icon: BookMarked, commenterOk: true },
  { href: "/discussion-notes", labelKey: "nav.discussion", icon: MessagesSquare, commenterOk: true },
  { href: "/calendar", labelKey: "nav.calendar", icon: CalendarDays },
  { href: "/version-history", labelKey: "nav.versionHistory", icon: History, commenterOk: true },
  { href: "/book", labelKey: "nav.book", icon: BookCopy, commenterOk: true },
  { href: "/exports", labelKey: "nav.exports", icon: Download },
  { href: "/admin", labelKey: "nav.admin", icon: Settings, adminOnly: true },
];

export function Sidebar({
  isAdmin = false,
  isCommenter = false,
  collapsed = false,
  mobileOpen = false,
  onCloseMobile,
  onToggleCollapse,
}: {
  isAdmin?: boolean;
  isCommenter?: boolean;
  collapsed?: boolean;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
  onToggleCollapse?: () => void;
}) {
  const pathname = usePathname();
  const t = useT();
  // Comment-only volunteers see only read + comment surfaces; everyone else
  // sees everything except the admin-only section (unless they're admin).
  const visibleItems = items.filter((i) =>
    isCommenter ? i.commenterOk : !i.adminOnly || isAdmin,
  );

  return (
    <>
      {/* Mobile backdrop */}
      {mobileOpen ? (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={onCloseMobile}
          aria-hidden
        />
      ) : null}

      <aside
        data-tour="sidebar"
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex flex-col text-white shadow-xl transition-all duration-200",
          "bg-gradient-to-b from-haiti-blue via-haiti-blue to-haiti-navy",
          // mobile drawer: full menu width, slide in/out
          "w-64",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
          // desktop: always visible, static, width depends on collapsed
          "lg:static lg:translate-x-0 lg:z-auto lg:shadow-none",
          collapsed ? "lg:w-[76px]" : "lg:w-64",
        )}
      >
        {/* Header */}
        <div className="flex items-center gap-3 border-b border-white/10 px-5 pb-5 pt-6">
          <div
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full ring-2 ring-white/25 shadow-[0_2px_8px_rgba(212,175,55,0.35)]"
            style={{
              background:
                "radial-gradient(circle at 30% 30%, #F4D78A 0%, #D4AF37 55%, #9C7A1F 100%)",
            }}
          >
            <BookOpen className="h-5 w-5 text-haiti-navy" strokeWidth={2.25} />
          </div>
          <div className={cn("leading-tight", collapsed && "lg:hidden")}>
            <div className="text-[15px] font-semibold">Haitian Creole</div>
            <div className="-mt-0.5 text-[15px] font-semibold">Qur&apos;an Meanings</div>
            <div className="mt-1 text-[10.5px] uppercase tracking-wider text-white/55">
              Translation Review Platform
            </div>
          </div>
          {/* Mobile close button */}
          <button
            type="button"
            aria-label="Close menu"
            onClick={onCloseMobile}
            className="ml-auto grid h-8 w-8 place-items-center rounded-md text-white/80 hover:bg-white/10 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4">
          {visibleItems.map(({ href, labelKey, icon: Icon }) => {
            const label = t(labelKey);
            const active =
              href === "/dashboard"
                ? pathname === "/dashboard" || pathname === "/"
                : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                data-tour={`nav-${href}`}
                title={collapsed ? label : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-[13.5px] font-medium transition-colors",
                  collapsed && "lg:justify-center lg:px-2",
                  active
                    ? "bg-white/10 text-white ring-1 ring-white/15"
                    : "text-white/75 hover:bg-white/5 hover:text-white",
                )}
              >
                <Icon className="h-4 w-4 shrink-0 opacity-80" />
                <span className={cn(collapsed && "lg:hidden")}>{label}</span>
              </Link>
            );
          })}
          {/* The book platform: a separate app with the same sign-in. A plain
              link, because Next would prefetch a <Link> and use up the ticket. */}
          {IS_DEMO ? null : (
            <a
              href="/auth/to-books"
              title={collapsed ? t("nav.booksPlatform") : undefined}
              className={cn(
                "!mt-3 flex items-center gap-3 rounded-md bg-white/5 px-3 py-2 text-[13.5px] font-medium text-white ring-1 ring-white/10 transition-colors hover:bg-white/15",
                collapsed && "lg:justify-center lg:px-2",
              )}
            >
              <Library className="h-4 w-4 shrink-0 text-gold" />
              <span className={cn("flex-1", collapsed && "lg:hidden")}>{t("nav.booksPlatform")}</span>
              <ArrowUpRight className={cn("h-4 w-4 opacity-70", collapsed && "lg:hidden")} />
            </a>
          )}
        </nav>

        {/* Collapse / expand toggle — desktop only */}
        <div className="hidden border-t border-white/10 px-3 py-2 lg:block">
          <button
            type="button"
            onClick={onToggleCollapse}
            title={collapsed ? "Expand menu" : "Collapse menu"}
            className={cn(
              "flex w-full items-center gap-3 rounded-md px-3 py-2 text-[13px] font-medium text-white/70 transition-colors hover:bg-white/5 hover:text-white",
              collapsed && "justify-center px-2",
            )}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4 shrink-0" />
            ) : (
              <PanelLeftClose className="h-4 w-4 shrink-0" />
            )}
            <span className={cn(collapsed && "hidden")}>{t("common.collapse")}</span>
          </button>
        </div>

        {/* Quote */}
        <div
          className={cn(
            "border-t border-white/10 px-5 py-4 text-[12px] leading-relaxed text-white/70",
            collapsed && "lg:hidden",
          )}
        >
          <p className="italic">
            &ldquo;Indeed, the most noble of you in the sight of Allah is the most
            righteous of you.&rdquo;
          </p>
          <p className="mt-1 text-white/50">Qur&apos;an 49:13</p>
        </div>

        {/* Haitian red strip */}
        <div className="h-1.5 w-full bg-haiti-red" />
      </aside>
    </>
  );
}
