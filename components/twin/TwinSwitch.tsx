"use client";

// The twin page. Everyone gets the Sonnet twin (the prompt in lib/twin/prompt.ts). Someone who opens
// an invite link, twin.sgu.life/?k=<key>, also gets a switch to a second, fine-tuned twin; the key
// is kept for that browser tab, taken out of the address bar, and checked by /api/twin on every
// request. Local development always shows the switch.

import { useEffect, useState } from "react";
import TwinChat, { type TwinVariant } from "./TwinChat";

const OPTIONS: { id: TwinVariant; label: string }[] = [
  { id: "sonnet", label: "Sonnet" },
  { id: "finetune", label: "Fine-tune" },
];

export default function TwinSwitch({ always = false }: { always?: boolean }) {
  const [variant, setVariant] = useState<TwinVariant>("sonnet");
  const [inviteKey, setInviteKey] = useState("");
  useEffect(() => {
    try {
      const url = new URL(window.location.href);
      const k = url.searchParams.get("k");
      if (k) {
        sessionStorage.setItem("twin-invite", k);
        url.searchParams.delete("k");
        window.history.replaceState(null, "", url.pathname + url.search + url.hash);
      }
      setInviteKey(sessionStorage.getItem("twin-invite") ?? "");
    } catch { /* storage is blocked: this visit gets the public twin only */ }
  }, []);
  const on = always || Boolean(inviteKey);

  return (
    <>
      {on && (
        <div
          role="tablist"
          aria-label="Which twin"
          style={{
            position: "fixed", top: "calc(env(safe-area-inset-top) + 6px)", left: "50%", transform: "translateX(-50%)", zIndex: 50, display: "flex", gap: 2,
            padding: 3, borderRadius: 999, background: "rgba(120,120,128,0.24)", backdropFilter: "blur(12px)",
            font: "600 12px -apple-system, system-ui, sans-serif",
          }}
        >
          {OPTIONS.map((o) => (
            <button
              key={o.id}
              role="tab"
              aria-selected={variant === o.id}
              onClick={() => setVariant(o.id)}
              style={{
                border: 0, borderRadius: 999, padding: "5px 12px", cursor: "pointer", font: "inherit",
                background: variant === o.id ? "#0a84ff" : "transparent",
                color: variant === o.id ? "#fff" : "#3c3c43",
              }}
            >
              {o.label}
            </button>
          ))}
        </div>
      )}
      {/* Both chats stay mounted, so each keeps its own conversation while the other is shown. The
          hidden one is made invisible instead of removed, which also keeps its scroll position.
          --twin-switch moves the phone header (her photo, the back button) down, clear of the pill. */}
      {(on ? OPTIONS : OPTIONS.slice(0, 1)).map((o) => (
        <div
          key={o.id}
          inert={variant !== o.id}
          style={{ ...(on ? { "--twin-switch": "32px" } : {}), ...(variant === o.id ? {} : { visibility: "hidden", pointerEvents: "none" }) } as React.CSSProperties}
        >
          <TwinChat variant={o.id} inviteKey={inviteKey} />
        </div>
      ))}
    </>
  );
}
