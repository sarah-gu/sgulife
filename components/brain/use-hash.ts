"use client";

import { useSyncExternalStore } from "react";

// Arriving from the brain is a client-side navigation: the address gets its #slug just after the
// page first renders, and no event says so. The one delayed check picks it up.
function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  const late = window.setTimeout(onChange, 400);
  return () => {
    window.removeEventListener("hashchange", onChange);
    window.clearTimeout(late);
  };
}

/** The address's #fragment without the "#". Empty on the server and when there is none. */
export function useHash(): string {
  return useSyncExternalStore(subscribe, () => window.location.hash.slice(1), () => "");
}
