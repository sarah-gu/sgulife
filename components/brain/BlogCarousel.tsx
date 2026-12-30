"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { postDay, type BlogPost } from "@/lib/brain";
import { Arrow } from "./DetailLayout";
import { useHash } from "./use-hash";
import styles from "./BlogCarousel.module.css";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function subscribeMotion(onChange: () => void) {
  const mq = window.matchMedia(REDUCED_MOTION);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

export default function BlogCarousel({ posts }: { posts: BlogPost[] }) {
  const hash = useHash();
  const motionOk = useSyncExternalStore(subscribeMotion, () => !window.matchMedia(REDUCED_MOTION).matches, () => false);
  const [pick, setPick] = useState<{ under: string; i: number; rotate: boolean } | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const index = useRef<HTMLDivElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const drag = useRef<{ x: number; y: number; t: number; axis: "x" | "y" | null; dx: number } | null>(null);

  // Following a brain link always opens the requested essay and leaves it in place.
  const n = posts.length;
  const linked = posts.findIndex((post) => post.slug === hash);
  const picked = pick?.under === hash ? pick : null;
  const active = picked?.i ?? Math.max(0, linked);
  const auto = motionOk && n > 1 && (picked?.rotate ?? linked < 0);
  const show = (i: number, rotate = false) => setPick({ under: hash, i: (i + n) % n, rotate });
  const turn = (by: number) => show(active + by);

  // A longer list scrolls horizontally. Keep the selected title in view without moving the page.
  useEffect(() => {
    const strip = index.current;
    const item = strip?.children[active] as HTMLElement | undefined;
    if (!strip || !item || strip.scrollWidth <= strip.clientWidth) return;
    strip.scrollTo({
      left: item.offsetLeft - (strip.clientWidth - item.offsetWidth) / 2,
      behavior: motionOk ? "smooth" : "instant",
    });
  }, [active, motionOk]);

  // The feature follows a finger that sets off sideways. The listener is added by hand because it has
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
      el.style.setProperty("--drag", `${Math.max(-reach, Math.min(reach, dx))}px`);
    };
    el.addEventListener("touchmove", onMove, { passive: false });
    return () => el.removeEventListener("touchmove", onMove);
  }, []);

  // The finger lifts: advance if it was dragged far or flicked.
  const release = (at: number | null) => {
    const d = drag.current;
    drag.current = null;
    const el = stage.current;
    if (el) {
      delete el.dataset.dragging;
      el.style.removeProperty("--drag");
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
    <section
      className={styles.carousel}
      aria-roledescription="carousel"
      aria-label="Blog posts"
      onKeyDown={(e) => {
        if (n < 2 || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
        if (e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        const to = (active + (e.key === "ArrowRight" ? 1 : -1) + n) % n;
        show(to);
        for (const group of [stage.current, index.current]) {
          if (group?.contains(e.target as Node)) {
            (group.children[to] as HTMLElement).focus({ preventScroll: true });
          }
        }
      }}
    >
      <div
        className={styles.stage}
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
        {posts.map((post, i) => (
          <a
            key={post.slug}
            href={post.url}
            className={styles.card}
            data-active={i === active}
            aria-hidden={i !== active}
            tabIndex={i === active ? 0 : -1}
            target="_blank"
            rel="noopener noreferrer"
            draggable={false}
            onClick={(e) => {
              if (swiped.current) {
                swiped.current = false;
                e.preventDefault();
              }
            }}
          >
            {post.image && (
              <div className={styles.cover}>
                <Image
                  src={post.image}
                  alt=""
                  fill
                  priority={i === 0 || i === linked}
                  draggable={false}
                  sizes="(max-width: 760px) 100vw, (max-width: 1350px) 48vw, 640px"
                />
              </div>
            )}
            <div className={styles.body}>
              <div className={styles.meta}>
                <time dateTime={post.date}>{postDay(post.date)}</time>
                <span>·</span> {post.minutes} min read
              </div>
              <h2>{post.title}</h2>
              {post.subtitle && <p className={styles.subtitle}>{post.subtitle}</p>}
              <p className={styles.excerpt}>{post.excerpt}</p>
              <span className={`hd-link ${styles.read}`}>Read on Substack <Arrow direction="out" /></span>
            </div>
          </a>
        ))}
      </div>

      {n > 1 && (
        <>
          <div className={`hd-controls ${styles.controls}`}>
            {motionOk && (
              <button
                type="button"
                className={styles.toggle}
                onClick={() => show(active, !auto)}
                aria-label={auto ? "Pause slideshow" : "Play slideshow"}
              >
                <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="currentColor">
                  {auto ? <path d="M4 3h2.5v10H4zm5.5 0H12v10H9.5z" /> : <path d="M4 2v12l10-6z" />}
                </svg>
              </button>
            )}
            <button type="button" aria-label="Previous post" onClick={() => turn(-1)}><Arrow direction="left" /></button>
            <button type="button" aria-label="Next post" onClick={() => turn(1)}><Arrow /></button>
            <span className="sr-only" aria-live={auto ? "off" : "polite"}>
              {posts[active].title}, {active + 1} of {n}
            </span>
          </div>

          <div ref={index} className={styles.index} role="group" aria-label="Choose a post">
            {posts.map((post, i) => (
              <button key={post.slug} type="button" aria-current={i === active} title={post.title} onClick={() => show(i)}>
                {auto && i === active && (
                  <span
                    className={styles.progress}
                    onAnimationEnd={() => show(active + 1, true)}
                  />
                )}
                {post.image && (
                  <Image src={post.image} width={160} height={120} sizes="(max-width: 959px) 18vw, 64px" alt="" />
                )}
                <span className={styles.indexTitle}>{post.title}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
