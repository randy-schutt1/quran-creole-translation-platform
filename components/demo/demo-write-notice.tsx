"use client";

import { useEffect, useState } from "react";
import { DEMO_WRITE_MESSAGE } from "@/lib/demo/mode";

/**
 * Explains a refused write.
 *
 * A blocked server action arrives on the client as a rejected promise; without
 * this the visitor gets silence, or a dev-overlay error. This app has no toast
 * system, so the notice is self-contained rather than pulling one in for a
 * single message.
 */
export function DemoWriteNotice({ isDemo }: { isDemo: boolean }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!isDemo) return;
    let timer: ReturnType<typeof setTimeout>;

    const onRejection = (event: PromiseRejectionEvent) => {
      const message = String(event.reason?.message ?? event.reason ?? "");
      if (!message.includes(DEMO_WRITE_MESSAGE)) return;
      event.preventDefault();
      setVisible(true);
      clearTimeout(timer);
      timer = setTimeout(() => setVisible(false), 5000);
    };

    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("unhandledrejection", onRejection);
      clearTimeout(timer);
    };
  }, [isDemo]);

  if (!visible) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-1/2 z-[100] w-[min(24rem,calc(100vw-2rem))] -translate-x-1/2 rounded-lg border border-amber-500/40 bg-amber-50 px-4 py-3 text-sm text-amber-900 shadow-lg"
    >
      <p className="font-medium">{DEMO_WRITE_MESSAGE}</p>
      <p className="mt-1 text-xs text-amber-800">
        This deployment is a portfolio walkthrough of the review workflow.
      </p>
    </div>
  );
}
