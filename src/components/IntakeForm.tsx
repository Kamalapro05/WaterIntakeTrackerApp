import { useState } from "react";
import * as api from "../api/server";
import { errorMessage, isApiError } from "../api/server";
import { useToast } from "../context/ToastContext";
import {
  ErrorBanner,
  IconBottle,
  IconCan,
  IconCup,
  IconGlass,
  IconPlus,
  Spinner,
} from "./ui";

const PRESETS = [
  { ml: 150, label: "Glass", Icon: IconGlass },
  { ml: 250, label: "Cup", Icon: IconCup },
  { ml: 330, label: "Can", Icon: IconCan },
  { ml: 500, label: "Bottle", Icon: IconBottle },
] as const;

export default function IntakeForm({ token, onLogged }: { token: string | null; onLogged: () => void }) {
  const toast = useToast();
  const [custom, setCustom] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [busyMl, setBusyMl] = useState<number | null>(null);

  const submit = async (amount: number, origin: number) => {
    if (!Number.isFinite(amount) || amount <= 0) {
      setFieldError("Amount must be greater than 0.");
      return;
    }
    setFieldError(null);
    setApiError(null);
    setBusyMl(origin);
    try {
      await api.logIntake(token, amount);
      setCustom("");
      toast.push("success", `+${amount.toLocaleString("en-US")} ml logged`, "Nice — keep the tide rising.");
      onLogged();
    } catch (err) {
      if (isApiError(err) && err.errors?.length) {
        setFieldError(err.errors[0].message);
      } else {
        setApiError(errorMessage(err));
      }
      toast.push("error", "Couldn't log that", errorMessage(err));
    } finally {
      setBusyMl(null);
    }
  };

  const submitCustom = () => {
    const parsed = custom.trim() === "" ? NaN : Number(custom);
    if (Number.isNaN(parsed)) {
      setFieldError("Enter a valid amount in millilitres.");
      return;
    }
    void submit(Math.round(parsed), -1);
  };

  const busy = busyMl !== null;

  return (
    <div>
      {apiError && (
        <div className="mb-4">
          <ErrorBanner message={apiError} />
        </div>
      )}

      <p className="label mb-2.5">Quick log</p>
      <div className="grid grid-cols-4 gap-2.5">
        {PRESETS.map(({ ml, label, Icon }) => (
          <button
            key={ml}
            type="button"
            disabled={busy}
            onClick={() => void submit(ml, ml)}
            className="group flex cursor-pointer flex-col items-center gap-1.5 rounded-[14px] border-2 border-line bg-white px-1 py-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-tide/50 hover:bg-seafoam/40 active:scale-95 disabled:pointer-events-none disabled:opacity-50"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-seafoam/60 text-ocean transition-colors group-hover:bg-tide group-hover:text-mist">
              {busyMl === ml ? <Spinner className="h-4 w-4" /> : <Icon className="h-4.5 w-4.5" />}
            </span>
            <span className="text-sm font-extrabold text-ink tabular-nums">+{ml}</span>
            <span className="text-[10px] font-extrabold tracking-[0.12em] text-ocean/50 uppercase">{label}</span>
          </button>
        ))}
      </div>

      <div className="mt-5 flex items-stretch gap-2.5">
        <div className="relative flex-1">
          <input
            className={`input pr-11 tabular-nums ${fieldError ? "input-error" : ""}`}
            type="number"
            inputMode="numeric"
            min={1}
            placeholder="Custom amount"
            value={custom}
            disabled={busy}
            onChange={(e) => {
              setCustom(e.target.value);
              if (fieldError) setFieldError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") submitCustom();
            }}
            aria-label="Custom amount in millilitres"
            aria-invalid={fieldError ? true : undefined}
          />
          <span className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-[13px] font-extrabold text-ocean/45">
            ml
          </span>
        </div>
        <button className="btn-primary" onClick={submitCustom} disabled={busy}>
          {busyMl === -1 ? <Spinner /> : <IconPlus className="h-4 w-4" />}
          Log it
        </button>
      </div>

      {fieldError && (
        <p className="field-error" role="alert">
          <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="8" cy="8" r="6.2" />
            <path d="M8 5v3.4" strokeLinecap="round" />
            <circle cx="8" cy="11" r="0.5" fill="currentColor" />
          </svg>
          {fieldError}
        </p>
      )}
    </div>
  );
}
