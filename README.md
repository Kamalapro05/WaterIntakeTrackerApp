# Ripple — Water Intake Tracker

A complete, self-contained water intake tracking app with two roles — **members** who log
drinks against a daily goal, and **admins** who manage members and the global goal.

This environment ships a static Vite build (no Node/Mongo process can run here), so the
specified Express + MongoDB REST contract is implemented **1:1 in the browser**
(`src/api/server.ts` over a persistent `localStorage` datastore in `src/api/db.ts`):
same routes, same validation rules, same status codes, same error shapes, same JWT-style
session tokens (signed, 7-day expiry). Swapping in a real backend only requires replacing
the functions in `src/api/server.ts` with HTTP calls.

## Demo accounts

| Role   | Email             | Password | Lands on        |
| ------ | ----------------- | -------- | --------------- |
| Member | `maya@demo.app`   | `water123` | `/dashboard`  |
| Admin  | `admin@ripple.app`| `admin123` | `/admin/users`|

Both are seeded with several days of intake history (click-to-fill chips on the login page).

## Features

- **Auth** — register (auto-login → dashboard), login with role-based redirect, signed
  session tokens persisted in `localStorage`, logout, session restore with validation.
- **Member dashboard** — animated wave gauge (today vs. goal), remaining/entries stats,
  quick-log presets (+150/+250/+330/+500 ml) plus custom amount, 7-day trend with goal line.
- **Member history** — entries grouped by calendar day with daily totals and per-day goal
  progress; per-entry delete with confirmation modal; friendly empty state.
- **Admin console** — member table (role, effective goal, today's progress), view any
  member's read-only history, delete members (cascade-deletes their logs), global daily
  goal settings with per-member override visibility.
- **UX** — route guards (`ProtectedRoute`, `AdminRoute`), role-aware navbar, loading
  skeletons, toasts, inline validation errors surfaced from API responses, scroll reveals,
  ambient bubble background, 404 page.

## API contract (implemented in `src/api/server.ts`)

| Method | Route                    | Auth   | Notes |
| ------ | ------------------------ | ------ | ----- |
| POST   | `/api/auth/register`     | –      | always creates `role: "user"`; `409` on duplicate email |
| POST   | `/api/auth/login`        | –      | `401` invalid credentials |
| GET    | `/api/auth/me`           | any    | re-validates the token against the store |
| POST   | `/api/intake`            | any    | `400` + field errors when `amountMl ≤ 0` / non-numeric |
| GET    | `/api/intake/today`      | any    | `{ totalMl, goalMl, remainingMl, percentage, entryCount }` |
| GET    | `/api/intake/history`    | any    | grouped by date, newest first, with daily totals |
| DELETE | `/api/intake/:id`        | any    | `404` missing · `403` "You can only delete your own entries." |
| GET    | `/api/users`             | admin  | `403` for non-admins |
| GET    | `/api/users/:id/history` | admin  | `404` unknown user |
| DELETE | `/api/users/:id`         | admin  | `400` "Admins cannot delete their own account." · cascades logs |
| GET    | `/api/users/goal`        | admin  | falls back to `2000` when unset |
| PUT    | `/api/users/goal`        | admin  | positive-number validation |

Error shape everywhere: `{ success: false, message, errors?: [{ field, message }] }`,
mirrored by the `ApiError` class (`status`, `message`, `errors`).

### Edge cases covered

1. Logging `0` / negative / non-numeric amount → `400`, "Amount must be greater than 0."
2. Deleting someone else's entry → `403` (enforced in the API layer).
3. Admin deleting their own account → `400` (UI also marks the row "Protected").
4. Non-admin calling an admin route → `403` "Admin access required."
5. No goal configured anywhere → graceful `2000 ml` default, never `null`.

## Running locally

```bash
npm install
npm run dev      # local dev server
npm run build    # production build → dist/
```

No environment variables are required — the data layer persists to `localStorage`
(`ripple.db.v1`, session under `ripple.session.v1`). Clear site data to reseed the demo.

## Stack

React 18 · TypeScript · Vite · Tailwind CSS v4 · React Router (hash routing for static
hosting) · Fraunces + Manrope type pairing.
