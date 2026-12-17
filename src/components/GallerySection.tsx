import * as React from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { ChevronLeft, ChevronRight, Shuffle } from "lucide-react";

const GALLERY_FALLBACK_SRC = "/placeholder.svg";

type GalleryItem = { src: string; alt: string };

const DEFAULT_GALLERY_IMAGES: GalleryItem[] = [
  { src: "/gallery/01.JPEG", alt: "Gallery photo 1" },
  { src: "/gallery/02.JPEG", alt: "Gallery photo 2" },
  { src: "/gallery/03.JPEG", alt: "Gallery photo 3" },
  { src: "/gallery/04.JPEG", alt: "Gallery photo 4" },
  { src: "/gallery/05.JPEG", alt: "Gallery photo 5" },
];

const VISIBLE_GALLERY_COUNT = 5;
/** Fotky, které se ukážou po načtení stránky (než někdo klikne na shuffle). */
const PINNED_GALLERY_FILES = ["foto (1).JPEG", "foto (7).jpg", "foto (9).jpg", "foto (1).PNG", "foto (24).JPEG"] as const;

type CodeParticle = {
  id: string;
  dx: string;
  dy: string;
  text: string;
  variant: "accent" | "muted";
};

function pickRandomUniqueIndices(total: number, count: number) {
  const result = new Set<number>();
  const max = Math.min(count, total);
  while (result.size < max) {
    result.add(Math.floor(Math.random() * total));
  }
  return Array.from(result);
}

function buildGalleryItemsFromManifest(files: string[]): GalleryItem[] {
  return files.map((name, i) => ({
    src: `/gallery/${name}`,
    alt: `Gallery photo ${i + 1}`,
  }));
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

  React.useEffect(() => {
    let cancelled = false;
    async function loadGalleryManifest() {
      try {
        const res = await fetch("/gallery/manifest.json", { cache: "no-store" });
        if (!res.ok) return;
        const files = (await res.json()) as unknown;
        if (!Array.isArray(files) || files.some((x) => typeof x !== "string")) return;

        const items = buildGalleryItemsFromManifest(files as string[]);
        if (!items.length) return;
        if (cancelled) return;
        setGalleryItems(items);
        const pinned = indicesForFiles(items, PINNED_GALLERY_FILES);
        setVisibleGalleryIndices(pinned.length === VISIBLE_GALLERY_COUNT ? pinned : pickRandomUniqueIndices(items.length, VISIBLE_GALLERY_COUNT));
        setActiveGalleryIndex((i) => Math.min(i, Math.max(0, items.length - 1)));
      } catch {
        // fallback to DEFAULT_GALLERY_IMAGES
      }
    }

    void loadGalleryManifest();
    return () => {
      cancelled = true;
    };
  }, []);

  const shuffleVisible = React.useCallback(() => {
    setVisibleGalleryIndices(pickRandomUniqueIndices(galleryItems.length, VISIBLE_GALLERY_COUNT));
  }, [galleryItems.length]);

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

  const activeGalleryItem = galleryItems[activeGalleryIndex];

  const goPrev = React.useCallback(() => {
    setActiveGalleryIndex((i) => (i - 1 + galleryItems.length) % galleryItems.length);
  }, [galleryItems.length]);

  const goNext = React.useCallback(() => {
    setActiveGalleryIndex((i) => (i + 1) % galleryItems.length);
  }, [galleryItems.length]);

  React.useEffect(() => {
    if (!isGalleryOpen) return;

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
  }, [isGalleryOpen, goPrev, goNext]);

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
                shuffleVisible();
              }}
              className="relative inline-flex items-center gap-2 rounded-lg border border-border/60 bg-background/40 px-3 py-1.5 shadow-sm hover:bg-background/55 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label="Shuffle gallery"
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
            <div className="rounded-lg border border-border/50 bg-background/20 overflow-hidden">
              <div className="grid grid-cols-2 h-[360px] md:h-[440px] min-h-0">
                {/* Left column: 2 */}
                <div className="grid grid-rows-2 border-r border-border/50 min-h-0 divide-y divide-border/50">
                  {visibleItems.slice(0, 2).map(renderTile)}
                </div>

                {/* Right column: 3 */}
                <div className="grid grid-rows-3 min-h-0 divide-y divide-border/50">
                  {visibleItems.slice(2, 5).map(renderTile)}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Dialog open={isGalleryOpen} onOpenChange={setIsGalleryOpen}>
        <DialogContent className="max-w-4xl p-0 overflow-hidden">
          <div className="bg-background">
            <div className="relative">
              <img
                src={activeGalleryItem?.src ?? GALLERY_FALLBACK_SRC}
                alt={activeGalleryItem?.alt ?? "Gallery photo"}
                onError={handleGalleryImgError}
                className="w-full max-h-[80vh] object-contain bg-background"
              />

              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous photo"
                className="absolute left-3 top-1/2 -translate-y-1/2 rounded-md border border-border/60 bg-background/60 backdrop-blur px-2 py-2 text-foreground hover:bg-background/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next photo"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md border border-border/60 bg-background/60 backdrop-blur px-2 py-2 text-foreground hover:bg-background/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
