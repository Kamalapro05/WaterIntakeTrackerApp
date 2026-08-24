import type {
  AdminUserRow,
  ApiFieldError,
  AuthResponse,
  DayGroup,
  IntakeLog,
  StoredUser,
  TodaySummary,
  User,
} from "../types";
import {
  EMAIL_RE,
  comparePassword,
  dateKey,
  getDb,
  hashPassword,
  makeToken,
  persist,
  todayKey,
  uid,
  verifyToken,
} from "./db";

/**
 * In-browser implementation of the Ripple REST contract.
 *
 * Every function mirrors an Express route 1:1 — same validation rules,
 * same status codes, same error shapes — so the UI behaves exactly as it
 * would against the Node/Express/MongoDB backend:
 *
 *   POST   /api/auth/register      → register()
 *   POST   /api/auth/login         → login()
 *   GET    /api/auth/me            → me()
 *   POST   /api/intake             → logIntake()
 *   GET    /api/intake/today       → getToday()
 *   GET    /api/intake/history     → getHistory()
 *   DELETE /api/intake/:id         → deleteEntry()
 *   GET    /api/users              → listUsers()          (admin)
 *   GET    /api/users/:id/history  → getUserHistory()     (admin)
 *   DELETE /api/users/:id          → deleteUser()         (admin)
 *   GET    /api/users/goal         → getGoal()            (admin)
 *   PUT    /api/users/goal         → updateGoal()         (admin)
 */

export const FALLBACK_GOAL_ML = 2000;
const MAX_SINGLE_ENTRY_ML = 20000;

export class ApiError extends Error {
  status: number;
  errors?: ApiFieldError[];

  constructor(status: number, message: string, errors?: ApiFieldError[]) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }
}

export function isApiError(err: unknown): err is ApiError {
  return err instanceof ApiError;
}

export function errorMessage(err: unknown): string {
  if (isApiError(err)) return err.message;
  if (err instanceof Error && err.message) return err.message;
  return "Something went wrong. Please try again.";
}

/** Simulated network latency so loading states are honest. */
function delay(): Promise<void> {
  return new Promise((r) => setTimeout(r, 260 + Math.random() * 340));
}

function sanitize(u: StoredUser): User {
  const { passwordHash: _ph, ...rest } = u;
  return rest;
}

function validationFail(errors: ApiFieldError[]): ApiError {
  return new ApiError(400, "Validation failed", errors);
}

/* ------------------------- auth middleware equivalents ------------------------- */

function requireUser(token: string | null): StoredUser {
  const payload = verifyToken(token);
  if (!payload) throw new ApiError(401, "Authentication required. Please log in.");
  const db = getDb();
  const user = db.users.find((u) => u.id === payload.id);
  if (!user) throw new ApiError(401, "This account no longer exists. Please log in again.");
  return user;
}

function requireAdmin(token: string | null): StoredUser {
  const user = requireUser(token);
  if (user.role !== "admin") throw new ApiError(403, "Admin access required.");
  return user;
}

/** user override → global setting → graceful 2000 fallback (never null). */
function effectiveGoal(user: StoredUser): number {
  const db = getDb();
  return user.dailyGoalMl ?? db.settings.dailyGoalMl ?? FALLBACK_GOAL_ML;
}

function groupLogs(logs: IntakeLog[], goalMl: number): DayGroup[] {
  const map = new Map<string, IntakeLog[]>();
  for (const log of logs) {
    const key = dateKey(new Date(log.loggedAt));
    const bucket = map.get(key);
    if (bucket) bucket.push(log);
    else map.set(key, [log]);
  }

  return Array.from(map.entries())
    .map(([date, entries]) => ({
      date,
      totalMl: entries.reduce((sum, e) => sum + e.amountMl, 0),
      goalMl,
      entries: entries
        .map((e) => ({ id: e.id, amountMl: e.amountMl, loggedAt: e.loggedAt }))
        .sort((a, b) => new Date(b.loggedAt).getTime() - new Date(a.loggedAt).getTime()),
    }))
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}

/* ---------------------------------- auth ---------------------------------- */

export async function register(name: string, email: string, password: string): Promise<AuthResponse> {
  await delay();
  const errors: ApiFieldError[] = [];

  if (!name || name.trim().length < 2) {
    errors.push({ field: "name", message: "Name must be at least 2 characters." });
  }
  const normalizedEmail = (email || "").trim().toLowerCase();
  if (!normalizedEmail || !EMAIL_RE.test(normalizedEmail)) {
    errors.push({ field: "email", message: "Please enter a valid email address." });
  }
  if (!password || password.length < 6) {
    errors.push({ field: "password", message: "Password must be at least 6 characters." });
  }
  if (errors.length) throw validationFail(errors);

  const db = getDb();
  if (db.users.some((u) => u.email === normalizedEmail)) {
    throw new ApiError(409, "An account with this email already exists.");
  }

  // Role is ALWAYS "user" on register — clients can never escalate themselves.
  const user: StoredUser = {
    id: uid("u"),
    name: name.trim(),
    email: normalizedEmail,
    passwordHash: hashPassword(password),
    role: "user",
    dailyGoalMl: null,
    createdAt: new Date().toISOString(),
  };
  db.users.push(user);
  persist();

  return { token: makeToken(user), user: sanitize(user) };
}

