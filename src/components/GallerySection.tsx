import * as React from "react";
import { Shuffle } from "lucide-react";
import { GalleryViewer, type GalleryItem } from "@/components/GalleryViewer";

const GALLERY_FALLBACK_SRC = "/placeholder.svg";

const DEFAULT_GALLERY_IMAGES: GalleryItem[] = buildGalleryItemsFromManifest([
  "01.webp",
  "02.webp",
  "03.webp",
  "04.webp",
  "05.webp",
]);

/** Jak dlouho trvá animace „přetáčení kazety“ při shuffle (musí sedět s CSS). */
const SHUFFLE_ANIM_MS = 560;
const SHUFFLE_SWAP_MS = 260;

const VISIBLE_GALLERY_COUNT = 5;
/** Fotky, které se ukážou po načtení stránky (než někdo klikne na shuffle). */
const PINNED_GALLERY_FILES = ["01.webp", "42.webp", "43.webp", "03.webp", "23.webp"] as const;

type CodeParticle = {
  id: string;
  dx: string;
  dy: string;
  text: string;
  variant: "accent" | "muted";
};

function pickRandomUniqueIndices(total: number, count: number, avoid: number[] = []) {
  const result = new Set<number>();
  const max = Math.min(count, total);
  // Když je fotek dost, vyber jiné než ty, co jsou zrovna vidět.
  const blocked = new Set(total - avoid.length >= max ? avoid : []);
  while (result.size < max) {
    const i = Math.floor(Math.random() * total);
    if (!blocked.has(i)) result.add(i);
  }
  return Array.from(result);
}

/** Položka manifestu: "12.webp" nebo { "file": "12.webp", "caption": "krátký popisek" }. */
type ManifestEntry = string | { file: string; caption?: string };

function isManifestEntry(x: unknown): x is ManifestEntry {
  if (typeof x === "string") return true;
  if (!x || typeof x !== "object") return false;
  const o = x as Record<string, unknown>;
  return typeof o.file === "string" && (o.caption === undefined || typeof o.caption === "string");
}

function buildGalleryItemsFromManifest(entries: ManifestEntry[]): GalleryItem[] {
  return entries.map((entry, i) => {
    const file = typeof entry === "string" ? entry : entry.file;
    const caption = typeof entry === "string" ? undefined : entry.caption?.trim() || undefined;
    return {
      id: file.replace(/\.[^.]+$/, ""),
      src: `/gallery/${file}`,
      alt: caption ?? `Fotka z galerie ${i + 1}`,
      caption,
    };
  });
}

function photoIdFromHash(hash: string) {
  const m = /^#foto-(.+)$/.exec(hash);
  return m ? decodeURIComponent(m[1]) : null;
}

