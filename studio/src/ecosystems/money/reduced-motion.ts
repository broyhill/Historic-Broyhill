"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void) {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const mq = window.matchMedia(QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}
const getSnapshot = () => typeof window !== "undefined" && !!window.matchMedia && window.matchMedia(QUERY).matches;
const getServerSnapshot = () => false;

/**
 * Reduced-motion flag that is safe to render with: false on the server and during hydration, then the visitor's
 * real preference right after. (framer-motion's own hook reads the media query on the very first client render,
 * so any text or markup that depends on it would differ from the server HTML and break hydration.)
 */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
