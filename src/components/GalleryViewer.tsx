import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Check, ChevronLeft, ChevronRight, Link2, X } from "lucide-react";

export type GalleryItem = {
  /** Název souboru bez přípony, např. "12". Používá se v odkazu #foto-12. */
  id: string;
  src: string;
  alt: string;
  /** Volitelný krátký popisek z manifest.json. */
  caption?: string;
};

type View = { s: number; x: number; y: number };

const IDENTITY: View = { s: 1, x: 0, y: 0 };
const MAX_SCALE = 4;
const DOUBLE_TAP_SCALE = 2.5;
const SWIPE_DISTANCE = 60;
const CLOSE_DISTANCE = 110;

type Gesture =
  | { mode: "none" }
  | { mode: "pending" | "swipe-x" | "swipe-y"; startX: number; startY: number; startT: number }
  | { mode: "pan"; startX: number; startY: number; base: View; moved?: boolean }
  | { mode: "pinch"; startDist: number; startMid: { x: number; y: number }; base: View };

function photoLink(id: string) {
  return `${window.location.origin}${window.location.pathname}#foto-${id}`;
}

type GalleryViewerProps = {
  items: GalleryItem[];
  index: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onIndexChange: (index: number) => void;
  onImgError: React.ReactEventHandler<HTMLImageElement>;
};

