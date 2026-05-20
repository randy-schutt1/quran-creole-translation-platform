import {
  BookOpen,
  Bell,
  ChevronLeft,
  ChevronRight,
  Bookmark,
  Copy,
  GitCompare,
  Check,
  Undo2,
  Sparkles,
  Plus,
  LayoutDashboard,
  ListChecks,
  History,
  MoreHorizontal,
} from "lucide-react";
import Link from "next/link";

export default function MobileReviewerPage() {
  return (
    <div className="min-h-screen bg-bg flex justify-center">
      <div className="w-full max-w-md bg-card min-h-screen shadow-pop">
        {/* Faux status bar */}
        <div className="h-8 flex items-center justify-between px-4 text-[11px] text-muted">
          <span>9:41</span>
          <span>···  •  ⌁</span>
        </div>

        {/* Top header */}
        <header className="flex items-center justify-between px-4 py-2 border-b border-line">
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-md bg-haiti-navy text-white grid place-items-center">
              <BookOpen className="h-4 w-4" />
            </div>
            <div className="leading-tight">
              <div className="text-[12.5px] font-semibold text-ink">Haitian Creole</div>
              <div className="text-[11px] text-muted -mt-0.5">Qur&apos;an Meanings</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button className="h-8 px-3 rounded-md border border-line text-[11.5px] inline-flex items-center gap-1.5">
              <BookOpen className="h-3.5 w-3.5" /> View Surah
            </button>
            <button className="h-8 w-8 grid place-items-center rounded-md border border-line relative">
              <Bell className="h-3.5 w-3.5" />
              <span className="absolute -top-1 -right-1 h-3.5 min-w-3.5 px-1 rounded-full bg-haiti-red text-white text-[9px] font-semibold grid place-items-center">
                3
              </span>
            </button>
            <div className="h-7 w-7 rounded-full bg-haiti-blue text-white grid place-items-center text-[10px] font-semibold">IR</div>
          </div>
        </header>

        <main className="px-4 py-4 space-y-4">
          {/* Title */}
          <div>
            <h1 className="text-[18px] font-semibold text-ink">Reviewer View</h1>
            <p className="text-[12px] text-muted">Review and approve translations with clarity and precision.</p>
          </div>

          {/* Progress */}
          <div className="rounded-lg border border-line p-3">
            <div className="flex items-center justify-between text-[12px]">
              <span className="font-medium">Surah 2 (Al-Baqarah) Progress</span>
              <span className="tabular-nums text-muted">154 / 286 ayahs · 65%</span>
            </div>
            <div className="mt-2 h-1.5 rounded-full bg-slate-100 overflow-hidden">
              <div className="h-full bg-haiti-blue" style={{ width: "65%" }} />
            </div>
          </div>

          {/* Prev/Next nav */}
          <div className="flex items-center justify-between text-[12.5px]">
            <button className="inline-flex items-center gap-1 text-muted">
              <ChevronLeft className="h-3.5 w-3.5" /> Previous · Ayah 2:153
            </button>
            <span className="text-ink font-medium">Ayah 2:154</span>
            <button className="inline-flex items-center gap-1 text-muted">
              Next · Ayah 2:155 <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="text-[11px] text-muted text-center">Juz 2 · Page 24</div>

          {/* Arabic */}
          <section className="rounded-lg border border-line p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-wider text-muted font-medium">Arabic Text</span>
              <button className="text-[11px] text-haiti-blue inline-flex items-center gap-1">
                <Copy className="h-3 w-3" /> Copy Arabic
              </button>
            </div>
            <div className="arabic text-[24px] leading-[2] mt-2 text-center text-ink" lang="ar">
              وَلَا تَقُولُوا لِمَنْ يُقْتَلُ فِي سَبِيلِ اللَّهِ أَمْوَاتٌ ۚ بَلْ أَحْيَاءٌ وَلَٰكِنْ لَا تَشْعُرُونَ
            </div>
          </section>

          {/* AI Draft */}
          <section className="rounded-lg border border-line p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-wider text-purple-accent font-medium inline-flex items-center gap-1">
                <Sparkles className="h-3 w-3" /> AI Draft Translation
              </span>
              <button className="text-[11px] text-haiti-blue inline-flex items-center gap-1">
                <GitCompare className="h-3 w-3" /> Compare
              </button>
            </div>
            <p className="text-[13.5px] text-ink mt-1.5 leading-relaxed">
              Epi pa di moun yo ki mouri nan chemen Bondye yo mouri. Okontrè, yo vivan, men nou pa konnen sa.
            </p>
            <div className="mt-2 text-[11px] text-muted inline-flex items-center gap-1.5">
              AI Confidence: <span className="text-approval font-medium">92%</span>
              · Generated May 20, 2026 · 9:02 AM
            </div>
          </section>

          {/* Your Final Translation */}
          <section className="rounded-lg border border-haiti-blue/30 ring-1 ring-haiti-blue/20 p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-wider text-haiti-blue font-medium">
                Your Final Translation
              </span>
              <span className="text-[11px] inline-flex items-center gap-1 text-warning">
                <span className="h-1.5 w-1.5 rounded-full bg-warning" /> Edited
              </span>
            </div>
            <textarea
              className="mt-2 w-full min-h-[88px] rounded-md border border-line bg-white px-3 py-2 text-[14px] text-ink focus:outline-none focus:ring-2 focus:ring-ring/40"
              defaultValue="Epi pa di moun yo ki mouri nan chemen Bondye yo mouri. Okontrè, yo vivan, men nou pa konnen."
            />
            <div className="mt-1.5 flex items-center justify-between text-[11px] text-muted">
              <span>10 / 12</span>
              <span>Make sure translation is accurate, clear, and faithful to the Arabic meaning.</span>
            </div>
          </section>

          {/* Reviewer Comments */}
          <section className="rounded-lg border border-line p-4">
            <div className="text-[11px] uppercase tracking-wider text-muted font-medium mb-2">
              Reviewer Comments
            </div>
            <div className="rounded-md border border-line bg-slate-50/60 p-3">
              <div className="flex items-center justify-between text-[11.5px]">
                <span className="font-medium text-ink inline-flex items-center gap-1.5">
                  Imam Reviewer
                  <span className="pill pill-blue">Internal Note</span>
                </span>
                <span className="text-muted">May 20, 2026</span>
              </div>
              <p className="text-[13px] text-ink mt-1">
                Good. Clear and faithful. &quot;Okontrè&quot; captures the contrast well.
              </p>
            </div>
            <button className="mt-2 inline-flex items-center gap-1 text-[12px] text-haiti-blue font-medium">
              <Plus className="h-3.5 w-3.5" /> Add Comment
            </button>
          </section>

          {/* Action buttons */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button className="h-11 rounded-md border border-line text-haiti-red font-medium inline-flex items-center justify-center gap-1.5">
              <Undo2 className="h-4 w-4" /> Request Revision
            </button>
            <button className="h-11 rounded-md bg-approval text-white font-medium inline-flex items-center justify-center gap-1.5">
              <Check className="h-4 w-4" /> Approve Translation
            </button>
          </div>

          <div className="text-[11px] text-approval-ink bg-approval-soft border border-emerald-100 rounded-md px-3 py-2 inline-flex items-center gap-1.5">
            <Check className="h-3 w-3" /> Auto-saved · Last saved May 20, 2026 · 9:36 AM
          </div>

          {/* Bottom tabbar */}
          <nav className="grid grid-cols-5 gap-1 pt-4 pb-2 border-t border-line mt-4 -mx-4 px-4">
            {[
              { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
              { icon: BookOpen, label: "Surahs", href: "/surahs" },
              { icon: ListChecks, label: "Review Queue", href: "/review-queue", active: true },
              { icon: History, label: "History", href: "/version-history" },
              { icon: MoreHorizontal, label: "More", href: "/admin" },
            ].map((t) => (
              <Link
                key={t.label}
                href={t.href}
                className={`flex flex-col items-center gap-0.5 py-1.5 rounded-md text-[10.5px] ${
                  t.active ? "text-haiti-blue" : "text-muted"
                }`}
              >
                <t.icon className="h-4 w-4" />
                {t.label}
              </Link>
            ))}
          </nav>
        </main>
      </div>
    </div>
  );
}
