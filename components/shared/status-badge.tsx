import { Badge } from "@/components/ui/badge";

export type Status =
  | "not_started"
  | "ai_drafted"
  | "awaiting_review"
  | "in_review"
  | "needs_revision"
  | "needs_discussion"
  | "approved"
  | "approved_pending_lock"
  | "final_locked"
  | "published";

const map: Record<Status, { label: string; tone: "gray" | "blue" | "amber" | "red" | "purple" | "green" | "gold" }> = {
  not_started:           { label: "Not Started",          tone: "gray" },
  ai_drafted:            { label: "AI Drafted",           tone: "blue" },
  awaiting_review:       { label: "Awaiting Review",      tone: "amber" },
  in_review:             { label: "In Review",            tone: "blue" },
  needs_revision:        { label: "Needs Revision",       tone: "red" },
  needs_discussion:      { label: "Needs Discussion",     tone: "purple" },
  approved:              { label: "Approved",             tone: "green" },
  approved_pending_lock: { label: "Approved Pending Lock", tone: "green" },
  final_locked:          { label: "Final Locked",         tone: "gold" },
  published:             { label: "Published",            tone: "gold" },
};

export function StatusBadge({ status, className }: { status: Status; className?: string }) {
  const cfg = map[status];
  return <Badge tone={cfg.tone} className={className}>{cfg.label}</Badge>;
}
