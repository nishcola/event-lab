"use client";

import { useSyncExternalStore } from "react";
import { missions, type Mission } from "./cases";

export type Attempt = {
  values: readonly number[];
  formula: string;
  inspected: boolean;
  editing: boolean;
  tests: readonly (readonly number[])[];
  checked: boolean;
  firstCheck: "passed" | "retry" | null;
  completed: boolean;
};

type Progress = { version: 2; attempts: Record<string, Attempt> };
type Snapshot = { progress: Progress; storage: "loading" | "saved" | "session" };

// Formula Clinic attempts describe different exercises and remain in their original key.
const key = "event-lab:progress:v2";
const empty: Progress = { version: 2, attempts: {} };
const initial: Snapshot = { progress: empty, storage: "loading" };
let snapshot = initial;
const listeners = new Set<() => void>();

export function newAttempt(mission: Mission): Attempt {
  return {
    values: mission.initial, formula: mission.faults[0].formula, inspected: false,
    editing: false, tests: [], checked: false, firstCheck: null, completed: false,
  };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidScenario(values: unknown, mission: Mission): values is number[] {
  return Array.isArray(values) && values.length === mission.inputs.length && mission.inputs.every((input, index) => {
    const value: unknown = values[index];
    return typeof value === "number" && Number.isInteger(value) && value >= input.min && value <= input.max
      && (!input.options || input.options.some((option) => option.value === value));
  });
}

function isAttempt(value: unknown, mission: Mission): value is Attempt {
  if (!isObject(value)) return false;
  const { formula, values, inspected, editing, tests, checked, firstCheck, completed } = value;
  return typeof formula === "string" && formula.length <= 256
    && isValidScenario(values, mission) && Array.isArray(tests) && tests.every((test) => isValidScenario(test, mission))
    && typeof inspected === "boolean" && typeof editing === "boolean" && typeof checked === "boolean"
    && (firstCheck === null || firstCheck === "passed" || firstCheck === "retry")
    && typeof completed === "boolean";
}

function loadProgress(): Progress {
  const storage = window.localStorage;
  const raw = parseStored(storage.getItem(key));
  const legacy = isObject(raw) && raw.version === 2 && isObject(raw.attempts) ? raw.attempts : {};
  const attempts: Record<string, Attempt> = {};
  for (const mission of missions) {
    const stored = storage.getItem(stationKey(mission));
    const attempt = stored === null ? legacy[mission.id] : parseStored(stored);
    if (isAttempt(attempt, mission)) attempts[mission.id] = attempt;
  }
  return { version: 2, attempts };
}

function stationKey(mission: Mission) {
  return `${key}:${mission.id}`;
}

function parseStored(raw: string | null): unknown {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function publish(next: Snapshot) {
  snapshot = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    window.addEventListener("storage", syncFromStorage);
    if (snapshot.storage !== "session") syncFromStorage();
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", syncFromStorage);
  };
}

function syncFromStorage(event?: StorageEvent) {
  if (snapshot.storage === "session") return;
  if (event?.key && event.key !== key && !event.key.startsWith(key + ":")) return;
  try {
    publish({ progress: loadProgress(), storage: "saved" });
  } catch {
    publish({ progress: snapshot.progress, storage: "session" });
  }
}

export function updateAttempt(mission: Mission, patch: Partial<Attempt>) {
  let previous = snapshot.progress;
  try {
    if (snapshot.storage !== "session") previous = loadProgress();
    const attempt = { ...(previous.attempts[mission.id] ?? newAttempt(mission)), ...patch };
    // A station write never overwrites another station's draft in a second tab.
    window.localStorage.setItem(stationKey(mission), JSON.stringify(attempt));
    publish({ progress: { version: 2, attempts: { ...previous.attempts, [mission.id]: attempt } }, storage: "saved" });
  } catch {
    const attempt = { ...(previous.attempts[mission.id] ?? newAttempt(mission)), ...patch };
    publish({ progress: { version: 2, attempts: { ...previous.attempts, [mission.id]: attempt } }, storage: "session" });
  }
}

export function resetProgress() {
  try {
    window.localStorage.removeItem(key);
    for (const mission of missions) window.localStorage.removeItem(stationKey(mission));
    publish({ progress: empty, storage: "saved" });
  } catch {
    publish({ progress: empty, storage: "session" });
  }
}

export function useProgress() {
  return useSyncExternalStore(subscribe, () => snapshot, () => initial);
}
