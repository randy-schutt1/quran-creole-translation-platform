import { AlertTriangle, CheckCircle2, Clock, MessagesSquare } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { KpiCard } from "@/components/shared/kpi-card";
import { ReviewQueueClient } from "@/components/shared/review-queue-client";
import { getReviewQueue } from "@/lib/db";

export default async function ReviewQueuePage() {
  const rows = await getReviewQueue();
  const awaiting = rows.filter((r) => r.status === "awaiting_review" || r.status === "in_review").length;
  const revision = rows.filter((r) => r.status === "needs_revision").length;
  const discussion = rows.filter((r) => r.status === "needs_discussion").length;
  const pendingLock = rows.filter((r) => r.status === "approved_pending_lock").length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Review Queue"
        subtitle="Sections that need your review, revision, or discussion."
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard label="Awaiting Review" value={awaiting} icon={Clock} tone="amber" />
        <KpiCard label="Needs Revision" value={revision} icon={AlertTriangle} tone="red" />
        <KpiCard label="Needs Discussion" value={discussion} icon={MessagesSquare} tone="purple" />
        <KpiCard label="Approved Pending Lock" value={pendingLock} icon={CheckCircle2} tone="green" />
      </div>

      <ReviewQueueClient rows={rows} />
    </div>
  );
}
