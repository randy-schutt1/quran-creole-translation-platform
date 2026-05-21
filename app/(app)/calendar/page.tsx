import { CalendarDays, ListChecks, TrendingUp, AlertTriangle, ChevronLeft, ChevronRight, Download, Filter, RefreshCw } from "lucide-react";
import { AddEventButton, AddMilestoneButton } from "@/components/shared/calendar-buttons";
import { DeleteButton } from "@/components/shared/delete-button";
import { PageHeader } from "@/components/shared/page-header";
import { KpiCard } from "@/components/shared/kpi-card";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MiniBar } from "@/components/shared/charts";
import { getCalendarEvents, getCalendarTotals, getMilestones } from "@/lib/db";

const legend: { label: string; color: string }[] = [
  { label: "Milestone",  color: "#00209F" },
  { label: "Review",     color: "#D97706" },
  { label: "Discussion", color: "#7C3AED" },
  { label: "AI draft",   color: "#A78BFA" },
  { label: "Deadline",   color: "#D21034" },
];

const eventTone = {
  milestone:  "bg-blue-50 text-haiti-blue border-l-2 border-haiti-blue",
  review:     "bg-amber-50 text-warning-ink border-l-2 border-warning",
  discussion: "bg-violet-50 text-purple-accent border-l-2 border-purple-accent",
  ai:         "bg-violet-50/60 text-purple-accent border-l-2 border-purple-accent/60",
  deadline:   "bg-red-50 text-haiti-red border-l-2 border-haiti-red",
} as const;

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export const dynamic = "force-dynamic";

