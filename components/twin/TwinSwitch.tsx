"use client";

// The twin page. Everyone gets the Sonnet twin (the prompt in lib/twin/prompt.ts). Someone who opens
// an invite link, twin.sgu.life/?k=<key>, gets a small game instead: two twins called A and B (the
// Sonnet one and a fine-tuned one, in a random order per visitor), a note explaining the game, and
// a Vote button. The key is kept for that browser tab, taken out of the address bar, and checked
// by /api/twin on every request. Votes are recorded as "twin_vote" events (lib/twin/observe.ts).
// Local development always shows the game.

import { useCallback, useEffect, useRef, useState } from "react";
import { visitorId } from "@/lib/twin/visitor";
import TwinChat, { type TwinVariant } from "./TwinChat";

const BOTH: TwinVariant[] = ["sonnet", "finetune"];
const LABELS = ["A", "B"] as const;
// What each twin is, shown only after someone votes.
const WHAT: Record<TwinVariant, string> = {
  sonnet: "claude sonnet + a long prompt about how i text",
  finetune: "inkling 2 mini fine-tuned on my actual texts",
};

const chip: React.CSSProperties = {
  border: 0, borderRadius: 999, padding: "5px 12px", cursor: "pointer", font: "inherit", background: "transparent", color: "#8e8e93", // a mid gray that reads on both the light and the dark page
};
const bar: React.CSSProperties = {
  position: "fixed", top: "calc(env(safe-area-inset-top) + 6px)", zIndex: 50, display: "flex", gap: 2, padding: 3, borderRadius: 999,
  background: "rgba(120,120,128,0.24)", backdropFilter: "blur(12px)", WebkitBackdropFilter: "blur(12px)",
  font: "600 12px -apple-system, system-ui, sans-serif",
};
const card: React.CSSProperties = {
  background: "#fff", color: "#000", borderRadius: 16, padding: "18px 18px 14px", boxShadow: "0 12px 40px rgba(0,0,0,0.28)",
  font: "14px/1.4 -apple-system, system-ui, sans-serif",
};
const primary: React.CSSProperties = {
  border: 0, borderRadius: 999, padding: "8px 18px", cursor: "pointer", background: "#0a84ff", color: "#fff", font: "600 14px -apple-system, system-ui, sans-serif",
};

