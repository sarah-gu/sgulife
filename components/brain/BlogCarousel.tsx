"use client";

// The blog hub's carousel: Sarah's Substack posts on a ring. The post in front is full size, its
// two neighbors sit angled behind it, and the rest wait at the back. The ring turns on its own
// every few seconds, and by arrow button, dot, swipe, arrow key, or a click on a neighbor. It stops
// turning on its own once the visitor turns it, never starts for a visitor who prefers reduced
// motion or one who followed a link to a post, and waits while it is hovered or focused.
// A finger drags the ring: the cards follow it sideways, and letting go past a short distance, or
// with a flick, turns the ring one post. This runs on touch events, which a phone keeps sending
// through a gesture, where it may cancel pointer events part way. On a wide screen an arrow button
// stands at each side of the ring; on a narrow one two small arrows sit beside the dots.
// Every card is a link to the post on Substack; a neighbor comes to the front on its first click.
// /blog#<slug>, which is where a post's sub-dot on the brain leads, opens with that post in front.

import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ICE, postDay, type BlogPost } from "@/lib/brain";
import { useHash } from "./use-hash";

const TURN_SECONDS = 7;
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function subscribeMotion(onChange: () => void) {
  const mq = window.matchMedia(REDUCED_MOTION);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

type Place = "front" | "left" | "right" | "back";

function Chevron({ flip }: { flip?: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true" style={flip ? { transform: "scaleX(-1)" } : undefined}>
      <path d="M6.5 3.5 12 9l-5.5 5.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function BlogCarousel({ posts, home }: { posts: BlogPost[]; home: string }) {
  const n = posts.length;
  const motionOk = useSyncExternalStore(subscribeMotion, () => !window.matchMedia(REDUCED_MOTION).matches, () => false);
  const hash = useHash();
  // Where the visitor or the timer last turned the ring to. It holds only for the #slug it was made
  // under, so a new #slug always brings its own post to the front.
  const [pick, setPick] = useState<{ under: string; i: number; by: "visitor" | "timer" } | null>(null);
  // The ring waits while the pointer is over it or focus is inside it. The two are tracked apart, so
  // the pointer leaving does not restart the timer under someone who is tabbing through the cards.
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const held = hovered || focused;
  const cards = useRef<(HTMLAnchorElement | null)[]>([]);
  const stage = useRef<HTMLDivElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null); // a mouse swipe
  const swiped = useRef(false); // the click that ends a swipe must not open a post
  // A finger on the ring: where and when it landed, which way it set off, and how far across it is.
  const drag = useRef<{ x: number; y: number; t: number; axis: "x" | "y" | null; dx: number } | null>(null);

  const linked = posts.findIndex((p) => p.slug === hash);
  const start = linked >= 0 ? linked : 0;
  const picked = pick && pick.under === hash ? pick : null;
  const active = picked ? picked.i : start;
  const wrap = (i: number) => ((i % n) + n) % n;
  const show = (i: number, by: "visitor" | "timer" = "visitor") => setPick({ under: hash, i, by });
  const turn = (by: number) => show(wrap(active + by));
  // On its own only until the visitor takes over, and never away from a post they followed a link to.
  const auto = motionOk && n > 1 && linked < 0 && picked?.by !== "visitor";

  const place = (i: number): Place => {
    let d = (((i - active) % n) + n) % n;
    if (d > n / 2) d -= n;
    return d === 0 ? "front" : d === 1 ? "right" : d === -1 ? "left" : "back";
  };

  // The cards follow a finger that sets off sideways. The listener is added by hand because it has
  // to be able to stop the page scrolling or going back, which React's own touch listeners cannot.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const onMove = (e: TouchEvent) => {
      const d = drag.current;
      if (!d || e.touches.length !== 1) return;
      const dx = e.touches[0].clientX - d.x;
      const dy = e.touches[0].clientY - d.y;
      if (!d.axis) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        d.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
        if (d.axis === "x") el.dataset.dragging = "true";
      }
      if (d.axis !== "x") return; // up and down is the page's
      if (e.cancelable) e.preventDefault();
      d.dx = dx;
      const reach = el.clientWidth * 0.7;
      el.style.setProperty("--bc-drag", `${Math.max(-reach, Math.min(reach, dx))}px`);
    };
    el.addEventListener("touchmove", onMove, { passive: false });
    return () => el.removeEventListener("touchmove", onMove);
  }, []);

  // The finger lifts: the cards are let go, and the ring turns if it was dragged far or flicked.
  const release = (at: number | null) => {
    const d = drag.current;
    drag.current = null;
    const el = stage.current;
    if (el) {
      delete el.dataset.dragging;
      el.style.removeProperty("--bc-drag");
    }
    if (!d || at === null || d.axis !== "x") return;
    const flick = Math.abs(d.dx) / Math.max(1, at - d.t) > 0.35; // pixels a millisecond
    if (Math.abs(d.dx) < (flick ? 16 : 44)) return;
    blockClick();
    turn(d.dx < 0 ? 1 : -1);
  };
  // A swipe can end in a click, which must not open a post. The flag is dropped shortly after, so
  // it cannot swallow a later Enter when no click came.
  const blockClick = () => {
    swiped.current = true;
    window.setTimeout(() => {
      swiped.current = false;
    }, 400);
  };

  if (n === 0) return null;

  return (
    <div
      className="bc"
      role="region"
      aria-roledescription="carousel"
      aria-label="Blog posts"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
      }}
      onKeyDown={(e) => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        if (e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return; // the browser's own shortcuts, such as Back
        e.preventDefault();
        const to = wrap(active + (e.key === "ArrowRight" ? 1 : -1));
        show(to);
        // When focus was on a card it follows the ring, so Enter opens the post now in front.
        if ((e.target as HTMLElement).closest(".bc-card")) cards.current[to]?.focus({ preventScroll: true });
      }}
    >
      <style>{`
        /* --bc-shift-n is how far a neighbor stands from the front card, in card widths. */
        .bc { --bc-w: min(460px, 100%); --bc-shift-n: 0.58; --bc-shift: calc(var(--bc-shift-n) * 100%); --bc-tilt: 24deg; --bc-small: 0.82; }
        .bc-ring { position: relative; }
        .bc-stage { display: grid; justify-items: center; perspective: 1600px; touch-action: pan-y; padding: 6px 0 2px; }
        .bc-stage[data-dragging="true"] .bc-card { transition: none; } /* under a finger the cards move with it, not after it */
        .bc-card {
          grid-area: 1 / 1; width: var(--bc-w); display: flex; flex-direction: column; overflow: hidden;
          text-decoration: none; color: inherit; border-radius: 16px; user-select: none; -webkit-user-drag: none;
          touch-action: pan-y; -webkit-touch-callout: none;
          background: linear-gradient(160deg, light-dark(#fff, #131c31) 0%, light-dark(#edf5fd, #080d1a) 100%); /* solid, so a neighbor never shows through the front card */
          border: 0.5px solid rgba(var(--accent-rgb),0.16);
          box-shadow: 0 20px 60px var(--shadow), inset 0 1px 0 rgba(220,238,255,0.05);
          transition: transform 0.75s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.5s ease, filter 0.5s ease,
                      border-color 0.3s ease, box-shadow 0.3s ease;
          will-change: transform, opacity; outline: none;
        }
        /* All three places list the same transforms, so a card turns smoothly from one to the next. --bc-drag is the finger. */
        .bc-card[data-place="front"] { z-index: 3; transform: translateX(var(--bc-drag, 0px)) rotateY(0deg) scale(1); border-color: rgba(var(--accent-rgb),0.34);
          box-shadow: 0 28px 80px var(--shadow), 0 0 44px rgba(var(--accent-rgb),0.12), inset 0 1px 0 rgba(220,238,255,0.07); }
        .bc-card[data-place="front"]:hover { border-color: rgba(var(--accent-rgb),0.55); }
        .bc-card[data-place="left"]  { z-index: 2; transform: translateX(calc(-1 * var(--bc-shift) + var(--bc-drag, 0px))) rotateY(var(--bc-tilt)) scale(var(--bc-small)); }
        .bc-card[data-place="right"] { z-index: 2; transform: translateX(calc(var(--bc-shift) + var(--bc-drag, 0px))) rotateY(calc(-1 * var(--bc-tilt))) scale(var(--bc-small)); }
        .bc-card[data-place="left"], .bc-card[data-place="right"] { opacity: 0.55; filter: saturate(0.7) brightness(0.7); cursor: pointer; }
        .bc-card[data-place="left"]:hover, .bc-card[data-place="right"]:hover { opacity: 0.8; filter: saturate(0.85) brightness(0.85); }
        .bc-card[data-place="back"]  { z-index: 1; transform: scale(0.6); opacity: 0; pointer-events: none; }
        .bc-card:focus-visible { border-color: ${ICE.accent}; box-shadow: 0 0 0 2px rgba(var(--accent-rgb),0.5), 0 28px 80px var(--shadow); }
        .bc-arrived[data-place="front"] { animation: bc-arrive 0.9s ease-in-out 0.5s 2; }
        @keyframes bc-arrive {
          0%, 100% { box-shadow: 0 28px 80px var(--shadow), 0 0 0 0 rgba(var(--accent-rgb),0); }
          45% { box-shadow: 0 28px 80px var(--shadow), 0 0 0 3px rgba(var(--accent-rgb),0.5); }
        }
        .bc-cover { position: relative; width: 100%; aspect-ratio: 16 / 9; background: linear-gradient(140deg, #14233f, #0a1222); overflow: hidden; }
        .bc-cover::after { content: ""; position: absolute; inset: 0; pointer-events: none;
          box-shadow: inset 0 -44px 60px -28px rgba(var(--panel-rgb),0.7); }
        .bc-body { padding: 18px 20px 20px; display: flex; flex-direction: column; gap: 8px; flex: 1; }
        .bc-meta { font: 500 10px/1.2 ui-monospace, 'SF Mono', Menlo, monospace; letter-spacing: 1.4px; text-transform: uppercase; color: ${ICE.accent}; opacity: 0.75; }
        .bc-title { font-family: var(--font-serif); font-weight: 400; font-size: 27px; line-height: 1.1; letter-spacing: -0.3px; color: ${ICE.hi}; margin: 0; text-wrap: balance; }
        .bc-sub { font-family: var(--font-serif); font-style: italic; font-size: 16px; line-height: 1.3; color: var(--body); margin: 0; }
        .bc-excerpt { font-size: 13.5px; line-height: 1.6; color: var(--body); margin: 4px 0 0; text-wrap: pretty;
          display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
        .bc-read { margin-top: auto; padding-top: 10px; font-size: 12px; letter-spacing: 0.3px; color: ${ICE.accent}; display: flex; align-items: center; gap: 6px; }
        .bc-read i { font-style: normal; transition: transform 0.2s ease; }
        .bc-card[data-place="front"]:hover .bc-read i { transform: translate(2px, -2px); }
        .bc-controls { margin-top: 22px; display: flex; align-items: center; justify-content: center; gap: 14px; }
        .bc-arrow { width: 34px; height: 34px; border-radius: 17px; border: 0.5px solid rgba(var(--accent-rgb),0.2); background: rgba(var(--accent-rgb),0.04);
          color: var(--body); font: inherit; font-size: 14px; cursor: pointer; transition: all 0.15s ease; }
        .bc-arrow:hover { border-color: rgba(var(--accent-rgb),0.4); background: rgba(var(--accent-rgb),0.1); color: ${ICE.hi}; }
        .bc-side { display: none; }
        .bc-dots { display: flex; align-items: center; gap: 2px; }
        .bc-dot { padding: 10px 4px; border: 0; background: transparent; cursor: pointer; display: flex; }
        .bc-dot span { display: block; position: relative; overflow: hidden; width: 7px; height: 7px; border-radius: 999px;
          background: rgba(var(--accent-rgb),0.26); transition: width 0.35s ease, background 0.3s ease; }
        .bc-dot:hover span { background: rgba(var(--accent-rgb),0.5); }
        .bc-dot[aria-current="true"] span { width: 34px; background: rgba(var(--accent-rgb),0.24); }
        .bc-dot[aria-current="true"] span.bc-still { background: ${ICE.accent}; }
        .bc-fill { position: absolute; inset: 0; border-radius: inherit; background: ${ICE.accent}; transform-origin: left center;
          animation: bc-fill ${TURN_SECONDS}s linear forwards; }
        @keyframes bc-fill { from { transform: scaleX(0); } to { transform: scaleX(1); } }
        .bc-home { margin-top: 18px; text-align: center; }
        .bc-home a { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 999px; font-size: 12px; letter-spacing: 0.2px;
          border: 0.5px solid rgba(var(--accent-rgb),0.16); background: rgba(var(--accent-rgb),0.04); color: var(--body); text-decoration: none; transition: all 0.15s ease; }
        .bc-home a:hover { border-color: rgba(var(--accent-rgb),0.36); background: rgba(var(--accent-rgb),0.09); color: var(--heading); }
        /* A wide screen: an arrow at each side of the ring, just outside the neighbors where there is
           room and over their outer edges where there is not. They take the place of the small arrows. */
        @media (min-width: 721px) {
          .bc-side { --reach: calc(var(--bc-w) * (var(--bc-shift-n) + var(--bc-small) / 2) + 70px);
            position: absolute; top: 50%; z-index: 5; display: grid; place-items: center; width: 44px; height: 44px; margin-top: -22px; padding: 0;
            border-radius: 50%; border: 0.5px solid rgba(var(--accent-rgb),0.32); background: rgba(var(--panel-rgb),0.8); color: var(--heading);
            cursor: pointer; -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px);
            transition: border-color 0.15s ease, background 0.15s ease, color 0.15s ease; }
          .bc-side[data-dir="prev"] { left: max(0px, calc(50% - var(--reach))); }
          .bc-side[data-dir="next"] { right: max(0px, calc(50% - var(--reach))); }
          .bc-side:hover { border-color: rgba(var(--accent-rgb),0.62); background: light-dark(#fff, rgba(22,34,60,0.94)); color: light-dark(#09213f, #fff); }
          .bc-side:focus-visible { outline: none; box-shadow: 0 0 0 2px rgba(var(--accent-rgb),0.5); }
          .bc-controls .bc-arrow { display: none; }
        }
        /* With room to spare, the neighbors stand clear of the front card so their titles can be read. */
        @media (min-width: 1280px) {
          .bc { --bc-shift-n: 0.9; }
        }
        @media (max-width: 720px) {
          .bc { --bc-w: min(78vw, 340px); --bc-shift-n: 0.88; --bc-tilt: 16deg; --bc-small: 0.86; }
          .bc-title { font-size: 23px; }
          .bc-sub { font-size: 15px; }
          .bc-body { padding: 16px 16px 18px; }
        }
      `}</style>

      <div className="bc-ring">
        {n > 1 && (
          <button type="button" className="bc-side" data-dir="prev" aria-label="Previous post" onClick={() => turn(-1)}>
            <Chevron flip />
          </button>
        )}
        <div
          className="bc-stage"
          ref={stage}
          onTouchStart={(e) => {
            const one = e.touches.length === 1;
            drag.current = one ? { x: e.touches[0].clientX, y: e.touches[0].clientY, t: e.timeStamp, axis: null, dx: 0 } : null;
          }}
          onTouchEnd={(e) => release(e.timeStamp)}
          onTouchCancel={() => release(null)}
          // A mouse can swipe too. A finger is left to the touch events above.
          onPointerDown={(e) => {
            swipe.current = e.pointerType === "mouse" ? { x: e.clientX, y: e.clientY } : null;
            if (e.pointerType === "mouse") swiped.current = false;
          }}
          onPointerUp={(e) => {
            const from = swipe.current;
            swipe.current = null;
            if (!from) return;
            const dx = e.clientX - from.x;
            const dy = e.clientY - from.y;
            if (Math.abs(dx) < 44 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
            blockClick();
            turn(dx < 0 ? 1 : -1);
          }}
          onPointerCancel={() => {
            swipe.current = null;
          }}
        >
          {posts.map((post, i) => {
            const at = place(i);
            return (
              <a
                key={post.slug}
                ref={(el) => {
                  cards.current[i] = el;
                }}
                className={`bc-card${picked === null && linked === i ? " bc-arrived" : ""}`}
                data-place={at}
                href={post.url}
                target="_blank"
                rel="noopener noreferrer"
                draggable={false}
                aria-hidden={at === "back"}
                tabIndex={at === "back" ? -1 : 0}
                onClick={(e) => {
                  if (swiped.current) {
                    swiped.current = false;
                    e.preventDefault();
                  } else if (at !== "front") {
                    e.preventDefault();
                    show(i);
                  }
                }}
                onFocus={(e) => {
                  // Tabbing onto a neighbor brings it forward. A mouse press also focuses it, and that
                  // case is left to the click, so the first click turns the ring and does not open the post.
                  if (at !== "front" && e.currentTarget.matches(":focus-visible")) show(i);
                }}
              >
                <div className="bc-cover">
                  {post.image && (
                    <Image
                      src={post.image}
                      alt=""
                      fill
                      priority={i === 0}
                      draggable={false}
                      sizes="(max-width: 720px) 78vw, 460px"
                      style={{ objectFit: "cover" }}
                    />
                  )}
                </div>
                <div className="bc-body">
                  <div className="bc-meta">
                    {postDay(post.date)} · {post.minutes} min read
                  </div>
                  <h2 className="bc-title">{post.title}</h2>
                  {post.subtitle && <p className="bc-sub">{post.subtitle}</p>}
                  <p className="bc-excerpt">{post.excerpt}</p>
                  <div className="bc-read">
                    read on substack <i>↗</i>
                  </div>
                </div>
              </a>
            );
          })}
        </div>
        {n > 1 && (
          <button type="button" className="bc-side" data-dir="next" aria-label="Next post" onClick={() => turn(1)}>
            <Chevron />
          </button>
        )}
      </div>

      {n > 1 && (
        <div className="bc-controls">
          <button type="button" className="bc-arrow" aria-label="Previous post" onClick={() => turn(-1)}>
            ←
          </button>
          <div className="bc-dots">
            {posts.map((post, i) => (
              <button
                key={post.slug}
                type="button"
                className="bc-dot"
                aria-label={post.title}
                aria-current={i === active}
                onClick={() => show(i)}
              >
                <span className={auto ? undefined : "bc-still"}>
                  {/* The timer: when the bar fills, the ring turns. It waits while the ring is held. */}
                  {auto && i === active && (
                    <b
                      key={active}
                      className="bc-fill"
                      style={{ animationPlayState: held ? "paused" : "running" }}
                      onAnimationEnd={() => show(wrap(active + 1), "timer")}
                    />
                  )}
                </span>
              </button>
            ))}
          </div>
          <button type="button" className="bc-arrow" aria-label="Next post" onClick={() => turn(1)}>
            →
          </button>
        </div>
      )}

      <div className="bc-home">
        <a href={home} target="_blank" rel="noopener noreferrer">
          all posts on substack <span style={{ color: ICE.accent, opacity: 0.6, fontSize: 10 }}>↗</span>
        </a>
      </div>
    </div>
  );
}
