import type { IntakeLog, Role, StoredUser } from "../types";

/**
 * Persistent in-browser datastore.
 *
 * This module plays the role of MongoDB for the static build: the API layer
 * in `server.ts` reads and writes here exactly the way the Express + Mongoose
 * backend would (same shapes, same constraints). Swap `server.ts` calls for
 * real HTTP calls and this file disappears.
 */

const DB_KEY = "ripple.db.v1";
const SESSION_KEY = "ripple.session.v1";
const TOKEN_SECRET = "ripple-demo-signing-secret"; // demo-only token signature salt

interface DbShape {
  users: StoredUser[];
  logs: IntakeLog[];
  settings: { dailyGoalMl: number | null };
  seededAt: string;
}

let cache: DbShape | null = null;

export function uid(prefix: string): string {
  const rand =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 13)
      : Math.random().toString(36).slice(2, 12);
  return `${prefix}-${rand}`;
}

/** Deterministic demo-grade hash (stands in for bcrypt in the static build). */
export function hashPassword(pw: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < pw.length; i++) {
    const c = pw.charCodeAt(i);
    h1 = (h1 ^ c) >>> 0;
    h1 = (h1 * 16777619) >>> 0;
    h2 = (h2 + c * 31) >>> 0;
  }
  return `h$${h1.toString(16)}$${h2.toString(16)}`;
}

export function comparePassword(candidate: string, hash: string): boolean {
  return hashPassword(candidate) === hash;
}

/** Local calendar date key, e.g. "2026-02-17". */
export function dateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function todayKey(): string {
  return dateKey(new Date());
}

/* ------------------------------ token utils ------------------------------ */

export function makeToken(user: StoredUser): string {
  const payload = {
    id: user.id,
    role: user.role as Role,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000, // 7d
  };
  const body = btoa(JSON.stringify(payload));
  return `${body}.${hashPassword(body + TOKEN_SECRET)}`;
}

export interface TokenPayload {
  id: string;
  role: Role;
  exp: number;
}

export function verifyToken(token: string | null): TokenPayload | null {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  if (hashPassword(body + TOKEN_SECRET) !== sig) return null;
  try {
    const payload = JSON.parse(atob(body)) as TokenPayload;
    if (!payload.id || typeof payload.exp !== "number") return null;
    if (payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

/* ------------------------------ session store ----------------------------- */

export function saveSession(token: string): void {
  localStorage.setItem(SESSION_KEY, token);
}

export function loadSession(): string | null {
  return localStorage.getItem(SESSION_KEY);
}

export function clearSession(): void {
  localStorage.removeItem(SESSION_KEY);
}

/* --------------------------------- seeding -------------------------------- */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export { EMAIL_RE };

function seedUser(
  id: string,
  name: string,
  email: string,
  password: string,
  role: Role,
  dailyGoalMl: number | null,
  daysAgo: number
): StoredUser {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return {
    id,
    name,
    email,
    passwordHash: hashPassword(password),
    role,
    dailyGoalMl,
    createdAt: d.toISOString(),
  };
}

/** Build intake logs for a user across the last 6 days, relative to now. */
function seedLogs(userId: string, perDay: number[][]): IntakeLog[] {
  const logs: IntakeLog[] = [];
  const now = new Date();

  perDay.forEach((amounts, daysAgo) => {
    const base = new Date(now);
    base.setDate(base.getDate() - daysAgo);

    const withTimes = amounts.map((amountMl, i) => {
      const at = new Date(base);
      const hour = 7.5 + i * 2.4;
      at.setHours(Math.floor(hour), Math.round((hour % 1) * 60), 0, 0);
      return { amountMl, at };
    });

    let entries = withTimes;
    if (daysAgo === 0) {
      entries = withTimes.filter((e) => e.at.getTime() <= now.getTime());
      if (entries.length === 0) {
        const fallback = new Date(Math.max(base.setHours(0, 2, 0, 0), now.getTime() - 25 * 60 * 1000));
        entries = [{ amountMl: amounts[0] ?? 250, at: fallback }];
      }
    }

    entries.forEach((e, i) => {
      logs.push({
        id: `seed-${userId}-d${daysAgo}-${i}`,
        userId,
        amountMl: e.amountMl,
        loggedAt: e.at.toISOString(),
      });
    });
  });

  return logs;
}

const MAYA_DAYS = [
  [250, 500],
  [250, 330, 500, 250, 330, 250],
  [500, 250, 500, 500, 250],
  [250, 250],
  [330, 500, 250, 500, 330, 500],
  [250, 500, 250],
];

const JONAS_DAYS = [
  [500, 500],
  [500, 500, 500, 330, 500],
  [500, 330, 500, 500, 500, 330],
  [500, 500, 330],
  [500, 500, 500, 500, 500, 500],
  [330, 500],
];

function buildSeed(): DbShape {
  const users = [
    seedUser("u-avery", "Avery Cole", "admin@ripple.app", "admin123", "admin", null, 34),
    seedUser("u-maya", "Maya Rivers", "maya@demo.app", "water123", "user", null, 12),
    seedUser("u-jonas", "Jonas Beck", "jonas@demo.app", "water123", "user", 2600, 6),
  ];

  const logs = [...seedLogs("u-maya", MAYA_DAYS), ...seedLogs("u-jonas", JONAS_DAYS)];

  return {
    users,
    logs,
    settings: { dailyGoalMl: 2000 },
    seededAt: new Date().toISOString(),
  };
}

export function getDb(): DbShape {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) {
      cache = JSON.parse(raw) as DbShape;
      return cache;
    }
  } catch {
    /* corrupted storage → reseed */
  }
  cache = buildSeed();
  persist();
  return cache;
}

export function persist(): void {
  if (!cache) return;
  localStorage.setItem(DB_KEY, JSON.stringify(cache));
}

/** Demo credentials surfaced on the login screen. */
export const DEMO_ACCOUNTS = [
  { label: "Member demo", email: "maya@demo.app", password: "water123", role: "user" as Role },
  { label: "Admin demo", email: "admin@ripple.app", password: "admin123", role: "admin" as Role },
];
