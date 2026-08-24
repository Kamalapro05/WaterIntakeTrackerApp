import { useMemo } from "react";
import type { CSSProperties } from "react";

interface BubbleSpec {
  left: number;
  size: number;
  duration: number;
  delay: number;
  opacity: number;
  sway: number;
}

/** Ambient field of slow-rising bubbles — the app's living background layer. */
export default function BubbleField({
  count = 14,
  dark = false,
  className = "",
}: {
  count?: number;
  dark?: boolean;
  className?: string;
}) {
  const bubbles = useMemo<BubbleSpec[]>(
    () =>
      Array.from({ length: count }, () => ({
        left: Math.random() * 100,
        size: 7 + Math.random() * 34,
        duration: 15 + Math.random() * 22,
        delay: -Math.random() * 34, // negative → field is already mid-flight on load
        opacity: 0.14 + Math.random() * 0.36,
        sway: (Math.random() - 0.5) * 90,
      })),
    [count]
  );

  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`} aria-hidden>
      {bubbles.map((b, i) => (
        <span
          key={i}
          className={`bubble ${dark ? "bubble-dark" : ""}`}
          style={
            {
              left: `${b.left}%`,
              width: b.size,
              height: b.size,
              animationDuration: `${b.duration}s`,
              animationDelay: `${b.delay}s`,
              "--o": b.opacity,
              "--sway": `${b.sway}px`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
