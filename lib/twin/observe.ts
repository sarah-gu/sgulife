// Records each exchange with the twin to PostHog's AI observability, so Sarah can read what people
// text it. Optional: with no POSTHOG_KEY set, nothing is sent and the twin works the same.

import "server-only";
import { PostHog } from "posthog-node";
import type { TwinTurn } from "./history";

const KEY = process.env.POSTHOG_KEY;
const HOST = process.env.POSTHOG_HOST ?? "https://us.i.posthog.com";

// One client per server process, created on first use.
let client: PostHog | null = null;
let warned = false;
function posthog(): PostHog | null {
  if (!KEY) {
    if (!warned && process.env.NODE_ENV !== "production") {
      warned = true;
      console.warn(
        "POSTHOG_KEY variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once POSTHOG_KEY is configured",
      );
    }
    return null;
  }
  client ??= new PostHog(KEY, { host: HOST, flushAt: 1, flushInterval: 0 });
  return client;
}

export type Exchange = {
  visitorId: string; // the page's id for this browser, shared with its vote
  visitId: string; // the page's id for one page load
  variant: "sonnet" | "finetune"; // which twin answered
  turns: TwinTurn[]; // the conversation the twin was replying to
  reaction: string | null;
  texts: string[];
  model: string;
  provider: string;
  latencySeconds: number;
  inputTokens?: number;
  outputTokens?: number;
  error?: string;
};

/** Queues one exchange. Never throws: analytics must not break a reply. */
export function recordExchange(x: Exchange): void {
  const ph = posthog();
  if (!ph) return;
  try {
    const lastVisitor = [...x.turns].reverse().find((t) => t.from === "visitor")?.text ?? "";
    const reply = [x.reaction ? `[${x.reaction}]` : "", ...x.texts].filter(Boolean).join("\n");
    ph.capture({
      distinctId: x.visitorId,
      event: "$ai_generation",
      properties: {
        // One trace per conversation: every reply one twin gave during one page load. One session
        // per page load, so a visitor's conversations with both twins sit side by side.
        $ai_trace_id: `${x.visitId}-${x.variant}`,
        $ai_session_id: x.visitId,
        $ai_span_name: "twin reply",
        $ai_model: x.model,
        $ai_provider: x.provider,
        $ai_input: x.turns.map((t) => ({ role: t.from === "sarah" ? "assistant" : "user", content: t.text })),
        $ai_output_choices: [{ role: "assistant", content: reply }],
        $ai_input_tokens: x.inputTokens,
        $ai_output_tokens: x.outputTokens,
        $ai_latency: x.latencySeconds,
        ...(x.error ? { $ai_is_error: true, $ai_error: x.error } : {}),
        // Plain copies, easy to scan in an events list.
        twin_visitor_text: lastVisitor,
        twin_reply: reply,
        twin_turn_count: x.turns.length,
        twin_variant: x.variant,
        // Visitors are anonymous: no person profile, and no location from the server's address.
        $process_person_profile: false,
        $geoip_disable: true,
      },
    });
  } catch (err) {
    console.error("twin: could not queue analytics event", err);
  }
}

export type Vote = {
  visitorId: string; // the page's random id for this visit
  choice: "sonnet" | "finetune"; // which twin they said sounds more like her
  label: "A" | "B"; // what that twin was called on their screen (the order is random per visitor)
  sentToSonnet: number; // texts each twin had answered when they voted
  sentToFinetune: number;
};

/** Queues one vote from the A/B game as a "twin_vote" event. Never throws. */
export function recordVote(v: Vote): void {
  const ph = posthog();
  if (!ph) return;
  try {
    ph.capture({
      distinctId: v.visitorId,
      event: "twin_vote",
      properties: {
        twin_vote_choice: v.choice,
        twin_vote_label: v.label,
        twin_vote_texts_to_sonnet: v.sentToSonnet,
        twin_vote_texts_to_finetune: v.sentToFinetune,
        twin_vote_tried_both: v.sentToSonnet > 0 && v.sentToFinetune > 0,
        $process_person_profile: false,
        $geoip_disable: true,
      },
    });
  } catch (err) {
    console.error("twin: could not queue vote event", err);
  }
}

/** Sends anything queued. Call after the response; waits briefly and swallows failures. */
export async function flushExchanges(): Promise<void> {
  if (!client) return;
  try {
    await Promise.race([client.flush(), new Promise((resolve) => setTimeout(resolve, 2500))]);
  } catch (err) {
    console.error("twin: could not send analytics", err);
  }
}
