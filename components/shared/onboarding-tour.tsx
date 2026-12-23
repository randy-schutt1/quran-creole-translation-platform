"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  X,
} from "lucide-react";

/**
 * Interactive, enterprise-grade onboarding tour written in Haitian Creole.
 *
 * It walks the imam through every part of the platform with a spotlight
 * "coachmark" that dims the screen and highlights one element at a time.
 * - Auto-starts the first time (tracked in localStorage).
 * - Can be replayed anytime via the "Gid" button in the top header,
 *   which dispatches a `start-onboarding` window event.
 */

const STORAGE_KEY = "onboarding-imam-v1-done";

type Step = {
  /** CSS selector for the element to spotlight. Omit for a centered card. */
  target?: string;
  title: string;
  body: string;
  /** Override the "next" button label on the final/first steps. */
  primaryLabel?: string;
  icon?: "welcome" | "ai" | null;
};

const STEPS: Step[] = [
  {
    title: "Byenveni nan Platfòm nan",
    body:
      "Asalamou alaykoum. Platfòm sa a se kote tout travay tradiksyon Kor'an an ann Kreyòl Ayisyen rasanble — pou revize l, kenbe chak vèsyon, epi pibliye l alafen. Ann fè yon ti vizit rapid ansanm pou montre w chak pati.",
    primaryLabel: "Kòmanse vizit la",
    icon: "welcome",
  },
  {
    target: '[data-tour="sidebar"]',
    title: "Meni Navigasyon an",
    body:
      "Sou bò gòch la, ou jwenn tout seksyon platfòm nan. Klike sou nenpòt non nenpòt kilè pou ale kote ou vle a. Ann gade chak grenn yo.",
  },
  {
    target: '[data-tour="nav-/dashboard"]',
    title: "Tablo Bò a (Dashboard)",
    body:
      "Men paj akèy la. Li ba ou yon rezime travay la: konbe ayat ki fèt, sa k ap tann revizyon, ak pwogrè jeneral la nan yon sèl gade.",
  },
  {
    target: '[data-tour="nav-/import"]',
    title: "Imam Import — kote ou antre travay ou",
    body:
      "Sa a se zouti ki pi enpòtan pou ou. Ou chwazi nimewo Soura a ak Ayat la, ou kole tradiksyon Kreyòl ou a, epi ou anrejistre. Anyen pa janm efase — chak anrejistreman kreye yon nouvo vèsyon.",
  },
  {
    target: '[data-tour="nav-/surahs"]',
    title: "Bibliyotèk Soura yo",
    body:
      "Isit la ou ka louvri nenpòt nan 114 Soura yo, li tèks Arab la kòt a kòt ak tradiksyon Kreyòl la, epi revize chak ayat.",
  },
  {
    target: '[data-tour="nav-/review-queue"]',
    title: "Liy Revizyon an (Review Queue)",
    body:
      "Tout ayat k ap tann pou yon dezyèm je gade rasanble la. Ou ka Apwouve yo, mande Koreksyon, oswa Rejte yo.",
  },
  {
    target: '[data-tour="nav-/ai-drafts"]',
    title: "Bouyon AI yo",
    body:
      "Lè ou poko kòmanse yon ayat, AI a ka prepare yon premye bouyon pou fè w ekonomize tan. Sonje byen: AI a pa janm apwouve anyen — se toujou ou ki gen dènye mo a.",
    icon: "ai",
  },
  {
    target: '[data-tour="nav-/approved"]',
    title: "Seksyon Apwouve yo",
    body:
      "Tout sa ki fin revize epi apwouve parèt isit la, pare pou pibliye.",
  },
  {
    target: '[data-tour="nav-/version-history"]',
    title: "Istwa Vèsyon yo",
    body:
      "Ou ka wè chak vèsyon yon ayat te genyen, kiyès ki te fè l, ak kisa ki te chanje. Anyen pa janm pèdi — istwa a sakre.",
  },
  {
    target: '[data-tour="nav-/exports"]',
    title: "Ekspòtasyon",
    body:
      "Lè travay la pare, ou ka telechaje l isit la nan yon sèl dokiman konplè.",
  },
  {
    target: '[data-tour="search"]',
    title: "Rechèch Rapid",
    body:
      "Tape non yon Soura, yon nimewo ayat, oswa yon mo isit la pou jwenn li touswit, kèlkeswa kote ou ye nan platfòm nan.",
  },
  {
    target: '[data-tour="profile"]',
    title: "Kont ou",
    body:
      "Non ou ak wòl ou parèt la. Pou dekonekte, klike sou ti ikòn sòti a sou bò dwat la.",
  },
  {
    target: '[data-tour="help"]',
    title: "Bezwen wè vizit la ankò?",
    body:
      "Nenpòt kilè, klike bouton « Gid » sa a pou rekòmanse vizit sa a depi nan kòmansman. Li la pou ou tout tan.",
  },
  {
    title: "Ou Pare!",
    body:
      "Se tout! Yon bon premye pa: ale nan « Imam Import » pou antre premye tradiksyon ou. Ke Allah aksepte travay la. Āmīn.",
    primaryLabel: "Kòmanse travay",
    icon: "welcome",
  },
];

