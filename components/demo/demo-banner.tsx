import { IS_DEMO } from "@/lib/demo/mode";

/**
 * Persistent notice on the public demo.
 *
 * The claim has to be unambiguous on this app in particular: a visitor is
 * looking at a review workflow over a translation of the meanings of the
 * Qur'an, and cannot change a word of it.
 *
 * Renders nothing outside demo mode, so it is safe to mount unconditionally.
 */
export function DemoBanner() {
  if (!IS_DEMO) return null;
  return (
    <div
      role="status"
      className="sticky top-0 z-50 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 border-b border-amber-500/40 bg-amber-50 px-4 py-2 text-center text-xs text-amber-900"
    >
      <span className="font-semibold">Read-only demo</span>
      <span aria-hidden className="opacity-40">
        &middot;
      </span>
      <span>
        A walkthrough of the review workflow. Nothing here can be edited,
        approved, commented on or generated.
      </span>
    </div>
  );
}
