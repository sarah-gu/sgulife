// One anonymous id per browser for the twin page, so a visitor's chats and their vote carry the
// same id. It is the analytics id when analytics is running; otherwise a random id kept in this
// browser, or for this page load when storage is blocked.
import posthog from "posthog-js";

const OK = /^[a-zA-Z0-9-]{8,64}$/;
let memory = "";

export function visitorId(): string {
  const fromAnalytics = posthog.__loaded ? posthog.get_distinct_id() : "";
  if (OK.test(fromAnalytics)) return fromAnalytics;
  try {
    const saved = localStorage.getItem("twin-voter") ?? "";
    if (OK.test(saved)) return saved;
    const fresh = crypto.randomUUID();
    localStorage.setItem("twin-voter", fresh);
    return fresh;
  } catch {
    return (memory ||= crypto.randomUUID());
  }
}
