import { AlertTriangle, CheckCircle2, Clock, MessagesSquare } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { KpiCard } from "@/components/shared/kpi-card";
import { ReviewQueueClient } from "@/components/shared/review-queue-client";
import { getReviewQueue } from "@/lib/db";
import { getT } from "@/lib/i18n/server";

export default async function ReviewQueuePage() {
  const [rows, t] = await Promise.all([getReviewQueue(), getT()]);
  const awaiting = rows.filter((r) => r.status === "awaiting_review" || r.status === "in_review").length;
  const revision = rows.filter((r) => r.status === "needs_revision").length;
  const discussion = rows.filter((r) => r.status === "needs_discussion").length;
  const pendingLock = rows.filter((r) => r.status === "approved_pending_lock").length;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("rq.title")}
        subtitle={t("rq.subtitle")}
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard label={t("rq.tab.awaiting")} value={awaiting} icon={Clock} tone="amber" />
        <KpiCard label={t("rq.tab.revision")} value={revision} icon={AlertTriangle} tone="red" />
        <KpiCard label={t("rq.tab.discussion")} value={discussion} icon={MessagesSquare} tone="purple" />
        <KpiCard label={t("rq.tab.pendingLock")} value={pendingLock} icon={CheckCircle2} tone="green" />
      </div>

      <ReviewQueueClient rows={rows} />
    </div>
  );
}
