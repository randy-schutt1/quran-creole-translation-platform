"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  BookOpen,
  BookText,
  ListChecks,
  Sparkles,
  CheckCircle2,
  BookMarked,
  MessagesSquare,
  CalendarDays,
  Download,
  Settings,
  History,
  Upload,
} from "lucide-react";
import { cn } from "@/lib/utils";

type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  adminOnly?: boolean;
};

const items: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/read", label: "Read Qur'an", icon: BookText },
  { href: "/import", label: "Imam Import", icon: Upload },
  { href: "/surahs", label: "Surahs", icon: BookOpen },
  { href: "/review-queue", label: "Review Queue", icon: ListChecks },
  { href: "/ai-drafts", label: "AI Drafts", icon: Sparkles },
  { href: "/approved", label: "Approved Sections", icon: CheckCircle2 },
  { href: "/glossary", label: "Glossary", icon: BookMarked },
  { href: "/discussion-notes", label: "Discussion Notes", icon: MessagesSquare },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/version-history", label: "Version History", icon: History },
  { href: "/exports", label: "Exports", icon: Download },
  { href: "/admin", label: "Admin", icon: Settings, adminOnly: true },
];

export function Sidebar({ isAdmin = false }: { isAdmin?: boolean }) {
  const pathname = usePathname();
  const visibleItems = items.filter((i) => !i.adminOnly || isAdmin);
  return (
    <aside
      data-tour="sidebar"
      className="hidden lg:flex w-64 shrink-0 flex-col text-white relative bg-gradient-to-b from-haiti-blue via-haiti-blue to-haiti-navy"
    >
      {/* Header */}
      <div className="px-5 pt-6 pb-5 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div
            className="h-10 w-10 rounded-full grid place-items-center ring-2 ring-white/25 shadow-[0_2px_8px_rgba(212,175,55,0.35)]"
            style={{
              background:
                "radial-gradient(circle at 30% 30%, #F4D78A 0%, #D4AF37 55%, #9C7A1F 100%)",
            }}
          >
            <BookOpen className="h-5 w-5 text-haiti-navy" strokeWidth={2.25} />
          </div>
          <div className="leading-tight">
            <div className="text-[15px] font-semibold">Haitian Creole</div>
            <div className="text-[15px] font-semibold -mt-0.5">Qur&apos;an Meanings</div>
            <div className="text-[10.5px] uppercase tracking-wider text-white/55 mt-1">
              Translation Review Platform
            </div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {visibleItems.map(({ href, label, icon: Icon }) => {
          const active =
            href === "/dashboard"
              ? pathname === "/dashboard" || pathname === "/"
              : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              data-tour={`nav-${href}`}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-[13.5px] font-medium transition-colors",
                active
                  ? "bg-white/10 text-white ring-1 ring-white/15"
                  : "text-white/75 hover:bg-white/5 hover:text-white",
              )}
            >
              <Icon className="h-4 w-4 opacity-80" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Quote */}
      <div className="px-5 py-4 text-[12px] text-white/70 leading-relaxed border-t border-white/10">
        <p className="italic">
          &ldquo;Indeed, the most noble of you in the sight of Allah is the most
          righteous of you.&rdquo;
        </p>
        <p className="mt-1 text-white/50">Qur&apos;an 49:13</p>
      </div>

      {/* Haitian red strip */}
      <div className="h-1.5 w-full bg-haiti-red" />
    </aside>
  );
}
