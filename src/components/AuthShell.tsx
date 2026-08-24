import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import BubbleField from "./BubbleField";
import Logo from "./Logo";

const FACTS = [
  "Your brain is roughly 75% water — it notices every missed glass.",
  "Even mild dehydration can dip concentration by up to 10%.",
  "One 250 ml glass every two hours keeps you perfectly on pace.",
  "Water carries oxygen and nutrients to every cell in your body.",
  "Thirst is a late signal. Sip before you feel you need to.",
  "A glass before each meal aids digestion and steady energy.",
];

/**
 * Split-screen shell for the auth pages: a deep-sea brand panel with rising
 * bubbles and rotating hydration facts, plus a form panel.
 */
export default function AuthShell({ children }: { children: ReactNode }) {
  const [factIndex, setFactIndex] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setFactIndex((i) => (i + 1) % FACTS.length), 5200);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[1.08fr_1fr]">
      {/* -------- deep-sea brand panel -------- */}
      <aside className="relative hidden overflow-hidden lg:flex lg:flex-col lg:justify-between lg:p-12"
        style={{ background: "linear-gradient(160deg, #06333E 0%, #0B5263 52%, #0E7C8C 100%)" }}
      >
        <BubbleField count={20} dark />

        <div className="relative flex items-center gap-3">
          <Logo className="h-11 w-11" />
          <div className="leading-none">
            <span className="font-display block text-2xl font-black text-foam">Ripple</span>
            <span className="mt-1 block text-[10px] font-extrabold tracking-[0.24em] text-aqua/80 uppercase">
              water intake tracker
            </span>
          </div>
        </div>

        <div className="relative max-w-xl">
          <h1 className="font-display text-[56px] leading-[1.03] font-black text-foam">
            Every sip
            <br />
            keeps the <em className="text-aqua italic">tide</em>
            <br />
            rising.
          </h1>

          <div className="mt-9 border-l-2 border-aqua/70 pl-5" aria-live="polite">
            <p className="text-[10.5px] font-extrabold tracking-[0.24em] text-aqua/70 uppercase">Did you know</p>
            <p key={factIndex} className="fact-swap mt-2 max-w-md text-[17px] leading-relaxed font-medium text-seafoam">
              {FACTS[factIndex]}
            </p>
          </div>
        </div>

        <div className="relative">
          <svg viewBox="0 0 1440 110" className="absolute -bottom-12 left-0 w-full" preserveAspectRatio="none" aria-hidden>
            <path
              d="M0,60 C240,95 480,25 720,45 C960,65 1200,105 1440,65 L1440,110 L0,110 Z"
              fill="rgba(53,196,215,0.14)"
            />
            <path
              d="M0,80 C260,105 520,55 760,68 C1000,81 1240,108 1440,84 L1440,110 L0,110 Z"
              fill="rgba(233,246,247,0.09)"
            />
          </svg>
          <p className="text-xs font-bold text-seafoam/60">Track · Review · Stay afloat</p>
        </div>
      </aside>

      {/* -------- form panel -------- */}
      <main className="relative flex min-h-screen flex-col items-center justify-center px-5 py-10">
        <BubbleField count={9} />

        {/* compact brand for small screens */}
        <div className="relative mb-8 flex items-center gap-3 lg:hidden">
          <Logo className="h-10 w-10" />
          <div className="leading-none">
            <span className="font-display block text-[22px] font-black text-ink">Ripple</span>
            <span className="mt-1 block text-[9.5px] font-extrabold tracking-[0.22em] text-ocean/55 uppercase">
              water intake tracker
            </span>
          </div>
        </div>

        <div className="anim-fade-up relative w-full max-w-[440px]">{children}</div>
      </main>
    </div>
  );
}