export default async function CalendarPage({
  searchParams,
}: {
  searchParams?: Promise<{ y?: string; m?: string }>;
}) {
  const { y, m } = (await searchParams) ?? {};
  const [calendarEvents, calendarTotals, milestones] = await Promise.all([
    getCalendarEvents(),
    getCalendarTotals(),
    getMilestones(),
  ]);

  const now = new Date();
  const todayY = now.getFullYear();
  const todayM = now.getMonth();
  const todayD = now.getDate();
  const viewYear = Number(y) || todayY;
  const viewMonth = Number.isFinite(Number(m)) ? Math.max(0, Math.min(11, Number(m))) : todayM;
  const viewToday = viewYear === todayY && viewMonth === todayM ? todayD : -1;
  const prev = viewMonth === 0 ? { y: viewYear - 1, m: 11 } : { y: viewYear, m: viewMonth - 1 };
  const next = viewMonth === 11 ? { y: viewYear + 1, m: 0 } : { y: viewYear, m: viewMonth + 1 };
  const firstOfMonth = new Date(viewYear, viewMonth, 1);
  const startOffset = firstOfMonth.getDay();
  const totalDays = new Date(viewYear, viewMonth + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array(startOffset).fill(null),
    ...Array.from({ length: totalDays }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const monthLabel = `${MONTH_NAMES[viewMonth]} ${viewYear}`;
  const monthEvents = calendarEvents.filter(
    (e) => e.year === viewYear && e.month === viewMonth,
  );
  return (
    <div className="space-y-6">
      <PageHeader
        title="Calendar / Milestones"
        subtitle="Plan, track, and achieve key milestones in the translation project."
        actions={
          <div className="inline-flex gap-2">
            <Button variant="outline" size="sm"><RefreshCw className="h-3.5 w-3.5" /></Button>
            <Button variant="outline" size="sm"><Filter className="h-3.5 w-3.5" /> Filter</Button>
            <Button asChild variant="outline" size="sm">
              <a href="/calendar">Today</a>
            </Button>
            <AddEventButton />

          </div>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard label="Upcoming Milestones"  value={calendarTotals.upcomingMilestones} icon={CalendarDays}  tone="blue" />
        <KpiCard label="This Month Events"    value={calendarTotals.thisMonthEvents}     icon={ListChecks}    tone="purple" />
        <KpiCard label="On Track"             value={`${calendarTotals.onTrack}%`}       icon={TrendingUp}    tone="green" />
        <KpiCard label="At Risk"              value={calendarTotals.atRisk}              icon={AlertTriangle} tone="red" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
        {/* Calendar */}
        <SectionCard
          className="xl:col-span-3"
          title={
            <span className="inline-flex items-center gap-2">
              <Button asChild variant="ghost" size="icon">
                <a href={`?y=${prev.y}&m=${prev.m}`} aria-label="Previous month">
                  <ChevronLeft className="h-4 w-4" />
                </a>
              </Button>
              {monthLabel}
              <Button asChild variant="ghost" size="icon">
                <a href={`?y=${next.y}&m=${next.m}`} aria-label="Next month">
                  <ChevronRight className="h-4 w-4" />
                </a>
              </Button>
            </span>
          }
          actions={
            <div className="inline-flex rounded-md border border-line overflow-hidden">
              <button className="px-3 h-8 text-[12px] bg-haiti-blue text-white">Month</button>
              <button className="px-3 h-8 text-[12px] text-ink hover:bg-slate-50">Week</button>
              <button className="px-3 h-8 text-[12px] text-ink hover:bg-slate-50">List</button>
            </div>
          }
          bodyClassName="p-0"
        >
          <div className="grid grid-cols-7 border-b border-line/70 text-[11.5px] uppercase tracking-wider text-muted font-medium">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div key={d} className="px-3 py-2 text-center">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {cells.map((day, idx) => {
              const events = day ? monthEvents.filter((e) => e.date === day) : [];
              const isToday = day === viewToday;
              return (
                <div
                  key={idx}
                  className={`min-h-[96px] border-b border-r border-line/60 p-1.5 ${
                    !day ? "bg-slate-50/50" : "bg-white"
                  }`}
                >
                  {day ? (
                    <>
                      <div className={`text-[12px] inline-flex items-center justify-center h-5 min-w-5 px-1.5 rounded-full ${
                        isToday ? "bg-haiti-blue text-white font-semibold" : "text-muted"
                      }`}>
                        {day}
                      </div>
                      <div className="mt-1 space-y-1">
                        {events.slice(0, 3).map((e) => (
                          <div
                            key={e.id}
                            className={`text-[10.5px] px-1.5 py-0.5 rounded truncate ${eventTone[e.kind]}`}
                          >
                            {e.title}
                          </div>
                        ))}
                      </div>
                    </>
                  ) : null}
                </div>
              );
            })}
          </div>
        </SectionCard>

        {/* Next milestone + timeline */}
        <div className="space-y-6">
          <SectionCard title="Next Milestone">
            <div className="text-[12.5px] uppercase tracking-wider text-muted font-medium">
              22 days away
            </div>
            <div className="text-base font-semibold text-ink mt-1">Complete Juz Amma Draft</div>
            <div className="text-[12px] text-muted">Jun 12, 2026</div>
            <Button size="sm" className="mt-3 w-full">View Milestone</Button>
          </SectionCard>

          <SectionCard title="Milestone Timeline">
            <ol className="space-y-3">
              {milestones.map((m) => (
                <li key={m.id} className="border-l-2 border-line pl-3 -ml-px relative">
                  <span className="absolute -left-[5px] top-1 h-2 w-2 rounded-full bg-haiti-blue" />
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[13px] font-semibold">{m.label}</div>
                      <div className="text-[11.5px] text-muted">{m.date}</div>
                      <div className="text-[11.5px] text-muted mt-0.5">
                        <Badge tone={m.progress >= 50 ? "green" : "amber"}>{m.progress}%</Badge>
                      </div>
                    </div>
                    {(() => {
                      const dbId = (m as { dbId?: string }).dbId;
                      return dbId ? (
                        <DeleteButton
                          table="milestones"
                          id={dbId}
                          iconOnly
                          confirmMessage={`Delete milestone "${m.label}"?`}
                        />
                      ) : null;
                    })()}
                  </div>
                </li>
              ))}
            </ol>
          </SectionCard>
        </div>
      </div>

      {/* Bottom strip: Upcoming, Milestone Progress, Legend, Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        <SectionCard title="Upcoming Events" subtitle="Next 7 days">
          <ul className="space-y-2.5 text-[13px]">
            {calendarEvents
              .filter((e) => {
                const evDate = new Date(e.year, e.month, e.date);
                const today = new Date(viewYear, viewMonth, viewToday);
                const in7 = new Date(viewYear, viewMonth, viewToday + 7);
                return evDate >= today && evDate <= in7;
              })
              .slice(0, 6)
              .map((e) => (
                <li key={e.id} className="flex items-start gap-2">
                  <span
                    className="mt-1 h-2 w-2 rounded-full shrink-0"
                    style={{
                      backgroundColor:
                        legend.find((l) =>
                          l.label.toLowerCase().startsWith(e.kind === "ai" ? "ai" : e.kind),
                        )?.color ?? "#94A3B8",
                    }}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-ink truncate">{e.title}</div>
                    <div className="text-[11.5px] text-muted">
                      {MONTH_NAMES[e.month].slice(0, 3)} {e.date}, {e.year}
                    </div>
                  </div>
                  {e.dbId && (
                    <DeleteButton
                      table="calendar_events"
                      id={e.dbId}
                      iconOnly
                      confirmMessage={`Delete event "${e.title}"?`}
                    />
                  )}
                </li>
              ))}
          </ul>
        </SectionCard>

        <SectionCard title="Milestone Progress">
          <div className="space-y-3">
            {milestones.map((m) => (
              <MiniBar
                key={m.id}
                label={m.label}
                value={m.progress}
                color={m.progress >= 75 ? "#15803D" : m.progress >= 40 ? "#00209F" : "#D97706"}
              />
            ))}
          </div>
        </SectionCard>

        <SectionCard title="Calendar Legend">
          <ul className="space-y-2 text-[13px]">
            {legend.map((l) => (
              <li key={l.label} className="flex items-center gap-2">
                <span
                  className="h-3 w-3 rounded-sm shrink-0"
                  style={{ backgroundColor: l.color }}
                />
                <span className="text-ink">{l.label}</span>
              </li>
            ))}
          </ul>
        </SectionCard>

        <SectionCard title="Quick Actions">
          <div className="space-y-2">
            <AddMilestoneButton />
            <AddEventButton
              defaultType="review_session"
              triggerLabel="Schedule Review Block"
              triggerVariant="outline"
              triggerIcon={<ListChecks className="h-3.5 w-3.5" />}
            />
            <AddEventButton
              defaultType="deadline"
              triggerLabel="Add Deadline"
              triggerVariant="outline"
              triggerIcon={<AlertTriangle className="h-3.5 w-3.5" />}
            />
            <Button variant="outline" size="sm" className="w-full justify-start">
              <Download className="h-3.5 w-3.5" /> Export Calendar (.ics)
            </Button>
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
