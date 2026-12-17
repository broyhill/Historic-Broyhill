"use client";

// The simulated world: a clock that runs faster than real time and a tiny event bus.
// Nothing here talks to a server — it only drives the demo (map beams, ripples, live counters).
import { useSyncExternalStore } from "react";
import { BUSINESS, SIM_RATE, SIM_START, type City, type CityId } from "./data";

/* ───────────────────────── Simulated clock ───────────────────────── */

type Clock = { base: number; at: number; rate: number; playing: boolean };
const clock: Clock = { base: SIM_START, at: 0, rate: SIM_RATE, playing: true };
const listeners = new Set<() => void>();
let cachedMinute = SIM_START;
let ticker = 0;

const nowMs = () => (typeof performance !== "undefined" ? performance.now() : 0);

/** Current simulated time in fractional minutes after midnight UTC (0 … 1440). */
export function simMinutes(at = nowMs()): number {
  const m = clock.playing ? clock.base + ((at - clock.at) / 1000) * clock.rate : clock.base;
  return ((m % 1440) + 1440) % 1440;
}

function notify() {
  cachedMinute = Math.floor(simMinutes());
  listeners.forEach((l) => l());
}

export const simClock = {
  isPlaying: () => clock.playing,
  set(minutes: number) {
    clock.base = ((minutes % 1440) + 1440) % 1440;
    clock.at = nowMs();
    notify();
  },
  play() {
    if (clock.playing) return;
    clock.base = simMinutes();
    clock.at = nowMs();
    clock.playing = true;
    notify();
  },
  pause() {
    if (!clock.playing) return;
    clock.base = simMinutes();
    clock.at = nowMs();
    clock.playing = false;
    notify();
  },
  /** Restart from the template's starting time (used once on load so SSR and client agree). */
  reset(playing: boolean) {
    clock.base = SIM_START;
    clock.at = nowMs();
    clock.playing = playing;
    notify();
  },
};

function subscribe(fn: () => void) {
  listeners.add(fn);
  if (!ticker && typeof window !== "undefined") {
    ticker = window.setInterval(() => {
      const m = Math.floor(simMinutes());
      if (m !== cachedMinute) notify();
    }, 200);
  }
  return () => {
    listeners.delete(fn);
    if (!listeners.size && ticker) {
      window.clearInterval(ticker);
      ticker = 0;
    }
  };
}

/** Whole simulated minute (UTC). Re-renders only when the minute changes. SSR-safe (starts at SIM_START). */
export function useSimMinute(): number {
  return useSyncExternalStore(subscribe, () => cachedMinute, () => SIM_START);
}
export function useSimPlaying(): boolean {
  return useSyncExternalStore(subscribe, () => clock.playing, () => true);
}

/* ───────────────────────── Local time helpers ───────────────────────── */

/** A city's local time (minutes after midnight) at a given UTC minute. */
export const localMinutes = (city: Pick<City, "utc">, utcMin: number) => (((utcMin + city.utc * 60) % 1440) + 1440) % 1440;
export const inBusinessHours = (city: Pick<City, "utc">, utcMin: number) => {
  const l = localMinutes(city, utcMin);
  return l >= BUSINESS.start && l < BUSINESS.end;
};

/* ───────────────────────── Event bus (map visuals) ───────────────────────── */

export type SimEvent = { id: number; kind: "send" | "open" | "reply" | "book"; city: CityId; label?: string; strong?: boolean };
const bus = new Set<(e: SimEvent) => void>();
let seq = 1;

export const simBus = {
  emit(e: Omit<SimEvent, "id">) {
    const ev = { ...e, id: seq++ };
    bus.forEach((fn) => fn(ev));
    return ev;
  },
  on(fn: (e: SimEvent) => void) {
    bus.add(fn);
    return () => {
      bus.delete(fn);
    };
  },
};