type Rect = { top: number; left: number; width: number; height: number };

const PAD = 6;
const CARD_W = 364;
const MARGIN = 16;

export function OnboardingTour() {
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const [resizeTick, setResizeTick] = useState(0);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [cardPos, setCardPos] = useState<{ top: number; left: number }>({
    top: 0,
    left: 0,
  });

  const step = STEPS[index];
  const isFirst = index === 0;
  const isLast = index === STEPS.length - 1;

  const finish = useCallback(() => {
    setOpen(false);
    try {
      window.localStorage.setItem(STORAGE_KEY, "1");
    } catch {
      /* ignore private-mode failures */
    }
  }, []);

  const start = useCallback(() => {
    setIndex(0);
    setOpen(true);
  }, []);

  // Mount + first-run autostart + replay listener.
  useEffect(() => {
    setMounted(true);
    let done = false;
    try {
      done = window.localStorage.getItem(STORAGE_KEY) === "1";
    } catch {
      /* ignore */
    }
    if (!done) {
      // Small delay so the layout (sidebar/header) is painted before we measure.
      const t = window.setTimeout(start, 600);
      return () => window.clearTimeout(t);
    }
  }, [start]);

  useEffect(() => {
    const handler = () => start();
    window.addEventListener("start-onboarding", handler);
    return () => window.removeEventListener("start-onboarding", handler);
  }, [start]);

  // Measure the current target element and keep it in sync with scroll/resize.
  const measure = useCallback(() => {
    if (!step?.target) {
      setRect(null);
      return;
    }
    const el = document.querySelector(step.target) as HTMLElement | null;
    if (!el) {
      setRect(null);
      return;
    }
    el.scrollIntoView({ block: "nearest", inline: "nearest" });
    const r = el.getBoundingClientRect();
    setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
  }, [step]);

  useEffect(() => {
    if (!open) return;
    // Defer one frame so scrollIntoView settles before we read the rect.
    const raf = requestAnimationFrame(measure);
    const onResize = () => {
      measure();
      // Force the card to re-center even when there's no target rect.
      setResizeTick((t) => t + 1);
    };
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", measure, true);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", measure, true);
    };
  }, [open, measure]);

  // Position the tooltip card relative to the spotlight (or center it).
  useLayoutEffect(() => {
    if (!open) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const cardH = cardRef.current?.offsetHeight ?? 220;

    if (!rect) {
      setCardPos({
        top: Math.max(MARGIN, (vh - cardH) / 2),
        left: Math.max(MARGIN, (vw - CARD_W) / 2),
      });
      return;
    }

    const spaceRight = vw - (rect.left + rect.width);
    const spaceBelow = vh - (rect.top + rect.height);
    let top: number;
    let left: number;

    if (spaceRight >= CARD_W + MARGIN) {
      // Place to the right (typical for the left sidebar).
      left = rect.left + rect.width + MARGIN;
      top = rect.top;
    } else if (spaceBelow >= cardH + MARGIN) {
      // Place below (typical for top-header items).
      top = rect.top + rect.height + MARGIN;
      left = rect.left;
    } else if (rect.left >= CARD_W + MARGIN) {
      // Place to the left.
      left = rect.left - CARD_W - MARGIN;
      top = rect.top;
    } else {
      // Place above.
      top = rect.top - cardH - MARGIN;
      left = rect.left;
    }

    // Clamp inside the viewport.
    left = Math.min(Math.max(MARGIN, left), vw - CARD_W - MARGIN);
    top = Math.min(Math.max(MARGIN, top), vh - cardH - MARGIN);
    setCardPos({ top, left });
  }, [rect, open, index, resizeTick]);

  if (!mounted || !open) return null;

  const next = () => (isLast ? finish() : setIndex((i) => i + 1));
  const back = () => setIndex((i) => Math.max(0, i - 1));

  return createPortal(
    <div className="fixed inset-0 z-[200]" aria-live="polite" role="dialog" aria-modal="true">
      {/* Click-blocking backdrop. Dimming itself comes from the spotlight box-shadow. */}
      <div
        className="absolute inset-0 bg-slate-950/55"
        style={rect ? { background: "transparent" } : undefined}
      />

      {/* Spotlight ring over the target element. */}
      {rect ? (
        <div
          className="absolute rounded-lg transition-all duration-300 ease-out pointer-events-none"
          style={{
            top: rect.top - PAD,
            left: rect.left - PAD,
            width: rect.width + PAD * 2,
            height: rect.height + PAD * 2,
            boxShadow:
              "0 0 0 3px rgba(212,175,55,0.95), 0 0 0 9999px rgba(2,6,23,0.62)",
          }}
        />
      ) : null}

      {/* Tooltip card. */}
      <div
        ref={cardRef}
        className="absolute rounded-xl border border-line bg-white shadow-pop overflow-hidden"
        style={{ top: cardPos.top, left: cardPos.left, width: CARD_W }}
      >
        {/* Haitian flag accent strip */}
        <div className="h-1 w-full flex">
          <div className="flex-1 bg-haiti-blue" />
          <div className="flex-1 bg-haiti-red" />
        </div>

        <div className="p-5">
          <div className="flex items-start gap-3">
            {step.icon ? (
              <div
                className="h-9 w-9 shrink-0 rounded-full grid place-items-center ring-1 ring-gold/40"
                style={{
                  background:
                    "radial-gradient(circle at 30% 30%, #F4D78A 0%, #D4AF37 60%, #9C7A1F 100%)",
                }}
              >
                {step.icon === "ai" ? (
                  <Sparkles className="h-[18px] w-[18px] text-haiti-navy" />
                ) : (
                  <BookOpen className="h-[18px] w-[18px] text-haiti-navy" />
                )}
              </div>
            ) : null}
            <div className="min-w-0">
              <h2 className="text-[15.5px] font-semibold text-ink leading-snug">
                {step.title}
              </h2>
            </div>
            <button
              type="button"
              onClick={finish}
              aria-label="Fèmen vizit la"
              className="ml-auto -mr-1 -mt-1 h-7 w-7 grid place-items-center rounded-md text-slate-400 hover:text-haiti-red hover:bg-slate-50"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <p className="mt-2.5 text-[13.5px] leading-relaxed text-muted">
            {step.body}
          </p>

          {/* Progress dots */}
          <div className="mt-4 flex items-center gap-1.5">
            {STEPS.map((_, i) => (
              <span
                key={i}
                className={
                  "h-1.5 rounded-full transition-all " +
                  (i === index
                    ? "w-5 bg-haiti-blue"
                    : i < index
                    ? "w-1.5 bg-haiti-blue/40"
                    : "w-1.5 bg-slate-200")
                }
              />
            ))}
          </div>

          {/* Controls */}
          <div className="mt-4 flex items-center justify-between gap-3">
            <span className="text-[11.5px] text-slate-400 tabular-nums">
              Etap {index + 1} / {STEPS.length}
            </span>
            <div className="flex items-center gap-2">
              {!isFirst ? (
                <button
                  type="button"
                  onClick={back}
                  className="inline-flex items-center gap-1 h-9 px-3 rounded-md border border-line bg-white text-[13px] font-medium text-ink hover:bg-slate-50"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Retounen
                </button>
              ) : (
                <button
                  type="button"
                  onClick={finish}
                  className="h-9 px-3 rounded-md text-[13px] font-medium text-slate-500 hover:text-ink"
                >
                  Sote vizit la
                </button>
              )}
              <button
                type="button"
                onClick={next}
                className="inline-flex items-center gap-1 h-9 px-4 rounded-md bg-haiti-blue text-white text-[13px] font-semibold hover:bg-haiti-navy transition-colors"
              >
                {step.primaryLabel ?? (isLast ? "Fini" : "Kontinye")}
                {!isLast && !step.primaryLabel ? (
                  <ChevronRight className="h-4 w-4" />
                ) : null}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
