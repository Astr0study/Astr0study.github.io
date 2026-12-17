import { Link, useLocation } from "react-router-dom";
import { useEffect } from "react";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    document.title = "404 | abnmarty";
    if (import.meta.env.DEV) {
      console.warn("404: attempted to access non-existent route:", location.pathname);
    }
    return () => {
      document.title = "abnmarty";
    };
  }, [location.pathname]);

  return (
    <main className="flex min-h-[60vh] items-center justify-center py-12">
      <div className="w-full max-w-xl rounded-xl border border-border/50 bg-card/40 shadow-sm font-mono text-sm">
        <div className="flex items-center gap-2 border-b border-border/50 px-4 py-2 text-xs text-muted-foreground/80">
          <span className="h-2.5 w-2.5 rounded-full bg-muted-foreground/30" />
          <span className="h-2.5 w-2.5 rounded-full bg-muted-foreground/30" />
          <span className="h-2.5 w-2.5 rounded-full bg-accent/70" />
          <span className="ml-2">abnmarty@web: ~</span>
        </div>
        <div className="space-y-2 px-5 py-5">
          <p>
            <span className="text-accent">$</span> cd <span className="break-all">{location.pathname}</span>
          </p>
          <p className="text-destructive">bash: cd: {location.pathname}: No such file or directory</p>
          <p className="text-muted-foreground">
            <span className="text-accent">[</span>
            <span className="text-foreground">404</span>
            <span className="text-accent">]</span> Tahle stránka neexistuje.
          </p>
          <p className="pt-2">
            <span className="text-accent">$</span>{" "}
            <Link to="/" className="underline decoration-accent/60 underline-offset-4 hover:text-accent">
              cd ~
            </Link>
            <span className="animate-pulse ml-1 inline-block h-4 w-2 translate-y-0.5 bg-accent/80" aria-hidden="true" />
          </p>
        </div>
      </div>
    </main>
  );
};

export default NotFound;
