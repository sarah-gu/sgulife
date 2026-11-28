// Web analytics for the whole site (pageviews and clicks), sent to PostHog through this site's
// own /ingest path so ad blockers are less likely to drop it. Optional: without the token the
// site runs the same and sends nothing.
import posthog from "posthog-js";

const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;

/** Replaces the invite key in every URL-like string of an event, however deeply it is nested. */
function hideInviteKey(value: unknown, depth = 0): unknown {
  if (typeof value === "string") return value.includes("k=") ? value.replace(/([?&])k=[^&#\s]*/g, "$1k=hidden") : value;
  if (depth > 6 || value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map((v) => hideInviteKey(v, depth + 1));
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, hideInviteKey(v, depth + 1)]));
}

if (token) {
  posthog.init(token, {
    api_host: "/ingest",
    ui_host: "https://us.posthog.com",
    defaults: "2026-08-30",
    person_profiles: "identified_only", // visitors stay anonymous
    // The twin's invite link carries a key (?k=...). Keep it out of analytics.
    before_send: (event) => {
      if (event?.properties) event.properties = hideInviteKey(event.properties) as typeof event.properties;
      if (event?.$set) event.$set = hideInviteKey(event.$set) as typeof event.$set;
      if (event?.$set_once) event.$set_once = hideInviteKey(event.$set_once) as typeof event.$set_once;
      return event;
    },
  });
} else if (process.env.NODE_ENV !== "production") {
  throw new Error(
    "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN is configured",
  );
}
