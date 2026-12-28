"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import ThemeToggle from "@/components/ThemeToggle";
import { ICE } from "@/lib/brain";

export function DetailLayout({
  hubId,
  hubLabel,
  hubRegion,
  onBack,
  children,
}: {
  hubId: string;
  hubLabel: string;
  hubRegion: string;
  onBack: () => void;
  children: ReactNode;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [hubId]);

  return (
    <div
      ref={scrollRef}
      onScroll={(e) =>
        setShowTop((e.target as HTMLDivElement).scrollTop > 480)
      }
      style={{
        position: "absolute",
        inset: 0,
        background:
          "radial-gradient(ellipse at 30% 20%, var(--detail-center) 0%, var(--background) 55%)",
        color: "var(--heading)",
        fontFamily: "var(--font-sans)",
        overflowY: "auto",
        overflowX: "hidden",
        animation: "hd-fade 0.6s ease",
        paddingBottom: 96,
      }}
    >
      <style>{`
        @keyframes hd-fade { from { opacity: 0; transform: scale(1.02); } to { opacity: 1; transform: scale(1); } }
        @keyframes hd-pulse-kf {
          0%, 100% { box-shadow: 0 20px 60px var(--shadow), inset 0 1px 0 rgba(220,238,255,0.05), 0 0 0 0 rgba(var(--accent-rgb),0); border-color: rgba(var(--accent-rgb),0.16); }
          40% { box-shadow: 0 20px 60px var(--shadow), inset 0 1px 0 rgba(220,238,255,0.05), 0 0 0 3px rgba(var(--accent-rgb),0.45); border-color: rgba(var(--accent-rgb),0.6); }
        }
        .hd-pulse { animation: hd-pulse-kf 0.8s ease-in-out 2 !important; }
        .hd-eyebrow { font-size: 10px; letter-spacing: 1.6px; text-transform: uppercase;
                      color: var(--muted); font-weight: 500; }
        .hd-pad { padding-left: 56px; padding-right: 56px; }
        .hd-h1 { font-size: 60px; }
        .hd-about-stack { max-width: 580px; margin: 0 auto; padding: 24px 0 80px; display: flex; flex-direction: column; align-items: center; text-align: center; }
        .hd-about-rule { width: 36px; height: 0.5px; background: rgba(var(--accent-rgb),0.22); margin: 28px 0; }
        .hd-social-pill { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 999px; border: 0.5px solid rgba(var(--accent-rgb),0.16); background: rgba(var(--accent-rgb),0.04); color: var(--body); font-size: 12px; letter-spacing: 0.2px; text-decoration: none; transition: all 0.15s ease; }
        .hd-social-pill:hover { border-color: rgba(var(--accent-rgb),0.36); background: rgba(var(--accent-rgb),0.09); color: var(--heading); }
        @media (max-width: 720px) {
          .hd-pad { padding-left: 18px; padding-right: 18px; }
          .hd-h1 { font-size: 34px; letter-spacing: -0.4px; }
          .hd-about-stack { padding: 16px 0 60px; }
        }
      `}</style>

      <BrainBackdrop />
      <DetailHeader hubLabel={hubLabel} hubRegion={hubRegion} onBack={onBack} />

      <div
        key={hubId}
        style={{
          position: "relative",
          zIndex: 1,
          animation: "hd-fade 0.35s ease",
        }}
      >
        {children}
      </div>
      <button
        onClick={() =>
          scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" })
        }
        aria-label="Back to top"
        disabled={!showTop}
        aria-hidden={!showTop}
        style={{
          position: "fixed",
          right: 24,
          bottom: 96,
          zIndex: 25,
          width: 36,
          height: 36,
          borderRadius: 18,
          border: "0.5px solid rgba(var(--accent-rgb),0.2)",
          background: "rgba(var(--bar-rgb),0.7)",
          backdropFilter: "blur(12px) saturate(140%)",
          WebkitBackdropFilter: "blur(12px) saturate(140%)",
          color: "var(--body)",
          fontSize: 14,
          cursor: "pointer",
          fontFamily: "inherit",
          opacity: showTop ? 1 : 0,
          pointerEvents: showTop ? "auto" : "none",
          transform: showTop ? "translateY(0)" : "translateY(6px)",
          transition: "opacity 0.2s ease, transform 0.2s ease",
        }}
      >
        ↑
      </button>
    </div>
  );
}