export async function login(email: string, password: string): Promise<AuthResponse> {
  await delay();
  const normalizedEmail = (email || "").trim().toLowerCase();
  const db = getDb();
  const user = db.users.find((u) => u.email === normalizedEmail);
  if (!user || !comparePassword(password ?? "", user.passwordHash)) {
    throw new ApiError(401, "Invalid email or password.");
  }
  return { token: makeToken(user), user: sanitize(user) };
}

export async function me(token: string | null): Promise<User> {
  await delay();
  return sanitize(requireUser(token));
}

/* --------------------------------- intake --------------------------------- */

export async function logIntake(token: string | null, amountMl: unknown): Promise<IntakeLog> {
  await delay();
  const user = requireUser(token);

  if (typeof amountMl !== "number" || !Number.isFinite(amountMl) || amountMl <= 0) {
    throw validationFail([{ field: "amountMl", message: "Amount must be greater than 0." }]);
  }
  if (amountMl > MAX_SINGLE_ENTRY_ML) {
    throw validationFail([
      { field: "amountMl", message: `A single entry can't exceed ${MAX_SINGLE_ENTRY_ML.toLocaleString()} ml.` },
    ]);
  }

  const db = getDb();
  const log: IntakeLog = {
    id: uid("log"),
    userId: user.id,
    amountMl: Math.round(amountMl),
    loggedAt: new Date().toISOString(),
  };
  db.logs.push(log);
  persist();
  return log;
}

export async function getToday(token: string | null): Promise<TodaySummary> {
  await delay();
  const user = requireUser(token);
  const db = getDb();
  const key = todayKey();

  const todays = db.logs.filter((l) => l.userId === user.id && dateKey(new Date(l.loggedAt)) === key);
  const totalMl = todays.reduce((sum, l) => sum + l.amountMl, 0);
  const goalMl = effectiveGoal(user);

  return {
    totalMl,
    goalMl,
    remainingMl: Math.max(0, goalMl - totalMl),
    percentage: goalMl > 0 ? Math.round((totalMl / goalMl) * 100) : 0,
    entryCount: todays.length,
  };
}

export async function getHistory(token: string | null): Promise<DayGroup[]> {
  await delay();
  const user = requireUser(token);
  const db = getDb();
  const logs = db.logs.filter((l) => l.userId === user.id);
  return groupLogs(logs, effectiveGoal(user));
}

export async function deleteEntry(token: string | null, entryId: string): Promise<void> {
  await delay();
  const user = requireUser(token);
  const db = getDb();

  const log = db.logs.find((l) => l.id === entryId);
  if (!log) throw new ApiError(404, "Entry not found.");
  if (log.userId !== user.id) throw new ApiError(403, "You can only delete your own entries.");

  db.logs = db.logs.filter((l) => l.id !== entryId);
  persist();
}

/* ---------------------------------- admin ---------------------------------- */

export async function listUsers(token: string | null): Promise<AdminUserRow[]> {
  await delay();
  requireAdmin(token);
  const db = getDb();
  const key = todayKey();

  return db.users
    .map((u) => {
      const userLogs = db.logs.filter((l) => l.userId === u.id);
      return {
        ...sanitize(u),
        goalMl: effectiveGoal(u),
        goalIsCustom: u.dailyGoalMl != null,
        todayTotalMl: userLogs
          .filter((l) => dateKey(new Date(l.loggedAt)) === key)
          .reduce((sum, l) => sum + l.amountMl, 0),
        logCount: userLogs.length,
      };
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function getUserHistory(
  token: string | null,
  userId: string
): Promise<{ user: User; groups: DayGroup[] }> {
  await delay();
  requireAdmin(token);
  const db = getDb();

  const target = db.users.find((u) => u.id === userId);
  if (!target) throw new ApiError(404, "User not found.");

  const logs = db.logs.filter((l) => l.userId === userId);
  return { user: sanitize(target), groups: groupLogs(logs, effectiveGoal(target)) };
}

export async function deleteUser(token: string | null, userId: string): Promise<void> {
  await delay();
  const admin = requireAdmin(token);
  const db = getDb();

  // Edge case: admins cannot delete their own account.
  if (admin.id === userId) {
    throw new ApiError(400, "Admins cannot delete their own account.");
  }

  const target = db.users.find((u) => u.id === userId);
  if (!target) throw new ApiError(404, "User not found.");

  // Cascade-delete their intake logs.
  db.users = db.users.filter((u) => u.id !== userId);
  db.logs = db.logs.filter((l) => l.userId !== userId);
  persist();
}

export async function getGoal(token: string | null): Promise<{ dailyGoalMl: number; isCustom: boolean }> {
  await delay();
  requireAdmin(token);
  const db = getDb();
  return {
    dailyGoalMl: db.settings.dailyGoalMl ?? FALLBACK_GOAL_ML,
    isCustom: db.settings.dailyGoalMl != null,
  };
}

export async function updateGoal(token: string | null, dailyGoalMl: unknown): Promise<{ dailyGoalMl: number }> {
  await delay();
  requireAdmin(token);

  if (typeof dailyGoalMl !== "number" || !Number.isFinite(dailyGoalMl) || dailyGoalMl <= 0) {
    throw validationFail([{ field: "dailyGoalMl", message: "Daily goal must be a positive number of millilitres." }]);
  }
  if (dailyGoalMl > MAX_SINGLE_ENTRY_ML) {
    throw validationFail([{ field: "dailyGoalMl", message: "Daily goal seems unrealistically high." }]);
  }

  const db = getDb();
  db.settings.dailyGoalMl = Math.round(dailyGoalMl);
  persist();
  return { dailyGoalMl: db.settings.dailyGoalMl };
}
