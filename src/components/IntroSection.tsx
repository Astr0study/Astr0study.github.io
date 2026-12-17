import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

type IntroSectionProps = {
  typedText: string;
  showCaret: boolean;
};

export function IntroSection({ typedText, showCaret }: IntroSectionProps) {
  return (
    <section className="py-12 text-center">
      <Tooltip delayDuration={80}>
        <TooltipTrigger asChild>
          <h1
            className="inline-block text-4xl md:text-5xl lg:text-6xl text-foreground leading-tight mb-6 font-extrabold tracking-tight cursor-help"
          >
            <span className="text-accent">{`//`}</span> jack of all{" "}
            <span className="text-accent">trades</span>
          </h1>
        </TooltipTrigger>
        <TooltipContent
          side="bottom"
          align="center"
          sideOffset={10}
          className="max-w-[min(520px,calc(100vw-2rem))] font-mono text-xs bg-background/70 backdrop-blur border-border/60 text-muted-foreground shadow-lg"
        >
          <div className="flex items-start gap-2">
            <span className="text-accent/90">{`//`}</span>
            <div className="leading-relaxed">
              <span>{`master of none, but oftentimes better than `}</span>
              <span
                className="code-typing text-accent/90"
                style={{ ["--w" as any]: "16ch" }}
              >
                {`a master of one.`}
              </span>
            </div>
          </div>
        </TooltipContent>
      </Tooltip>
      <p
        className="text-lg max-w-xl mx-auto leading-relaxed text-muted-foreground/90"
      >
        <span className={showCaret ? "code-type-block code-caret" : "code-type-block"}>{typedText}</span>
      </p>
    </section>
  );
}
