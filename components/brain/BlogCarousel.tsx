"use client";

// The blog hub's carousel: Sarah's Substack posts on a ring. The post in front is full size, its
// two neighbors sit angled behind it, and the rest wait at the back. The ring turns on its own
// every few seconds, and by arrow button, dot, swipe, arrow key, or a click on a neighbor. It stops
// turning on its own once the visitor turns it, never starts for a visitor who prefers reduced
// motion or one who followed a link to a post, and waits while it is hovered or focused.
// Every card is a link to the post on Substack; a neighbor comes to the front on its first click.
// /blog#<slug>, which is where a post's sub-dot on the brain leads, opens with that post in front.

import Image from "next/image";
import { useRef, useState, useSyncExternalStore } from "react";
import { ICE, postDay, type BlogPost } from "@/lib/brain";

const TURN_SECONDS = 7;
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function subscribeMotion(onChange: () => void) {
  const mq = window.matchMedia(REDUCED_MOTION);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

// Arriving from the brain is a client-side navigation: the address gets its #slug just after this
// first renders, and no event says so. The one delayed check picks it up.
function subscribeHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  const late = window.setTimeout(onChange, 400);
  return () => {
    window.removeEventListener("hashchange", onChange);
    window.clearTimeout(late);
  };
}

type Place = "front" | "left" | "right" | "back";