function prefersReducedMotion() {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

function indicesForFiles(items: GalleryItem[], files: readonly string[]) {
  return files
    .map((f) => items.findIndex((it) => it.src === `/gallery/${f}`))
    .filter((idx) => idx >= 0);
}

const handleGalleryImgError: React.ReactEventHandler<HTMLImageElement> = (e) => {
  const img = e.currentTarget;
  if (img.src.endsWith(GALLERY_FALLBACK_SRC)) return;

  // Some browsers may fire "error" for aborted/cancelled lazy-loads.
  // Retry once with a cache-busting query param before falling back.
  if (img.dataset.retry !== "1") {
    img.dataset.retry = "1";
    try {
      const url = new URL(img.src);
      url.searchParams.set("retry", String(Date.now()));
      img.src = url.toString();
      return;
    } catch {
      // If URL parsing fails, fall back below.
    }
  }

  img.src = GALLERY_FALLBACK_SRC;
};

function GalleryTile({ item, onOpen }: { item: GalleryItem; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group relative h-full w-full overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      <img
        src={item.src}
        alt={item.alt}
        onError={handleGalleryImgError}
        loading="lazy"
        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
    </button>
  );
}

type GallerySectionProps = {
  revealDelayMs: number;
};

export function GallerySection({ revealDelayMs }: GallerySectionProps) {
  const [galleryItems, setGalleryItems] = React.useState<GalleryItem[]>(DEFAULT_GALLERY_IMAGES);
  const [visibleGalleryIndices, setVisibleGalleryIndices] = React.useState<number[]>([0, 1, 2, 3, 4]);
  const [isGalleryOpen, setIsGalleryOpen] = React.useState(false);
  const [activeGalleryIndex, setActiveGalleryIndex] = React.useState<number>(0);
  const [shuffleParticles, setShuffleParticles] = React.useState<CodeParticle[]>([]);
  const [manifestReady, setManifestReady] = React.useState(false);
  const [isRewinding, setIsRewinding] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    async function loadGalleryManifest() {
      try {
        const res = await fetch("/gallery/manifest.json", { cache: "no-store" });
        if (!res.ok) return;
        const files = (await res.json()) as unknown;
        if (!Array.isArray(files) || !files.every(isManifestEntry)) return;

        const items = buildGalleryItemsFromManifest(files);
        if (!items.length) return;
        if (cancelled) return;
        setGalleryItems(items);
        const pinned = indicesForFiles(items, PINNED_GALLERY_FILES);
        setVisibleGalleryIndices(pinned.length === VISIBLE_GALLERY_COUNT ? pinned : pickRandomUniqueIndices(items.length, VISIBLE_GALLERY_COUNT));
        setActiveGalleryIndex((i) => Math.min(i, Math.max(0, items.length - 1)));
      } catch {
        // fallback to DEFAULT_GALLERY_IMAGES
      } finally {
        if (!cancelled) setManifestReady(true);
      }
    }

    void loadGalleryManifest();
    return () => {
      cancelled = true;
    };
  }, []);

  const shuffleVisible = React.useCallback(() => {
    setVisibleGalleryIndices((current) => pickRandomUniqueIndices(galleryItems.length, VISIBLE_GALLERY_COUNT, current));
  }, [galleryItems.length]);

  // Odkaz na konkrétní fotku: abnmarty.me/#foto-12 otevře rovnou prohlížeč.
  React.useEffect(() => {
    if (!manifestReady) return;
    const openFromHash = () => {
      const id = photoIdFromHash(window.location.hash);
      if (!id) return;
      const idx = galleryItems.findIndex((it) => it.id === id);
      if (idx === -1) return;
      setActiveGalleryIndex(idx);
      setIsGalleryOpen(true);
    };
    openFromHash();
    window.addEventListener("hashchange", openFromHash);
    return () => window.removeEventListener("hashchange", openFromHash);
  }, [manifestReady, galleryItems]);

  // Adresa v prohlížeči ukazuje otevřenou fotku, po zavření se hash smaže.
  const wasOpen = React.useRef(false);
  React.useEffect(() => {
    const id = galleryItems[activeGalleryIndex]?.id;
    if (isGalleryOpen && id) {
      const hash = `#foto-${id}`;
      if (window.location.hash !== hash) window.history.replaceState(window.history.state, "", hash);
    } else if (wasOpen.current && photoIdFromHash(window.location.hash)) {
      window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
    }
    wasOpen.current = isGalleryOpen;
  }, [isGalleryOpen, activeGalleryIndex, galleryItems]);

  const rewindTimers = React.useRef<number[]>([]);
  React.useEffect(() => () => rewindTimers.current.forEach((t) => window.clearTimeout(t)), []);

  const shuffleWithRewind = React.useCallback(() => {
    if (isRewinding) return;
    if (prefersReducedMotion()) {
      shuffleVisible();
      return;
    }
    setIsRewinding(true);
    rewindTimers.current = [
      window.setTimeout(shuffleVisible, SHUFFLE_SWAP_MS),
      window.setTimeout(() => setIsRewinding(false), SHUFFLE_ANIM_MS),
    ];
  }, [isRewinding, shuffleVisible]);

  const spawnShuffleParticles = React.useCallback(() => {
    const glyphs = ["{}", "[]", "<>", "</>", ";", "=>", "//", "++", "0x", "..."];
    const next: CodeParticle[] = Array.from({ length: 10 }, (_, i) => {
      const dx = `${Math.round((Math.random() * 2 - 1) * 42)}px`;
      const dy = `${-18 - Math.round(Math.random() * 46)}px`;
      return {
        id: `${Date.now()}-${i}-${Math.random().toString(16).slice(2)}`,
        dx,
        dy,
        text: glyphs[Math.floor(Math.random() * glyphs.length)],
        variant: Math.random() > 0.6 ? "muted" : "accent",
      };
    });

    setShuffleParticles(next);
    window.setTimeout(() => setShuffleParticles([]), 800);
  }, []);

  const openGallery = (index: number) => {
    setActiveGalleryIndex(index);
    setIsGalleryOpen(true);
  };

  const visibleItems = visibleGalleryIndices.map((i) => galleryItems[i]).filter(Boolean);

  const renderTile = (img: GalleryItem) => {
    const realIndex = galleryItems.findIndex((g) => g.src === img.src);
    return <GalleryTile key={img.src} item={img} onOpen={() => openGallery(realIndex === -1 ? 0 : realIndex)} />;
  };

  return (
    <section className="pb-12 -mx-6 page-reveal" style={{ ["--d" as any]: `${revealDelayMs}ms` }}>
      <div className="max-w-5xl mx-auto px-6">
        <div className="rounded-xl border border-border/50 bg-card/40 shadow-sm">
          <div className="px-5 pt-5 pb-3 flex items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 rounded-lg border border-border/60 bg-background/40 px-3 py-1.5 shadow-sm">
              <span className="text-[11px] font-mono tracking-tight text-muted-foreground/90">
                <span className="text-accent">{`//`}</span>
                <span className="ml-2">{`takhle nějak to vypadá`}</span>
              </span>
              <span className="ml-1 h-4 w-px bg-border/60" />
              <span className="text-[11px] font-mono tracking-tight text-accent/90">{`gallery`}</span>
            </div>

            <button
              type="button"
              onClick={() => {
                spawnShuffleParticles();
                shuffleWithRewind();
              }}
              className="relative inline-flex items-center gap-2 rounded-lg border border-border/60 bg-background/40 px-3 py-1.5 shadow-sm hover:bg-background/55 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label="Zamíchat galerii"
              title="Shuffle"
            >
              <span className="pointer-events-none absolute inset-0 overflow-visible">
                {shuffleParticles.map((p) => (
                  <span
                    key={p.id}
                    className={[
                      "code-particle absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-[10px] font-mono",
                      p.variant === "accent" ? "text-accent/90" : "text-muted-foreground/80",
                    ].join(" ")}
                    style={{ ["--dx" as any]: p.dx, ["--dy" as any]: p.dy }}
                  >
                    {p.text}
                  </span>
                ))}
              </span>
              <Shuffle className="h-3.5 w-3.5 text-accent/90" />
              <span className="text-[11px] font-mono tracking-tight text-muted-foreground/90">
                <span className="text-accent">{`//`}</span>
                <span className="ml-2">{`shuffle`}</span>
              </span>
            </button>
          </div>
          <div className="px-5 pb-5">
            <div
              className={[
                "relative rounded-lg border border-border/50 bg-background/20 overflow-hidden",
                isRewinding ? "gallery-rewind" : "",
              ].join(" ")}
            >
              {isRewinding && (
                <div className="tape-overlay" aria-hidden>
                  <span className="tape-label font-mono">{`◀◀ REW`}</span>
                  <span className="tape-tracking font-mono">{`TRACKING`}</span>
                </div>
              )}
              <div className="grid grid-cols-2 h-[360px] md:h-[440px] min-h-0">
                {/* Left column: 2 */}
                <div className="rewind-col grid grid-rows-2 border-r border-border/50 min-h-0 divide-y divide-border/50">
                  {visibleItems.slice(0, 2).map(renderTile)}
                </div>

                {/* Right column: 3 */}
                <div className="rewind-col grid grid-rows-3 min-h-0 divide-y divide-border/50">
                  {visibleItems.slice(2, 5).map(renderTile)}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <GalleryViewer
        items={galleryItems}
        index={activeGalleryIndex}
        open={isGalleryOpen}
        onOpenChange={setIsGalleryOpen}
        onIndexChange={setActiveGalleryIndex}
        onImgError={handleGalleryImgError}
      />
    </section>
  );
}