export function GalleryViewer({ items, index, open, onOpenChange, onIndexChange, onImgError }: GalleryViewerProps) {
  const total = items.length;
  const item = items[index];

  const [view, setViewState] = React.useState<View>(IDENTITY);
  const viewRef = React.useRef<View>(IDENTITY);
  const [drag, setDrag] = React.useState({ x: 0, y: 0 });
  const [dragging, setDragging] = React.useState(false);
  const [copied, setCopied] = React.useState(false);

  const stageRef = React.useRef<HTMLDivElement>(null);
  const thumbRefs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const pointers = React.useRef(new Map<number, { x: number; y: number }>());
  const gesture = React.useRef<Gesture>({ mode: "none" });
  const lastTap = React.useRef({ t: 0, x: 0, y: 0 });
  const lastPointerType = React.useRef<string>("mouse");

  const clampView = React.useCallback((v: View): View => {
    const el = stageRef.current;
    if (!el || v.s <= 1) return IDENTITY;
    const maxX = ((v.s - 1) * el.clientWidth) / 2;
    const maxY = ((v.s - 1) * el.clientHeight) / 2;
    return {
      s: v.s,
      x: Math.max(-maxX, Math.min(maxX, v.x)),
      y: Math.max(-maxY, Math.min(maxY, v.y)),
    };
  }, []);

  const setView = React.useCallback(
    (v: View) => {
      const next = clampView(v);
      viewRef.current = next;
      setViewState(next);
    },
    [clampView],
  );

  /** Bod na obrazovce převedený na souřadnice vůči středu plochy s fotkou. */
  const fromCenter = (clientX: number, clientY: number) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return { x: clientX - rect.left - rect.width / 2, y: clientY - rect.top - rect.height / 2 };
  };

  /** Přiblíží na scale tak, aby bod p zůstal pod prstem / kurzorem. */
  const zoomAt = React.useCallback(
    (p: { x: number; y: number }, scale: number, base: View = viewRef.current) => {
      const s = Math.max(1, Math.min(MAX_SCALE, scale));
      const cx = (p.x - base.x) / base.s;
      const cy = (p.y - base.y) / base.s;
      setView({ s, x: p.x - s * cx, y: p.y - s * cy });
    },
    [setView],
  );

  const toggleZoom = (p: { x: number; y: number }) => {
    if (viewRef.current.s > 1.01) setView(IDENTITY);
    else zoomAt(p, DOUBLE_TAP_SCALE);
  };

  const goPrev = React.useCallback(() => {
    if (total) onIndexChange((index - 1 + total) % total);
  }, [index, total, onIndexChange]);

  const goNext = React.useCallback(() => {
    if (total) onIndexChange((index + 1) % total);
  }, [index, total, onIndexChange]);

  // Nová fotka = zpátky bez zoomu.
  React.useEffect(() => {
    viewRef.current = IDENTITY;
    setViewState(IDENTITY);
    setDrag({ x: 0, y: 0 });
    setCopied(false);
  }, [index, open]);

  // Šipky (Esc zavírá dialog sám).
  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        goPrev();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        goNext();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, goPrev, goNext]);

  // Aktivní náhled do středu pruhu.
  React.useEffect(() => {
    if (!open) return;
    const id = window.requestAnimationFrame(() => {
      thumbRefs.current[index]?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    });
    return () => window.cancelAnimationFrame(id);
  }, [index, open]);

  // Předem načti sousední fotky, ať swipe neprobliká.
  React.useEffect(() => {
    if (!open || total < 2) return;
    [index - 1, index + 1].forEach((i) => {
      const it = items[(i + total) % total];
      if (it) new Image().src = it.src;
    });
  }, [index, open, items, total]);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    lastPointerType.current = e.pointerType;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Některé prohlížeče capture nedovolí; gesto funguje i bez něj.
    }
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.current.size === 2) {
      const [a, b] = Array.from(pointers.current.values());
      gesture.current = {
        mode: "pinch",
        startDist: Math.hypot(a.x - b.x, a.y - b.y) || 1,
        startMid: fromCenter((a.x + b.x) / 2, (a.y + b.y) / 2),
        base: viewRef.current,
      };
      setDrag({ x: 0, y: 0 });
      setDragging(true);
    } else if (pointers.current.size === 1) {
      gesture.current =
        viewRef.current.s > 1
          ? { mode: "pan", startX: e.clientX, startY: e.clientY, base: viewRef.current }
          : { mode: "pending", startX: e.clientX, startY: e.clientY, startT: performance.now() };
    }
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gesture.current;

    if (g.mode === "pinch") {
      if (pointers.current.size < 2) return;
      const [a, b] = Array.from(pointers.current.values());
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const mid = fromCenter((a.x + b.x) / 2, (a.y + b.y) / 2);
      const s = Math.max(1, Math.min(MAX_SCALE, (g.base.s * dist) / g.startDist));
      const cx = (g.startMid.x - g.base.x) / g.base.s;
      const cy = (g.startMid.y - g.base.y) / g.base.s;
      setView({ s, x: mid.x - s * cx, y: mid.y - s * cy });
      return;
    }

    if (g.mode === "pan") {
      const moved = g.moved || Math.hypot(e.clientX - g.startX, e.clientY - g.startY) > 10;
      if (!moved) return;
      g.moved = true;
      setDragging(true);
      setView({ s: g.base.s, x: g.base.x + e.clientX - g.startX, y: g.base.y + e.clientY - g.startY });
      return;
    }

    if (g.mode === "none") return;
    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;

    if (g.mode === "pending") {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      gesture.current = { ...g, mode: Math.abs(dx) >= Math.abs(dy) || dy < 0 ? "swipe-x" : "swipe-y" };
      setDragging(true);
      return;
    }
    if (g.mode === "swipe-x") setDrag({ x: dx, y: 0 });
    if (g.mode === "swipe-y") setDrag({ x: 0, y: Math.max(0, dy) });
  };

  const onPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.delete(e.pointerId);
    const g = gesture.current;
    const cancelled = e.type === "pointercancel";

    if (g.mode === "pinch") {
      if (viewRef.current.s < 1.05) setView(IDENTITY);
      const rest = Array.from(pointers.current.values())[0];
      gesture.current =
        rest && viewRef.current.s > 1
          ? { mode: "pan", startX: rest.x, startY: rest.y, base: viewRef.current, moved: true }
          : { mode: "none" };
      if (!rest) setDragging(false);
      return;
    }

    if (pointers.current.size > 0) return;
    setDragging(false);
    gesture.current = { mode: "none" };

    if (g.mode === "swipe-x" || g.mode === "swipe-y") {
      const dt = Math.max(1, performance.now() - g.startT);
      const dx = e.clientX - g.startX;
      const dy = e.clientY - g.startY;
      setDrag({ x: 0, y: 0 });
      if (cancelled) return;
      if (g.mode === "swipe-x") {
        const v = dx / dt;
        if (dx < -SWIPE_DISTANCE || (v < -0.5 && dx < -20)) goNext();
        else if (dx > SWIPE_DISTANCE || (v > 0.5 && dx > 20)) goPrev();
      } else if (dy > CLOSE_DISTANCE || (dy / dt > 0.6 && dy > 30)) {
        onOpenChange(false);
      }
      return;
    }

    // Dvojí ťuknutí prstem = zoom (myš řeší onDoubleClick).
    const isTap = g.mode === "pending" || (g.mode === "pan" && !g.moved);
    if (isTap && !cancelled && e.pointerType !== "mouse") {
      const now = performance.now();
      const t = lastTap.current;
      if (now - t.t < 300 && Math.hypot(e.clientX - t.x, e.clientY - t.y) < 30) {
        toggleZoom(fromCenter(e.clientX, e.clientY));
        lastTap.current = { t: 0, x: 0, y: 0 };
      } else {
        lastTap.current = { t: now, x: e.clientX, y: e.clientY };
      }
    }
  };

  const onDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (lastPointerType.current !== "mouse") return;
    toggleZoom(fromCenter(e.clientX, e.clientY));
  };

  const onWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    zoomAt(fromCenter(e.clientX, e.clientY), viewRef.current.s * Math.exp(-e.deltaY * 0.002));
  };

  const copyLink = async () => {
    if (!item) return;
    try {
      await navigator.clipboard.writeText(photoLink(item.id));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Schránka nejde (např. bez HTTPS): adresa je aspoň v řádku prohlížeče.
    }
  };

  const zoomed = view.s > 1.01;
  const closeProgress = Math.min(1, drag.y / 400);
  const pad = (n: number) => String(n).padStart(String(total).length, "0");

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay
          className="fixed inset-0 z-50 bg-background/95 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0"
          style={{ opacity: 1 - closeProgress * 0.8 }}
        />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed inset-0 z-50 flex flex-col font-mono outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0"
        >
          <DialogPrimitive.Title className="sr-only">
            {`Fotka ${index + 1} z ${total}`}
            {item?.caption ? `: ${item.caption}` : ""}
          </DialogPrimitive.Title>

          {/* Horní lišta: počítadlo ve stylu kamery + akce */}
          <div
            className="flex items-start justify-between gap-3 px-4 pt-3 sm:px-6 sm:pt-4"
            style={{ paddingTop: "max(env(safe-area-inset-top), 0.75rem)", opacity: 1 - closeProgress }}
          >
            <div className="min-w-0">
              <div className="inline-flex items-center gap-2 rounded-md border border-border/60 bg-background/60 px-2.5 py-1 text-[11px] tracking-widest text-foreground/90">
                <span className="h-2 w-2 rounded-full bg-red-500 cam-rec-dot" aria-hidden />
                <span className="text-red-400/90">REC</span>
                <span className="h-3 w-px bg-border/70" aria-hidden />
                <span>
                  IMG <span className="text-accent">{pad(index + 1)}</span>/{total}
                </span>
              </div>
              {item?.caption && (
                <p className="mt-2 max-w-[70vw] truncate text-[11px] tracking-tight text-muted-foreground sm:max-w-xl">
                  <span className="text-accent">{`//`}</span>
                  <span className="ml-2">{item.caption}</span>
                </p>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={copyLink}
                className="inline-flex items-center gap-1.5 rounded-md border border-border/60 bg-background/60 px-2.5 py-1.5 text-[11px] text-muted-foreground hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label="Zkopírovat odkaz na tuhle fotku"
                title="Zkopírovat odkaz na fotku"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-accent" /> : <Link2 className="h-3.5 w-3.5 text-accent/90" />}
                <span className="hidden sm:inline">{copied ? "zkopírováno" : "odkaz"}</span>
              </button>
              <DialogPrimitive.Close
                className="inline-flex items-center rounded-md border border-border/60 bg-background/60 p-1.5 text-muted-foreground hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label="Zavřít"
              >
                <X className="h-4 w-4" />
              </DialogPrimitive.Close>
            </div>
          </div>

          {/* Plocha s fotkou */}
          <div className="relative min-h-0 flex-1">
            <div
              ref={stageRef}
              className={["absolute inset-0 select-none overflow-hidden touch-none", zoomed ? "cursor-grab" : "cursor-zoom-in"].join(" ")}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerEnd}
              onPointerCancel={onPointerEnd}
              onDoubleClick={onDoubleClick}
              onWheel={onWheel}
            >
              <img
                key={item?.src}
                src={item?.src}
                alt={item?.caption ?? item?.alt ?? "Fotka z galerie"}
                onError={onImgError}
                draggable={false}
                className="viewer-photo absolute inset-0 m-auto max-h-full max-w-full object-contain px-2 py-2 sm:px-16"
                style={{
                  transform: `translate3d(${view.x + drag.x}px, ${view.y + drag.y}px, 0) scale(${view.s * (1 - closeProgress * 0.25)})`,
                  transition: dragging ? "none" : "transform 220ms cubic-bezier(.2,.8,.2,1)",
                  opacity: 1 - Math.min(0.5, Math.abs(drag.x) / 600),
                }}
              />

              {/* Rohy hledáčku */}
              <div className="pointer-events-none absolute inset-3 sm:inset-5" aria-hidden style={{ opacity: 1 - closeProgress }}>
                <span className="absolute left-0 top-0 h-5 w-5 border-l-2 border-t-2 border-accent/50" />
                <span className="absolute right-0 top-0 h-5 w-5 border-r-2 border-t-2 border-accent/50" />
                <span className="absolute bottom-0 left-0 h-5 w-5 border-b-2 border-l-2 border-accent/50" />
                <span className="absolute bottom-0 right-0 h-5 w-5 border-b-2 border-r-2 border-accent/50" />
              </div>

              {zoomed && (
                <div className="pointer-events-none absolute right-6 top-6 rounded border border-border/60 bg-background/70 px-2 py-0.5 text-[10px] tracking-widest text-accent sm:right-8 sm:top-8">
                  {`ZOOM ${view.s.toFixed(1)}x`}
                </div>
              )}
            </div>

            {total > 1 && (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Předchozí fotka"
                  className="absolute left-3 top-1/2 hidden -translate-y-1/2 rounded-md border border-border/60 bg-background/60 p-2 text-foreground backdrop-blur hover:bg-background/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring md:inline-flex"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Další fotka"
                  className="absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md border border-border/60 bg-background/60 p-2 text-foreground backdrop-blur hover:bg-background/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring md:inline-flex"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}
          </div>

          {/* Pruh náhledů */}
          <div
            className="viewer-thumbs flex gap-1.5 overflow-x-auto px-4 pt-3 sm:px-6"
            style={{ paddingBottom: "max(env(safe-area-inset-bottom), 0.75rem)", opacity: 1 - closeProgress }}
          >
            {items.map((it, i) => (
              <button
                key={it.src}
                ref={(el) => (thumbRefs.current[i] = el)}
                type="button"
                onClick={() => onIndexChange(i)}
                aria-label={`Fotka ${i + 1}`}
                aria-current={i === index ? "true" : undefined}
                className={[
                  "relative h-12 w-12 shrink-0 overflow-hidden rounded border transition focus:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-14 sm:w-14",
                  i === index ? "border-accent opacity-100" : "border-border/50 opacity-45 hover:opacity-90",
                ].join(" ")}
              >
                <img src={it.src} alt="" loading="lazy" draggable={false} onError={onImgError} className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
