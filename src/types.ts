export type Role = "admin" | "user";

/** Public user shape — never includes the password hash. */
export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  /** Per-user goal override; null means "use the global default". */
  dailyGoalMl: number | null;
  createdAt: string;
}

/** Internal stored shape (includes password hash). */
export interface StoredUser extends User {
  passwordHash: string;
}

export interface IntakeLog {
  id: string;
  userId: string;
  amountMl: number;
  /** ISO timestamp of when the water was logged. */
  loggedAt: string;
}

export interface HistoryEntry {
  id: string;
  amountMl: number;
  loggedAt: string;
}

/** Logs grouped by calendar day, most recent day first. */
export interface DayGroup {
  /** Local calendar date key: yyyy-mm-dd */
  date: string;
  totalMl: number;
  /** Effective goal used for this user (override → global → 2000 fallback). */
  goalMl: number;
  entries: HistoryEntry[];
}

export interface TodaySummary {
  totalMl: number;
  goalMl: number;
  remainingMl: number;
  percentage: number;
  entryCount: number;
}

export interface AdminUserRow extends User {
  goalMl: number;
  goalIsCustom: boolean;
  todayTotalMl: number;
  logCount: number;
}

export interface ApiFieldError {
  field: string;
  message: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}
