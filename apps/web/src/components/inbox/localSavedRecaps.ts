import type { SavedInboxRecap, StatsGetRecapResult } from "@synara/contracts";

const STORAGE_KEY = "synara:inbox-saved-recaps:v1";
const MAX_SAVED_RECAPS = 90;
const LOCAL_SOURCE_HOST_ID = "00000000-0000-4000-8000-000000000000";
const LOCAL_SOURCE_HOST_NAME = "This computer";

function recapDay(recap: StatsGetRecapResult): string {
  const start = new Date(recap.totals.from);
  const month = String(start.getMonth() + 1).padStart(2, "0");
  const dayOfMonth = String(start.getDate()).padStart(2, "0");
  return `${start.getFullYear()}-${month}-${dayOfMonth}`;
}

function isSavedRecap(value: unknown): value is SavedInboxRecap {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Partial<SavedInboxRecap>;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.day === "string" &&
    typeof candidate.timezone === "string" &&
    typeof candidate.savedAt === "string" &&
    typeof candidate.recap === "object" &&
    candidate.recap !== null
  );
}

export function readSavedRecaps(): SavedInboxRecap[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter(isSavedRecap) : [];
  } catch {
    return [];
  }
}

function writeSavedRecaps(recaps: readonly SavedInboxRecap[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(recaps));
  } catch {
    throw new Error("The recap could not be saved on this computer.");
  }
}

/** Saving a day again replaces that day's recap, newest first. */
export function saveRecap(recap: StatsGetRecapResult): SavedInboxRecap[] {
  const day = recapDay(recap);
  const saved = {
    id: crypto.randomUUID(),
    sourceHostId: LOCAL_SOURCE_HOST_ID,
    sourceHostName: LOCAL_SOURCE_HOST_NAME,
    day,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    recap,
    savedAt: new Date().toISOString(),
  } as SavedInboxRecap;
  const others = readSavedRecaps().filter((existing) => existing.day !== day);
  const next = [saved, ...others].slice(0, MAX_SAVED_RECAPS);
  writeSavedRecaps(next);
  return next;
}

export function deleteSavedRecap(id: string): SavedInboxRecap[] {
  const next = readSavedRecaps().filter((existing) => existing.id !== id);
  writeSavedRecaps(next);
  return next;
}
