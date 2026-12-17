import * as React from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { prefersReducedMotion } from "@/hooks/usePrefersReducedMotion";

/**
 * label = procento, které se ukáže u skillu
 * fill  = jak daleko se vyplní lišta (v %)
 */
const SKILLS = [
  {
    key: "video",
    title: "Video",
    desc: "DaVinci Ressolve, Color grading, editing, sound design ...",
    label: 21,
    fill: 30,
  },
  {
    key: "modeling",
    title: "3D Modeling",
    desc: "Fusion 360, parametrické modelování, 3D tisk & prototypování, AI nástroje ...",
    label: 16,
    fill: 20,
  },
  {
    key: "coding",
    title: "Coding",
    desc: "Visual Studio, GitHub, Cursor, AI nástroje ...",
    label: 13,
    fill: 15,
  },
] as const;

type SkillsSectionProps = {
  /** Kdy se má sekce objevit (ms). */
  revealDelayMs: number;
  /** Kdy se mají lišty začít vyplňovat (ms). */
  fillDelayMs: number;
};

export function SkillsSection({ revealDelayMs, fillDelayMs }: SkillsSectionProps) {
  const [filled, setFilled] = React.useState(false);

  React.useEffect(() => {
    if (prefersReducedMotion()) {
      setFilled(true);
      return;
    }

    setFilled(false);
    const id = window.setTimeout(() => setFilled(true), Math.max(0, fillDelayMs));
    return () => window.clearTimeout(id);
  }, [fillDelayMs]);

  return (
    <section className="pb-6 -mx-6 page-reveal" style={{ ["--d" as any]: `${revealDelayMs}ms` }}>
      <div className="max-w-5xl mx-auto px-6">
        <Tooltip delayDuration={80}>
          <TooltipTrigger asChild>
            <div className="rounded-xl border border-border/50 bg-card/40 shadow-sm cursor-help">
              <div className="px-5 pt-5 pb-3 flex items-center justify-start">
                <div className="inline-flex items-center gap-2 rounded-lg border border-border/60 bg-background/40 px-3 py-1.5 shadow-sm">
                  <span className="text-[11px] font-mono tracking-tight text-muted-foreground/90">
                    <span className="text-accent">{`//`}</span>
                    <span className="ml-2">{`skills`}</span>
                  </span>
                </div>
              </div>

              <div className="px-5 pb-5 grid gap-5">
                {SKILLS.map((row) => {
                  const value = filled ? row.fill : 0;
                  return (
                    <div key={row.key} className="grid gap-2">
                      <div className="flex items-baseline justify-between gap-4">
                        <div>
                          <div className="text-foreground font-extrabold tracking-tight">
                            <span className="text-accent">{`//`}</span> {row.title}
                          </div>
                          <div className="text-sm text-muted-foreground/85">{row.desc}</div>
                        </div>
                        <div className="text-xs text-muted-foreground/80 tabular-nums">{String(row.label).padStart(2, "0")}%</div>
                      </div>

                      <div
                        className="h-2.5 w-full rounded-full border border-border/60 bg-background/30 overflow-hidden"
                        role="progressbar"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={value}
                        aria-label={row.title}
                      >
                        <div
                          className="h-full rounded-full bg-accent/80 transition-[width] duration-700 ease-out"
                          style={{ width: `${value}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </TooltipTrigger>
          <TooltipContent
            side="bottom"
            align="start"
            sideOffset={10}
            className="max-w-[min(420px,calc(100vw-2rem))] font-mono text-xs bg-background/70 backdrop-blur border-border/60 text-muted-foreground shadow-lg"
          >
            <div className="flex items-start gap-2">
              <span className="text-accent/90">{`//`}</span>
              <div className="leading-relaxed">{`work in progress...`}</div>
            </div>
          </TooltipContent>
        </Tooltip>
      </div>
    </section>
  );
}
