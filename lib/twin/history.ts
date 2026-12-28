// The on-screen thread can be longer than the context sent with a reply.
export type TwinTurn = { from: "visitor" | "sarah"; text: string };
export const MAX_BODY_BYTES = 16_000;
export const MAX_TURNS = 30;
export const MAX_TEXT_CHARS = 300;
export const MAX_TOTAL_CHARS = 5_000;

type Message = TwinTurn & { failed?: boolean; reaction?: string };
type Conversation = { cid: string; visit: string; variant: "sonnet" | "finetune" };

export function replyBody(messages: Message[], conversation: Conversation): string {
  const turns: TwinTurn[] = [];
  const encoder = new TextEncoder();
  // Include the envelope, separators and JSON escaping in the byte budget.
  let bytes = encoder.encode(JSON.stringify({ ...conversation, turns })).length - 1; // no first comma
  let remaining = MAX_TOTAL_CHARS;
  for (let i = messages.length - 1; i >= 0; i--) {
    const { failed, from, text, reaction } = messages[i];
    if (failed) continue;
    // Keep a reaction together with the message it refers to.
    const group: TwinTurn[] = [{ from, text }];
    if (reaction) group.push({ from: "sarah", text: `[${reaction}]` });
    if (turns.length + group.length > MAX_TURNS) break;
    for (const turn of group) {
      remaining -= turn.text.length;
      bytes += encoder.encode(JSON.stringify(turn)).length + 1; // comma
    }
    if (remaining < 0 || bytes > MAX_BODY_BYTES) break;
    turns.unshift(...group);
  }
  return JSON.stringify({ ...conversation, turns });
}
