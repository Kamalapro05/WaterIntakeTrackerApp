import { useEffect, useRef, useState } from "react";
import type { ReactNode, SVGProps } from "react";
import type { Role } from "../types";

/* -------------------------------- formatters ------------------------------- */

export function formatMl(n: number): string {
  return `${n.toLocaleString("en-US")} ml`;
}

export function formatDayLabel(dateKeyStr: string): string {
  const [y, m, d] = dateKeyStr.split("-").map(Number);
  const date = new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const that = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diff = Math.round((today.getTime() - that.getTime()) / 86_400_000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  return date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}

const AVATAR_TONES = [
  "bg-tide text-mist",
  "bg-ocean text-foam",
  "bg-aqua text-ink",
  "bg-sun/80 text-ink",
  "bg-coral/85 text-mist",
];

export function avatarTone(name: string): string {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return AVATAR_TONES[h % AVATAR_TONES.length];
}

export function greeting(): string {
  const h = new Date().getHours();
  if (h < 5) return "Up late";
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

/* ------------------------------- scroll reveal ------------------------------ */

export function Reveal({
  children,
  className = "",
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          el.classList.add("is-in");
          io.disconnect();
        }
      },
      { threshold: 0.1, rootMargin: "0px 0px -30px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className={`reveal ${className}`} style={delay ? { transitionDelay: `${delay}ms` } : undefined}>
      {children}
    </div>
  );
}

/* --------------------------------- count-up -------------------------------- */

export function useCountUp(target: number, duration = 700): number {
  const [value, setValue] = useState(0);
  const prevRef = useRef(0);

  useEffect(() => {
    const from = prevRef.current;
    const to = target;
    if (from === to) {
      setValue(to);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(from + (to - from) * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
      else prevRef.current = to;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  return value;
}

/* ------------------------------ loading pieces ------------------------------ */

export function Spinner({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} animate-spin`} fill="none">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`skeleton ${className}`} aria-hidden />;
}

/* -------------------------------- empty state ------------------------------- */

export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon: ReactNode;
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div className="anim-fade-up flex flex-col items-center px-6 py-14 text-center">
      <div className="anim-bob flex h-16 w-16 items-center justify-center rounded-full border border-line bg-seafoam/50 text-tide">
        {icon}
      </div>
      <h3 className="font-display mt-5 text-xl font-bold text-ink">{title}</h3>
      <p className="mt-2 max-w-sm text-sm leading-relaxed font-medium text-ocean/75">{body}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="anim-fade-up flex items-start gap-3 rounded-xl border border-coral/30 bg-coral/8 px-4 py-3" role="alert">
      <IconAlert className="mt-0.5 h-4.5 w-4.5 shrink-0 text-coral" />
      <p className="text-sm font-bold text-coraldeep">{message}</p>
    </div>
  );
}

export function RoleBadge({ role }: { role: Role }) {
  return role === "admin" ? (
    <span className="badge-admin">
      <IconShield className="h-3 w-3" /> Admin
    </span>
  ) : (
    <span className="badge-user">
      <IconDroplet className="h-3 w-3" /> Member
    </span>
  );
}

/* ----------------------------------- icons ---------------------------------- */
/* Hand-drawn inline icon set — 24px grid, stroke-based. */

type IconProps = SVGProps<SVGSVGElement>;
const base = (props: IconProps): IconProps => ({
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  ...props,
});

export const IconDroplet = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M12 3C12 3 5.5 10.4 5.5 15a6.5 6.5 0 0 0 13 0C18.5 10.4 12 3 12 3Z" />
    <path d="M9 15.2a3 3 0 0 0 2.4 3" />
  </svg>
);

export const IconGlass = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M7 3.5h10l-1.3 15.3a2 2 0 0 1-2 1.7H10.3a2 2 0 0 1-2-1.7L7 3.5Z" />
    <path d="M8.1 9.5c1.3.8 2.6.8 3.9 0s2.6-.8 3.9 0" />
  </svg>
);

export const IconCup = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M4.5 5h11v10a4 4 0 0 1-4 4h-3a4 4 0 0 1-4-4V5Z" />
    <path d="M15.5 7.5h2.2a2.3 2.3 0 0 1 0 4.6h-2.4" />
    <path d="M4.5 9.5h11" />
  </svg>
);

export const IconCan = (p: IconProps) => (
  <svg {...base(p)}>
    <rect x="6.5" y="5" width="11" height="16" rx="2.5" />
    <path d="M6.5 8.5h11" />
    <path d="M10 2.5h4" />
    <path d="M9.5 12.5c1 .7 2 .7 3 0s2-.7 3 0" />
  </svg>
);

export const IconBottle = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M10 2.5h4V6l1.6 2.6c.6 1 .9 1.9.9 3.1V19a2.5 2.5 0 0 1-2.5 2.5h-4A2.5 2.5 0 0 1 7.5 19v-7.3c0-1.2.3-2.1.9-3.1L10 6V2.5Z" />
    <path d="M7.7 13.5c1.4.8 2.9.8 4.3 0s2.9-.8 4.3 0" />
  </svg>
);

export const IconTrash = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M4.5 6.5h15" />
    <path d="M9 6.5V4.8A1.3 1.3 0 0 1 10.3 3.5h3.4A1.3 1.3 0 0 1 15 4.8v1.7" />
    <path d="M6.3 6.5l.8 12.1a2.4 2.4 0 0 0 2.4 2.2h5a2.4 2.4 0 0 0 2.4-2.2l.8-12.1" />
    <path d="M10 10.5v6M14 10.5v6" />
  </svg>
);

export const IconEye = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12Z" />
    <circle cx="12" cy="12" r="2.8" />
  </svg>
);

export const IconLogout = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M13.5 4H18A1.5 1.5 0 0 1 19.5 5.5v13A1.5 1.5 0 0 1 18 20h-4.5" />
    <path d="M9 8l-4 4 4 4M5 12h11" />
  </svg>
);

export const IconUsers = (p: IconProps) => (
  <svg {...base(p)}>
    <circle cx="9" cy="8.3" r="3.4" />
    <path d="M2.7 19.8c.6-3.5 3.1-5.4 6.3-5.4s5.7 1.9 6.3 5.4" />
    <path d="M15.6 5.3a3.4 3.4 0 0 1 0 6" />
    <path d="M17.6 14.7c2 .7 3.3 2.3 3.7 5.1" />
  </svg>
);

export const IconTarget = (p: IconProps) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="8.5" />
    <circle cx="12" cy="12" r="4.6" />
    <circle cx="12" cy="12" r="1" fill="currentColor" />
  </svg>
);

export const IconClock = (p: IconProps) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" />
  </svg>
);

export const IconCalendar = (p: IconProps) => (
  <svg {...base(p)}>
    <rect x="3.5" y="5" width="17" height="15.5" rx="2.2" />
    <path d="M3.5 9.8h17M8 3v4M16 3v4" />
  </svg>
);

export const IconAlert = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M12 3.6 21.2 19.6H2.8L12 3.6Z" />
    <path d="M12 9.8v4.2" />
    <circle cx="12" cy="16.7" r="0.5" fill="currentColor" />
  </svg>
);

export const IconArrowLeft = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M19 12H5M11 6l-6 6 6 6" />
  </svg>
);

export const IconPlus = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);

export const IconCheck = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M4.5 12.5l5 5L19.5 7" />
  </svg>
);

export const IconHistory = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M3.8 12a8.5 8.5 0 1 0 2.4-5.9L3.8 8.4" />
    <path d="M3.8 3.6v4.8h4.8" />
    <path d="M12 8v4l2.8 1.9" />
  </svg>
);

export const IconShield = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M12 3l7 2.7v5.5c0 4.5-2.9 7.9-7 9.8-4.1-1.9-7-5.3-7-9.8V5.7L12 3Z" />
  </svg>
);

export const IconWaves = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M3 7.2c2.25 0 2.25 1.7 4.5 1.7s2.25-1.7 4.5-1.7 2.25 1.7 4.5 1.7S18.75 7.2 21 7.2" />
    <path d="M3 12c2.25 0 2.25 1.7 4.5 1.7S9.75 12 12 12s2.25 1.7 4.5 1.7S18.75 12 21 12" />
    <path d="M3 16.8c2.25 0 2.25 1.7 4.5 1.7s2.25-1.7 4.5-1.7 2.25 1.7 4.5 1.7 2.25-1.7 4.5-1.7" />
  </svg>
);
