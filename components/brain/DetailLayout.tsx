"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import ThemeToggle from "@/components/ThemeToggle";

export function Arrow({ direction = "right" }: { direction?: "left" | "right" | "up" | "out" }) {
  return (
    <svg className="hd-arrow" data-direction={direction} aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none">
      <path d="M2 10h16m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function DetailLayout({
  hubId,
  hubLabel,
  hubRegion,
  backLabel = "brain",
  onBack,
  children,
  footer,
}: {
  hubId: string;
  hubLabel: string;
  hubRegion: string;
  backLabel?: string;
  onBack: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [showTop, setShowTop] = useState(false);

  return (
    <div className="hd-layout">
      <BrainBackdrop />
      <header className="hd-bar hd-header">
        <button type="button" className="hd-back" onClick={onBack}>
          <Arrow direction="left" /> {backLabel}
        </button>
        <div className="hd-region">
          {hubLabel.toLowerCase()}
          <span>·</span>
          <span>{hubRegion.toLowerCase()}</span>
        </div>
        <ThemeToggle />
      </header>

      {/* The bars have their own rows so they never cover links, captions or scroll targets. */}
      <div
        key={hubId}
        className="hd-scroll"
        ref={scrollRef}
        onScroll={(e) => setShowTop(e.currentTarget.scrollTop > 480)}
      >
        <div className="hd-content">
          {children}
        </div>
      </div>
      {footer}
      <button
        className="hd-top"
        type="button"
        onClick={() => scrollRef.current?.scrollTo({
          top: 0,
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
        })}
        aria-label="Back to top"
        disabled={!showTop}
        aria-hidden={!showTop}
      >
        <Arrow direction="up" />
      </button>
    </div>
  );
}

export function HubTitle({ eyebrow, headline, children }: { eyebrow: string; headline: string; children?: ReactNode }) {
  return (
    <div className="hd-title">
      <div>
        <div className="hd-eyebrow">{eyebrow}</div>
        <h1 className="hd-h1">{headline}</h1>
      </div>
      {children}
    </div>
  );
}

// ── Backdrop (subtle network of lines) ──────────────────────────────────
function BrainBackdrop() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let raf = 0;
    const fit = () => {
      const parent = c.parentElement;
      if (!parent) return;
      const r = parent.getBoundingClientRect();
      c.width = r.width * dpr;
      c.height = r.height * dpr;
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
  return <canvas ref={ref} aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none", opacity: 0.45 }} />;
}
