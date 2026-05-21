"use client";

import { useState, useTransition } from "react";
import { Plus, X, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  createCalendarEvent,
  createMilestone,
  type CalendarEventTypeKey,
  type MilestoneStatusKey,
} from "@/lib/actions/calendar";

const EVENT_TYPES: { value: CalendarEventTypeKey; label: string }[] = [
  { value: "review_session", label: "Review Session" },
  { value: "discussion", label: "Discussion" },
  { value: "deadline", label: "Deadline" },
  { value: "team_meeting", label: "Team Meeting" },
  { value: "reminder", label: "Reminder" },
  { value: "milestone", label: "Milestone Event" },
];

const MILESTONE_STATUS: { value: MilestoneStatusKey; label: string }[] = [
  { value: "not_started", label: "Not Started" },
  { value: "on_track", label: "On Track" },
  { value: "at_risk", label: "At Risk" },
  { value: "delayed", label: "Delayed" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl shadow-xl w-full max-w-xl border border-line"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3 border-b border-line">
          <div className="text-[15px] font-semibold text-ink">{title}</div>
          <button onClick={onClose} className="text-muted hover:text-ink" aria-label="Close" type="button">
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function AddEventButton({
  defaultType,
  triggerLabel,
  triggerVariant = "primary",
  triggerSize = "sm",
  triggerIcon,
}: {
  defaultType?: CalendarEventTypeKey;
  triggerLabel?: string;
  triggerVariant?: "primary" | "outline";
  triggerSize?: "sm" | "default";
  triggerIcon?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [eventType, setEventType] = useState<CalendarEventTypeKey>(defaultType ?? "review_session");
  const [date, setDate] = useState<string>("");
  const [time, setTime] = useState<string>("09:00");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    if (!date) {
      setErrorMsg("Date is required.");
      return;
    }
    const startTime = new Date(`${date}T${time || "09:00"}:00`).toISOString();
    startTransition(async () => {
      const r = await createCalendarEvent({
        title,
        description: description || undefined,
        eventType,
        startTime,
      });
      if (!r.ok) {
        setErrorMsg(r.message);
        return;
      }
      setOpen(false);
      setTitle("");
      setDescription("");
      setDate("");
    });
  }

  const label = triggerLabel ?? "Add Event";
  return (
    <>
      <Button
        size={triggerSize}
        variant={triggerVariant === "outline" ? "outline" : undefined}
        onClick={() => setOpen(true)}
        type="button"
        className={triggerVariant === "outline" ? "w-full justify-start" : undefined}
      >
        {triggerIcon ?? <Plus className="h-3.5 w-3.5" />}
        {label}
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Add Calendar Event">
        <form onSubmit={onSubmit} className="px-5 py-4 space-y-3">
          <div>
            <label className="block text-[11.5px] uppercase tracking-wider text-muted font-medium mb-1.5">
              Title <span className="text-haiti-red">*</span>
            </label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-1">
              <label className="block text-[11.5px] uppercase tracking-wider text-muted font-medium mb-1.5">Type</label>
              <select
                className="w-full h-9 rounded-md border border-line bg-white px-2 text-[13px]"
                value={eventType}
                onChange={(e) => setEventType(e.target.value as CalendarEventTypeKey)}
              >
                {EVENT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
            <div className="col-span-1">
              <label className="block text-[11.5px] uppercase tracking-wider text-muted font-medium mb-1.5">Date <span className="text-haiti-red">*</span></label>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
            </div>
            <div className="col-span-1">
              <label className="block text-[11.5px] uppercase tracking-wider text-muted font-medium mb-1.5">Time</label>
              <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="block text-[11.5px] uppercase tracking-wider text-muted font-medium mb-1.5">Description</label>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
          </div>
          {errorMsg && (
            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[12.5px] text-haiti-red">
              {errorMsg}
            </div>
          )}
          <div className="flex items-center justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}>{pending ? "Creating…" : "Create Event"}</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}

export function AddMilestoneButton({
  triggerLabel,
  triggerVariant = "outline",
}: {
  triggerLabel?: string;
  triggerVariant?: "primary" | "outline";
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [targetDate, setTargetDate] = useState<string>("");
  const [status, setStatus] = useState<MilestoneStatusKey>("not_started");
  const [progress, setProgress] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    startTransition(async () => {
      const r = await createMilestone({
        title,
        description: description || undefined,
        targetDate: targetDate || undefined,
        status,
        completionPercentage: progress,
      });
      if (!r.ok) {
        setErrorMsg(r.message);
        return;
      }
      setOpen(false);
      setTitle("");
      setDescription("");
      setTargetDate("");
      setStatus("not_started");
      setProgress(0);
    });
  }

  const label = triggerLabel ?? "New Milestone";
  return (
    <>
      <Button
        size="sm"
        variant={triggerVariant === "outline" ? "outline" : undefined}
        onClick={() => setOpen(true)}
        type="button"
        className={triggerVariant === "outline" ? "w-full justify-start" : undefined}
      >
        <Plus className="h-3.5 w-3.5" /> {label}
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title="New Milestone">
        <form onSubmit={onSubmit} className="px-5 py-4 space-y-3">
          <div>
            <label className="block text-[11.5px] uppercase tracking-wider text-muted font-medium mb-1.5">
              Title <span className="text-haiti-red">*</span>
            </label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[11.5px] uppercase tracking-wider text-muted font-medium mb-1.5">Target Date</label>
              <Input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
            </div>
            <div>
              <label className="block text-[11.5px] uppercase tracking-wider text-muted font-medium mb-1.5">Status</label>
              <select
                className="w-full h-9 rounded-md border border-line bg-white px-2 text-[13px]"
                value={status}
                onChange={(e) => setStatus(e.target.value as MilestoneStatusKey)}
              >
                {MILESTONE_STATUS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[11.5px] uppercase tracking-wider text-muted font-medium mb-1.5">Progress %</label>
              <Input
                type="number"
                min={0}
                max={100}
                value={progress}
                onChange={(e) => setProgress(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
              />
            </div>
          </div>
          <div>
            <label className="block text-[11.5px] uppercase tracking-wider text-muted font-medium mb-1.5">Description</label>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
          </div>
          {errorMsg && (
            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[12.5px] text-haiti-red">
              {errorMsg}
            </div>
          )}
          <div className="flex items-center justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}>{pending ? "Creating…" : "Create Milestone"}</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}

export { AlertTriangle };