function DetailHeader({
  hubLabel,
  hubRegion,
  onBack,
}: {
  hubLabel: string;
  hubRegion: string;
  onBack: () => void;
}) {
  return (
    <div
      className="hd-pad"
      style={{
        position: "sticky",
        top: 0,
        zIndex: 10,
        paddingTop: 16,
        paddingBottom: 16,
        background: "rgba(var(--bar-rgb),0.88)",
        backdropFilter: "blur(16px) saturate(140%)",
        WebkitBackdropFilter: "blur(16px) saturate(140%)",
        borderBottom: "0.5px solid rgba(var(--accent-rgb),0.08)",
        display: "flex",
        alignItems: "center",
        gap: "clamp(6px, 2vw, 16px)",
      }}
    >
      <button
        onClick={onBack}
        style={{
          background: "transparent",
          border: "0.5px solid rgba(var(--accent-rgb),0.2)",
          borderRadius: 18,
          color: "var(--body)",
          padding: "7px 14px 7px 10px",
          fontSize: 12,
          letterSpacing: 0.5,
          cursor: "pointer",
          fontFamily: "inherit",
          display: "flex",
          alignItems: "center",
          gap: 6,
        }}
      >
        <span style={{ fontSize: 14 }}>←</span> brain
      </button>
      <ThemeToggle />
      <div style={{ flex: 1 }} />
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div
          style={{
            width: 8,
            height: 8,
            borderRadius: 4,
            background: ICE.accent,
            boxShadow: `0 0 10px ${ICE.accent}`,
          }}
        />
        <span style={{ fontSize: 13, color: ICE.mid }}>
          {hubLabel.toLowerCase()}
          <span style={{ fontSize: 11, color: ICE.low }}>
            {" · "}{hubRegion.toLowerCase()}
          </span>
        </span>
      </div>
    </div>
  );
}

export function HubTitle({ eyebrow, headline }: { eyebrow: string; headline: string }) {
  return (
    <div className="hd-pad" style={{ paddingTop: 16, paddingBottom: 28 }}>
      <div className="hd-eyebrow" style={{ marginBottom: 14 }}>
        {eyebrow}
      </div>
      <h1
        className="hd-h1"
        style={{
          fontFamily: "var(--font-serif)",
          fontWeight: 400,
          lineHeight: 1.04,
          letterSpacing: -0.8,
          color: ICE.hi,
          margin: "0 0 18px",
          maxWidth: 880,
          textWrap: "balance",
        }}
      >
        {headline}
      </h1>
    </div>
  );
}

// ── Backdrop (subtle network of lines) ──────────────────────────────────
function BrainBackdrop() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext("2d")!;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let raf = 0;
    const fit = () => {
      const parent = c.parentElement;
      if (!parent) return;
      const r = parent.getBoundingClientRect();
      c.width = r.width * dpr;
      c.height = r.height * dpr;
      c.style.width = r.width + "px";
      c.style.height = r.height + "px";
    };
    fit();
    const ro = new ResizeObserver(fit);
    if (c.parentElement) ro.observe(c.parentElement);

    const N = 26;
    const nodes = Array.from({ length: N }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.0001,
      vy: (Math.random() - 0.5) * 0.0001,
      r: 0.8 + Math.random() * 1.4,
    }));
    const draw = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = c.width / dpr;
      const h = c.height / dpr;
      ctx.clearRect(0, 0, w, h);
      for (const n of nodes) {
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < 0 || n.x > 1) n.vx *= -1;
        if (n.y < 0 || n.y > 1) n.vy *= -1;
      }
      ctx.strokeStyle = "rgba(156,213,255,0.05)";
      ctx.lineWidth = 0.5;
      for (let i = 0; i < N; i++) {
        for (let j = i + 1; j < N; j++) {
          const a = nodes[i];
          const b = nodes[j];
          const dx = (a.x - b.x) * w;
          const dy = (a.y - b.y) * h;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < 220) {
            ctx.globalAlpha = (1 - d / 220) * 0.4;
            ctx.beginPath();
            ctx.moveTo(a.x * w, a.y * h);
            ctx.lineTo(b.x * w, b.y * h);
            ctx.stroke();
          }
        }
      }
      ctx.globalAlpha = 1;
      for (const n of nodes) {
        ctx.beginPath();
        ctx.arc(n.x * w, n.y * h, n.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(156,213,255,0.18)";
        ctx.fill();
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        zIndex: 0,
        opacity: 0.45,
        overflow: "hidden",
      }}
    >
      <canvas
        ref={ref}
        style={{
          position: "absolute",
          inset: 0,
          maxWidth: "100%",
          maxHeight: "100%",
        }}
      />
    </div>
  );
}
