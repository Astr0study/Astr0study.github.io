import * as React from "react";
import { prefersReducedMotion } from "./usePrefersReducedMotion";

/**
 * Postupně "napíše" text po jednom znaku.
 * Vrací rozepsaný text, zda ukázat kurzor a jak dlouho psaní trvá (ms).
 */
export function useTypewriter(text: string, stepMs = 7) {
  const [typed, setTyped] = React.useState("");
  const [showCaret, setShowCaret] = React.useState(true);
  const [durationMs, setDurationMs] = React.useState(0);

  React.useEffect(() => {
    if (prefersReducedMotion()) {
      setTyped(text);
      setShowCaret(false);
      setDurationMs(0);
      return;
    }

    let i = 0;
    setTyped("");
    setShowCaret(true);
    setDurationMs(text.length * stepMs);
    const id = window.setInterval(() => {
      i += 1;
      setTyped(text.slice(0, i));
      if (i >= text.length) {
        window.clearInterval(id);
        window.setTimeout(() => setShowCaret(false), 2200);
      }
    }, stepMs);
    return () => window.clearInterval(id);
  }, [text, stepMs]);

  return { typed, showCaret, durationMs };
}
