import Link from "next/link";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { DangerZone } from "@/components/shared/danger-zone";

export const dynamic = "force-dynamic";

export default function SystemMaintenancePage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button asChild variant="ghost" size="sm" className="text-muted">
          <Link href="/admin">
            <ArrowLeft className="h-4 w-4" /> Back to Admin
          </Link>
        </Button>
      </div>

      <PageHeader
        title="System Maintenance"
        subtitle="Restricted maintenance controls for cache refreshes and reviewer-data resets."
      />

      <SectionCard
        className="border-red-200 bg-red-50/40"
        title={<span className="inline-flex items-center gap-2 text-haiti-red"><ShieldAlert className="h-4 w-4" /> Protected Maintenance Area</span>}
        subtitle="This page is intentionally not linked from the primary navigation. Destructive actions require backup acknowledgment and exact typed confirmation."
      >
        <DangerZone />
      </SectionCard>
    </div>
  );
}