export default function BlogCarousel({ posts, home }: { posts: BlogPost[]; home: string }) {
  const n = posts.length;
  const motionOk = useSyncExternalStore(subscribeMotion, () => !window.matchMedia(REDUCED_MOTION).matches, () => false);
  const hash = useSyncExternalStore(subscribeHash, () => window.location.hash.slice(1), () => "");
  // Where the visitor or the timer last turned the ring to. It holds only for the #slug it was made
  // under, so a new #slug always brings its own post to the front.
  const [pick, setPick] = useState<{ under: string; i: number; by: "visitor" | "timer" } | null>(null);
  // The ring waits while the pointer is over it or focus is inside it. The two are tracked apart, so
  // the pointer leaving does not restart the timer under someone who is tabbing through the cards.
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const held = hovered || focused;
  const cards = useRef<(HTMLAnchorElement | null)[]>([]);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false); // the click that ends a mouse swipe must not open a post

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
        .bc { --bc-w: min(460px, 100%); --bc-shift: 58%; --bc-tilt: 24deg; --bc-small: 0.82; }
        .bc-stage { display: grid; justify-items: center; perspective: 1600px; touch-action: pan-y; padding: 6px 0 2px; }
        .bc-card {
          grid-area: 1 / 1; width: var(--bc-w); display: flex; flex-direction: column; overflow: hidden;
          text-decoration: none; color: inherit; border-radius: 16px; user-select: none; -webkit-user-drag: none;
          background: linear-gradient(160deg, #131c31 0%, #080d1a 100%); /* solid, so a neighbor never shows through the front card */
          border: 0.5px solid rgba(156,213,255,0.16);
          box-shadow: 0 20px 60px rgba(0,0,0,0.45), inset 0 1px 0 rgba(220,238,255,0.05);
          transition: transform 0.75s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.5s ease, filter 0.5s ease,
                      border-color 0.3s ease, box-shadow 0.3s ease;
          will-change: transform, opacity; outline: none;
        }
        .bc-card[data-place="front"] { z-index: 3; border-color: rgba(156,213,255,0.34);
          box-shadow: 0 28px 80px rgba(0,0,0,0.55), 0 0 44px rgba(156,213,255,0.12), inset 0 1px 0 rgba(220,238,255,0.07); }
        .bc-card[data-place="front"]:hover { border-color: rgba(156,213,255,0.55); }
        .bc-card[data-place="left"]  { z-index: 2; transform: translateX(calc(-1 * var(--bc-shift))) rotateY(var(--bc-tilt)) scale(var(--bc-small)); }
        .bc-card[data-place="right"] { z-index: 2; transform: translateX(var(--bc-shift)) rotateY(calc(-1 * var(--bc-tilt))) scale(var(--bc-small)); }
        .bc-card[data-place="left"], .bc-card[data-place="right"] { opacity: 0.55; filter: saturate(0.7) brightness(0.7); cursor: pointer; }
        .bc-card[data-place="left"]:hover, .bc-card[data-place="right"]:hover { opacity: 0.8; filter: saturate(0.85) brightness(0.85); }
        .bc-card[data-place="back"]  { z-index: 1; transform: scale(0.6); opacity: 0; pointer-events: none; }
        .bc-card:focus-visible { border-color: ${ICE.accent}; box-shadow: 0 0 0 2px rgba(156,213,255,0.5), 0 28px 80px rgba(0,0,0,0.55); }
        .bc-arrived[data-place="front"] { animation: bc-arrive 0.9s ease-in-out 0.5s 2; }
        @keyframes bc-arrive {
          0%, 100% { box-shadow: 0 28px 80px rgba(0,0,0,0.55), 0 0 0 0 rgba(156,213,255,0); }
          45% { box-shadow: 0 28px 80px rgba(0,0,0,0.55), 0 0 0 3px rgba(156,213,255,0.5); }
        }
        .bc-cover { position: relative; width: 100%; aspect-ratio: 16 / 9; background: linear-gradient(140deg, #14233f, #0a1222); overflow: hidden; }
        .bc-cover::after { content: ""; position: absolute; inset: 0; pointer-events: none;
          box-shadow: inset 0 -44px 60px -28px rgba(8,14,28,0.7); }
        .bc-body { padding: 18px 20px 20px; display: flex; flex-direction: column; gap: 8px; flex: 1; }
        .bc-meta { font: 500 10px/1.2 ui-monospace, 'SF Mono', Menlo, monospace; letter-spacing: 1.4px; text-transform: uppercase; color: ${ICE.accent}; opacity: 0.75; }
        .bc-title { font-family: var(--font-serif); font-weight: 400; font-size: 27px; line-height: 1.1; letter-spacing: -0.3px; color: ${ICE.hi}; margin: 0; text-wrap: balance; }
        .bc-sub { font-family: var(--font-serif); font-style: italic; font-size: 16px; line-height: 1.3; color: rgba(220,238,255,0.72); margin: 0; }
        .bc-excerpt { font-size: 13.5px; line-height: 1.6; color: rgba(220,238,255,0.66); margin: 4px 0 0; text-wrap: pretty;
          display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
        .bc-read { margin-top: auto; padding-top: 10px; font-size: 12px; letter-spacing: 0.3px; color: ${ICE.accent}; display: flex; align-items: center; gap: 6px; }
        .bc-read i { font-style: normal; transition: transform 0.2s ease; }
        .bc-card[data-place="front"]:hover .bc-read i { transform: translate(2px, -2px); }
        .bc-controls { margin-top: 22px; display: flex; align-items: center; justify-content: center; gap: 14px; }
        .bc-arrow { width: 34px; height: 34px; border-radius: 17px; border: 0.5px solid rgba(156,213,255,0.2); background: rgba(156,213,255,0.04);
          color: rgba(220,238,255,0.78); font: inherit; font-size: 14px; cursor: pointer; transition: all 0.15s ease; }
        .bc-arrow:hover { border-color: rgba(156,213,255,0.4); background: rgba(156,213,255,0.1); color: ${ICE.hi}; }
        .bc-dots { display: flex; align-items: center; gap: 2px; }
        .bc-dot { padding: 10px 4px; border: 0; background: transparent; cursor: pointer; display: flex; }
        .bc-dot span { display: block; position: relative; overflow: hidden; width: 7px; height: 7px; border-radius: 999px;
          background: rgba(156,213,255,0.26); transition: width 0.35s ease, background 0.3s ease; }
        .bc-dot:hover span { background: rgba(156,213,255,0.5); }
        .bc-dot[aria-current="true"] span { width: 34px; background: rgba(156,213,255,0.24); }
        .bc-dot[aria-current="true"] span.bc-still { background: ${ICE.accent}; }
        .bc-fill { position: absolute; inset: 0; border-radius: inherit; background: ${ICE.accent}; transform-origin: left center;
          animation: bc-fill ${TURN_SECONDS}s linear forwards; }
        @keyframes bc-fill { from { transform: scaleX(0); } to { transform: scaleX(1); } }
        .bc-home { margin-top: 18px; text-align: center; }
        .bc-home a { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 999px; font-size: 12px; letter-spacing: 0.2px;
          border: 0.5px solid rgba(156,213,255,0.16); background: rgba(156,213,255,0.04); color: rgba(220,238,255,0.78); text-decoration: none; transition: all 0.15s ease; }
        .bc-home a:hover { border-color: rgba(156,213,255,0.36); background: rgba(156,213,255,0.09); color: rgba(220,238,255,0.95); }
        /* With room to spare, the neighbors stand clear of the front card so their titles can be read. */
        @media (min-width: 1280px) {
          .bc { --bc-shift: 90%; }
        }
        @media (max-width: 720px) {
          .bc { --bc-w: min(78vw, 340px); --bc-shift: 88%; --bc-tilt: 16deg; --bc-small: 0.86; }
          .bc-title { font-size: 23px; }
          .bc-sub { font-size: 15px; }
          .bc-body { padding: 16px 16px 18px; }
        }
      `}</style>

      <div
        className="bc-stage"
        onPointerDown={(e) => {
          swipe.current = { x: e.clientX, y: e.clientY };
          swiped.current = false;
        }}
        onPointerUp={(e) => {
          const from = swipe.current;
          swipe.current = null;
          if (!from) return;
          const dx = e.clientX - from.x;
          const dy = e.clientY - from.y;
          if (Math.abs(dx) < 44 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
          // A mouse swipe ends in a click, which must not open a post. A touch swipe has no click, so
          // the flag is also dropped shortly after and cannot swallow a later Enter.
          swiped.current = true;
          window.setTimeout(() => {
            swiped.current = false;
          }, 400);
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
