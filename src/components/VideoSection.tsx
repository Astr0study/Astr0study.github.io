const YOUTUBE_VIDEO_ID = "qCNhaz6IVp8";

type VideoSectionProps = {
  revealDelayMs: number;
};

export function VideoSection({ revealDelayMs }: VideoSectionProps) {
  const youtubeEmbedSrc = `https://www.youtube.com/embed/${YOUTUBE_VIDEO_ID}?rel=0`;

  return (
    <section className="py-12 -mx-6 page-reveal" style={{ ["--d" as any]: `${revealDelayMs}ms` }}>
      <div className="max-w-5xl mx-auto px-6">
        <h2
          className="text-2xl md:text-3xl text-foreground text-center mb-8 font-extrabold tracking-tight"
        >
          <span className="text-accent">{`//`}</span> poslední vydané video
        </h2>
        <div
          className="relative w-full rounded-xl overflow-hidden shadow-lg bg-card"
          style={{ paddingBottom: "56.25%" }}
        >
          <iframe
            className="absolute inset-0 w-full h-full"
            src={youtubeEmbedSrc}
            title="YouTube video"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      </div>
    </section>
  );
}