export default function TwinSwitch({ always = false }: { always?: boolean }) {
  const [inviteKey, setInviteKey] = useState("");
  const [started, setStarted] = useState(false); // the game is on: local development, or an accepted invite key
  const [order, setOrder] = useState<TwinVariant[]>(BOTH);
  const [variant, setVariant] = useState<TwinVariant>("sonnet");
  const [intro, setIntro] = useState(false);
  const [voting, setVoting] = useState(false);
  const [voted, setVoted] = useState<"" | "A" | "B">("");
  const [changing, setChanging] = useState(false);
  const answered = useRef<Record<TwinVariant, number>>({ sonnet: 0, finetune: 0 }); // texts each twin has answered

  useEffect(() => {
    try {
      const url = new URL(window.location.href);
      const k = url.searchParams.get("k");
      if (k) {
        sessionStorage.setItem("twin-invite", k);
        url.searchParams.delete("k");
        window.history.replaceState(null, "", url.pathname + url.search + url.hash);
      }
      const key = sessionStorage.getItem("twin-invite") ?? "";
      if (!key && !always) return;
      if (key && !always) {
        // Only a key the server accepts turns the game on; a wrong or expired link gets the normal twin.
        fetch("/api/twin", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ check: "invite", key }) })
          .then(async (r) => {
            if (!r.ok) return; // rate limited or a server problem: keep the key, a reload tries again
            const d = (await r.json()) as { ok?: boolean };
            if (d.ok) start(key);
            else sessionStorage.removeItem("twin-invite");
          })
          .catch(() => { /* offline or blocked: stay on the normal twin */ });
        return;
      }
      start(key);
    } catch { /* storage is blocked: this visit gets the public twin only */ }

    function start(key: string) {
      setInviteKey(key);
      setStarted(true);
      // Which twin is "A" is random and then fixed for this browser, so a vote keeps meaning the same
      // twin when the link is opened again. The vote is saved as the twin, not the letter.
      let first: string | null = null;
      let seen = false;
      let pick: string | null = null;
      try {
        first = localStorage.getItem("twin-first");
        seen = Boolean(sessionStorage.getItem("twin-intro-seen"));
        pick = localStorage.getItem("twin-voted-twin");
        const counts = JSON.parse(sessionStorage.getItem("twin-answered") ?? "null") as Record<TwinVariant, number> | null;
        if (counts && typeof counts.sonnet === "number" && typeof counts.finetune === "number") answered.current = counts;
      } catch { /* fine */ }
      if (first !== "sonnet" && first !== "finetune") {
        first = Math.random() < 0.5 ? "sonnet" : "finetune";
        try { localStorage.setItem("twin-first", first); } catch { /* fine */ }
      }
      const next: TwinVariant[] = first === "sonnet" ? ["sonnet", "finetune"] : ["finetune", "sonnet"];
      setOrder(next);
      setVariant(next[0]);
      setIntro(!seen);
      if (pick === "sonnet" || pick === "finetune") setVoted(LABELS[next.indexOf(pick)]);
    }
  }, [always]);
  const on = started;

  const onAnswered = useCallback((v: TwinVariant) => {
    answered.current[v] += 1;
    try { sessionStorage.setItem("twin-answered", JSON.stringify(answered.current)); } catch { /* fine */ }
  }, []);
  const closeIntro = () => {
    setIntro(false);
    try { sessionStorage.setItem("twin-intro-seen", "1"); } catch { /* fine */ }
  };
  const vote = (label: "A" | "B") => {
    const choice = order[LABELS.indexOf(label)];
    setVoted(label);
    try { localStorage.setItem("twin-voted-twin", choice); } catch { /* fine */ }
    fetch("/api/twin", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ vote: { choice, label, sent: answered.current }, cid: visitorId(), ...(inviteKey ? { key: inviteKey } : {}) }),
    }).catch(() => { /* a lost vote is not worth an error on screen */ });
  };

  return (
    <>
      {on && (
        <>
          <div role="tablist" aria-label="Which twin" style={{ ...bar, left: "50%", transform: "translateX(-50%)" }}>
            {order.map((id, i) => (
              <button key={id} role="tab" aria-selected={variant === id} onClick={() => setVariant(id)}
                style={{ ...chip, minWidth: 34, ...(variant === id ? { background: "#0a84ff", color: "#fff" } : {}) }}>
                {LABELS[i]}
              </button>
            ))}
          </div>
          <div style={{ ...bar, right: 12 }}>
            <button onClick={() => { setVoting((v) => !v); setChanging(false); }} aria-expanded={voting} style={chip}>{voted ? `voted ${voted}` : "vote"}</button>
          </div>
          {voting && (
            <div role="dialog" aria-label="Vote" style={{ ...card, position: "fixed", top: "calc(env(safe-area-inset-top) + 44px)", right: 12, zIndex: 51, width: 250 }}>
              {voted && !changing ? (
                <>
                  {/* After a vote: say what each one was, with theirs marked. */}
                  <p style={{ margin: "0 0 8px", fontWeight: 600 }}>u voted {voted}! heres what they were</p>
                  {LABELS.map((l, i) => (
                    <p key={l} style={{ margin: "0 0 6px", ...(voted === l ? { fontWeight: 600 } : { color: "#6e6e73" }) }}>
                      {l} = {WHAT[order[i]]}{voted === l ? " (ur pick)" : ""}
                    </p>
                  ))}
                  {/* Inkling 2 Mini is 26B parameters, per Tinker's model list. Anthropic does not publish Sonnet's
                      size; the range is two outside estimates for Claude 3.5 Sonnet (about 175B in Microsoft's MEDEC
                      paper, about 400B from Epoch AI), which is 7 to 15 times 26B. */}
                  <p style={{ margin: "2px 0 6px", color: "#6e6e73", fontSize: 12.5 }}>
                    fun fact inkling 2 mini is only 26B parameters. anthropic doesnt say how big sonnet is but outside guesses for an older sonnet were 175B to 400B, so like 7 to 15x bigger
                  </p>
                  <button onClick={() => setChanging(true)} style={{ ...chip, padding: "4px 0 0", color: "#0a84ff", fontWeight: 400 }}>wait i wanna change my vote</button>
                </>
              ) : (
                <>
                  <p style={{ margin: "0 0 10px", fontWeight: 600 }}>which one sounds more like me?</p>
                  <div style={{ display: "flex", gap: 8 }}>
                    {LABELS.map((l) => (
                      <button key={l} onClick={() => { vote(l); setChanging(false); }} style={{ ...primary, flex: 1 }}>{l}</button>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
          {intro && (
            <div style={{ position: "fixed", inset: 0, zIndex: 60, display: "grid", placeItems: "center", padding: 20, background: "rgba(0,0,0,0.38)" }}>
              <div role="dialog" aria-modal="true" aria-label="How this works" style={{ ...card, maxWidth: 340 }}>
                <p style={{ margin: "0 0 8px", fontWeight: 700, fontSize: 17 }}>which sarah is better</p>
                <p style={{ margin: "0 0 8px" }}>ok so there are two AI versions of me in here, A and B. text both of them like u would text me (u can switch at the top)</p>
                <p style={{ margin: "0 0 8px" }}>then hit vote in the corner and pick whichever one sounds more like me</p>
                <p style={{ margin: "0 0 14px", color: "#6e6e73" }}>also they both make stuff up so pls dont take anything they say seriously lol</p>
                <div style={{ textAlign: "right" }}><button onClick={closeIntro} style={primary}>ok go</button></div>
              </div>
            </div>
          )}
        </>
      )}
      {/* Both chats stay mounted, so each keeps its own conversation while the other is shown. The
          hidden one is made invisible instead of removed, which also keeps its scroll position.
          --twin-switch moves the phone header (her photo, the back button) down, clear of the bar. */}
      {(on ? order : BOTH.slice(0, 1)).map((id) => (
        <div
          key={id}
          inert={variant !== id}
          style={{ ...(on ? { "--twin-switch": "32px" } : {}), ...(variant === id ? {} : { visibility: "hidden", pointerEvents: "none" }) } as React.CSSProperties}
        >
          <TwinChat variant={id} inviteKey={inviteKey} onAnswered={onAnswered} />
        </div>
      ))}
    </>
  );
}
