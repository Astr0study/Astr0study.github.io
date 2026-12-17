import * as React from "react";
import { SystemStatusLine } from "@/components/SystemStatusLine";
import { IntroSection } from "@/components/IntroSection";
import { GallerySection } from "@/components/GallerySection";
import { SkillsSection } from "@/components/SkillsSection";
import { VideoSection } from "@/components/VideoSection";
import { useTypewriter } from "@/hooks/useTypewriter";

const PROFILE_IMG_SRC = "/profile.JPEG";
const PROFILE_IMG_FALLBACK_SRC = "/placeholder.svg";

const INTRO_TEXT =
  "moje hobby jsou jako švýcarský nůž.\n" +
  "kdybych se mohl rozdělit na více osobností,\n" +
  "jedna by se věnovala autům a motorkám,\n" +
  "druhá by prozkoumávala technologie a 3D modeling,\n" +
  "a tu třetí bys nenašel, protože leží ve spacáku\n" +
  "někde v lese\n";

const handleProfileImgError: React.ReactEventHandler<HTMLImageElement> = (e) => {
  const img = e.currentTarget;
  if (img.src.endsWith(PROFILE_IMG_FALLBACK_SRC)) return;
  img.src = PROFILE_IMG_FALLBACK_SRC;
};

const Index = () => {
  const intro = useTypewriter(INTRO_TEXT);

  // Zbytek stránky začne naskakovat zhruba v polovině psaní úvodu (aby to nepůsobilo jako zaseknutí).
  const afterIntroDelayMs = Math.round(intro.durationMs * 0.5);

  return (
    <div className="min-h-screen bg-transparent font-mono text-muted-foreground">
      {/* Header / Logo */}
      <header className="flex items-center justify-center pt-24 pb-12 px-6">
        <div className="flex flex-col md:flex-row items-center gap-6 md:gap-8">
          <img
            src={PROFILE_IMG_SRC}
            alt="Profile"
            onError={handleProfileImgError}
            className="w-32 h-32 md:w-40 md:h-40 rounded-full object-cover shadow-lg border-2 border-accent/30"
          />
          <span className="text-foreground text-5xl md:text-7xl font-extrabold tracking-tight text-center md:text-left leading-none">
            <span className="text-accent inline-block align-baseline font-extrabold transform scale-x-110">@</span>
            abnmarty
          </span>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-3xl mx-auto px-6 pb-20">
        <IntroSection typedText={intro.typed} showCaret={intro.showCaret} />

        <GallerySection revealDelayMs={afterIntroDelayMs} />

        <SkillsSection revealDelayMs={afterIntroDelayMs + 90} fillDelayMs={afterIntroDelayMs + 120} />

        {/* Divider */}
        <div className="py-10 -mx-6 page-reveal" style={{ ["--d" as any]: `${afterIntroDelayMs + 140}ms` }}>
          <div className="max-w-5xl mx-auto px-6">
            <div className="h-px w-full max-w-md mx-auto bg-border/40" />
          </div>
        </div>

        <VideoSection revealDelayMs={afterIntroDelayMs + 260} />
      </main>

      <SystemStatusLine revealDelayMs={afterIntroDelayMs + 340} />

      {/* Footer */}
      <footer className="border-t border-border py-8 text-center page-reveal" style={{ ["--d" as any]: `${afterIntroDelayMs + 380}ms` }}>
        <p className="text-sm text-muted-foreground">
          © {new Date().getFullYear()} abnmarty. Všechna práva vyhrazena.
        </p>
      </footer>
    </div>
  );
};

export default Index;
