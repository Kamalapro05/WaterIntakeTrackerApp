import { useCountUp } from "./ui";

const WAVE_FRONT =
  "M0 9 Q 27.5 0 55 9 T 110 9 T 165 9 T 220 9 T 275 9 T 330 9 T 385 9 T 440 9 L 440 320 L 0 320 Z";
const WAVE_BACK =
  "M0 13 Q 27.5 3 55 13 T 110 13 T 165 13 T 220 13 T 275 13 T 330 13 T 385 13 T 440 13 L 440 320 L 0 320 Z";

/**
 * Circular hydration gauge filled with two animated sine waves.
 * The water level transitions smoothly whenever the total changes.
 */
export default function WaveGauge({ totalMl, goalMl }: { totalMl: number; goalMl: number }) {
  const pct = goalMl > 0 ? (totalMl / goalMl) * 100 : 0;
  const clamped = Math.max(0, Math.min(100, pct));
  const reached = pct >= 100;

  // Circle: center 110, r 92 → water spans y 202 (empty) … 18 (full)
  const waterTop = 202 - clamped * 1.84;
  const shownPct = useCountUp(Math.round(pct));
  const shownTotal = useCountUp(totalMl);

  return (
    <div className="relative mx-auto w-full max-w-[300px]">
      <svg viewBox="0 0 220 220" className="w-full drop-shadow-[0_16px_28px_rgba(14,124,140,0.18)]">
        <defs>
          <clipPath id="ripple-gauge-clip">
            <circle cx="110" cy="110" r="92" />
          </clipPath>
        </defs>

        {/* basin */}
        <circle cx="110" cy="110" r="92" fill="#E9F6F7" />
        <circle cx="110" cy="110" r="92" fill="none" stroke="#C9EAEC" strokeWidth="2.5" />

        {/* water */}
        <g clipPath="url(#ripple-gauge-clip)">
          <g className="gauge-water" style={{ transform: `translateY(${waterTop}px)` }}>
            <g transform="translate(-55 0)">
              <path className="wave-back" d={WAVE_BACK} fill="#8EDAE6" opacity="0.75" />
            </g>
            <path className="wave-front" d={WAVE_FRONT} fill={reached ? "#35C4D7" : "#22AEBF"} opacity="0.92" />
          </g>
        </g>

        {/* goal-reached ring highlight */}
        {reached && <circle cx="110" cy="110" r="97" fill="none" stroke="#35C4D7" strokeWidth="3" opacity="0.8" />}

        {/* tick marks */}
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2;
          const x1 = 110 + Math.cos(a) * 99;
          const y1 = 110 + Math.sin(a) * 99;
          const x2 = 110 + Math.cos(a) * 104;
          const y2 = 110 + Math.sin(a) * 104;
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#B7DEE1" strokeWidth="2" strokeLinecap="round" />;
        })}
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {reached && (
          <span className="anim-pop mb-1.5 inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-1 text-[10.5px] font-extrabold tracking-[0.14em] text-aqua uppercase">
            <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2.4">
              <path d="M3 8.5l3.2 3.2L13 5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Goal reached
          </span>
        )}
        <span className="font-display text-[56px] leading-none font-black text-ink tabular-nums">
          {shownPct}
          <span className="text-[26px] font-bold text-ocean/70">%</span>
        </span>
        <span className="mt-1.5 text-[11px] font-extrabold tracking-[0.18em] text-ocean/60 uppercase">of daily goal</span>
        <span className="mt-2 rounded-full border border-line bg-mist/85 px-3.5 py-1 text-[13px] font-extrabold text-ocean tabular-nums shadow-sm">
          {shownTotal.toLocaleString("en-US")} / {goalMl.toLocaleString("en-US")} ml
        </span>
      </div>
    </div>
  );
}
