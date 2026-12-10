"use client";

// The projects hub as a bookshelf. Every project is a narrow spine, a dimmed slice of its
// screenshot with the name running down it, side by side in one row that scrolls sideways.
// Pointing at a spine, tabbing to it or tapping it opens it into a full card: the whole
// screenshot, the name, any award and the description. One project is open at a time and it stays
// open until another is picked, so the row keeps its length and nothing jumps under the pointer.
// An open card is a link to the project; on a touch screen the first tap opens the card and the
// second follows the link. /projects#<slug>, where a project's sub-dot on the brain leads, starts
// with that project open.

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ICE, type ProjectItem } from "@/lib/brain";
import { useHash } from "./use-hash";

export default function ProjectShelf({ items }: { items: ProjectItem[] }) {
  const hash = useHash();
  // The project the visitor last opened. It holds only for the #slug it was made under, so a new
  // #slug always opens its own project.
  const [pick, setPick] = useState<{ under: string; i: number } | null>(null);
  const shelf = useRef<HTMLDivElement>(null);

  const linked = items.findIndex((p) => p.slug === hash);
  const open = pick && pick.under === hash ? pick.i : Math.max(linked, 0);
  const show = (i: number) => setPick({ under: hash, i });

  // A mouse wheel only scrolls up and down, so over the shelf it moves the row sideways. At either
  // end the wheel goes back to the page.
  useEffect(() => {
    const el = shelf.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return; // a pinch, or already sideways
      const room = el.scrollWidth - el.clientWidth;
      const to = Math.max(0, Math.min(room, el.scrollLeft + e.deltaY * (e.deltaMode === 1 ? 32 : 1)));
      if (room <= 0 || to === el.scrollLeft) return;
      e.preventDefault();
      el.scrollLeft = to;
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  /** Once a card has finished opening, bring the part of it that is off the edge into view. */
  const reveal = (card: HTMLElement) => {
    const el = shelf.current;
    if (!el) return;
    const edge = parseFloat(getComputedStyle(el).paddingLeft) || 0;
    const left = card.offsetLeft - edge;
    const right = card.offsetLeft + card.offsetWidth + edge;
    if (left < el.scrollLeft) el.scrollTo({ left, behavior: "smooth" });
    else if (right > el.scrollLeft + el.clientWidth) el.scrollTo({ left: right - el.clientWidth, behavior: "smooth" });
  };

  return (
    <div className="pj">
      <style>{`
        .pj { --pj-spine: 84px; --pj-open: min(560px, calc(100vw - 150px)); --pj-edge: 56px;
              --pj-h: clamp(340px, calc(100dvh - 352px), 600px); }
        .pj-shelf { display: flex; gap: 10px; height: var(--pj-h); overflow-x: auto; overflow-y: hidden;
          padding: 6px var(--pj-edge) 18px; overscroll-behavior-x: contain;
          scrollbar-width: thin; scrollbar-color: rgba(156,213,255,0.25) transparent;
          -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 40px, #000 calc(100% - 40px), transparent 100%);
          mask-image: linear-gradient(90deg, transparent 0, #000 40px, #000 calc(100% - 40px), transparent 100%); }
        .pj-shelf::after { content: ""; flex: 0 0 1px; } /* keeps the padding after the last spine */
        .pj-card { position: relative; flex: 0 0 var(--pj-spine); height: 100%; display: flex; flex-direction: column; overflow: hidden;
          border-radius: 14px; text-decoration: none; color: inherit; cursor: pointer; outline: none;
          background: #0b1324; border: 0.5px solid rgba(156,213,255,0.16);
          box-shadow: 0 16px 40px rgba(0,0,0,0.4), inset 0 1px 0 rgba(220,238,255,0.05);
          transition: flex-basis 0.55s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.3s ease, box-shadow 0.3s ease; }
        .pj-card[data-open="true"] { flex-basis: var(--pj-open); border-color: rgba(156,213,255,0.36);
          box-shadow: 0 24px 70px rgba(0,0,0,0.5), 0 0 40px rgba(156,213,255,0.1), inset 0 1px 0 rgba(220,238,255,0.07); }
        .pj-card:focus-visible { border-color: ${ICE.accent}; box-shadow: 0 0 0 2px rgba(156,213,255,0.5), 0 16px 40px rgba(0,0,0,0.4); }
        .pj-shot { position: relative; flex: 1 1 auto; min-height: 0; overflow: hidden; background: #0a1222; }
        .pj-shot img { object-fit: cover; filter: saturate(0.55) brightness(0.5); transition: filter 0.5s ease; }
        .pj-card:hover .pj-shot img { filter: saturate(0.75) brightness(0.65); }
        .pj-card[data-open="true"] .pj-shot img { filter: none; }
        .pj-spine { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; gap: 12px; padding: 16px 0;
          background: linear-gradient(180deg, rgba(8,14,28,0.74) 0%, rgba(8,14,28,0.5) 55%, rgba(8,14,28,0.72) 100%);
          transition: opacity 0.3s ease; pointer-events: none; }
        .pj-card[data-open="true"] .pj-spine { opacity: 0; }
        .pj-no { font: 500 10px/1 ui-monospace, 'SF Mono', Menlo, monospace; letter-spacing: 1.2px; color: ${ICE.accent}; opacity: 0.75; }
        .pj-name { writing-mode: vertical-rl; flex: 1 1 auto; min-height: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis;
          font-family: var(--font-serif); font-size: 22px; letter-spacing: 0.3px; color: ${ICE.hi}; text-shadow: 0 1px 12px rgba(0,0,0,0.7); }
        .pj-won { font-size: 14px; line-height: 1; }
        .pj-award { position: absolute; top: 10px; left: 10px; max-width: calc(var(--pj-open) - 20px); padding: 5px 10px; border-radius: 999px;
          background: rgba(8,14,28,0.78); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
          border: 0.5px solid rgba(220,200,140,0.45); color: rgba(255,240,200,0.92); font-size: 10.5px; letter-spacing: 0.3px; font-weight: 500;
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis; opacity: 0; transition: opacity 0.3s ease; }
        .pj-card[data-open="true"] .pj-award { opacity: 1; transition-delay: 0.2s; }
        /* The text below the screenshot: no height while the card is a spine, its own height once open.
           Its width is the open card's, so the words never rewrap while the card is moving. */
        .pj-info { display: grid; grid-template-rows: 0fr; transition: grid-template-rows 0.55s cubic-bezier(0.22, 1, 0.36, 1); }
        .pj-card[data-open="true"] .pj-info { grid-template-rows: 1fr; }
        .pj-info > div { min-height: 0; overflow: hidden; }
        .pj-text { width: var(--pj-open); padding: 16px 18px 18px; display: flex; flex-direction: column; gap: 8px; opacity: 0; transition: opacity 0.25s ease; }
        .pj-card[data-open="true"] .pj-text { opacity: 1; transition: opacity 0.4s ease 0.15s; }
        .pj-title { display: flex; align-items: baseline; justify-content: space-between; gap: 8px;
          font-family: var(--font-serif); font-size: 24px; font-weight: 400; letter-spacing: -0.2px; color: ${ICE.hi}; }
        .pj-title span { color: ${ICE.accent}; opacity: 0.6; font-size: 14px; font-family: var(--font-sans); }
        .pj-desc { margin: 0; font-size: 13.5px; line-height: 1.55; color: rgba(220,238,255,0.7); text-wrap: pretty; }
        @media (max-width: 720px) {
          .pj { --pj-spine: 58px; --pj-open: min(78vw, 420px); --pj-edge: 18px; --pj-h: clamp(340px, calc(100dvh - 318px), 520px); }
          .pj-shelf { gap: 8px; }
          .pj-name { font-size: 19px; }
          .pj-title { font-size: 21px; }
          .pj-text { padding: 14px 14px 16px; }
        }
      `}</style>

      <div className="pj-shelf" ref={shelf}>
        {items.map((project, i) => {
          const isOpen = i === open;
          const Card: React.ElementType = project.link ? "a" : "div";
          const link = project.link ? { href: project.link, target: "_blank", rel: "noopener noreferrer" } : { tabIndex: 0 };
          return (
            <Card
              key={project.slug}
              {...link}
              className="pj-card"
              data-slug={project.slug}
              data-open={isOpen}
              draggable={false}
              // Only a real mouse opens on hover. A tap also reports a hover first, and it is left to
              // the click so that the first tap opens the card and does not follow the link.
              onPointerEnter={(e: React.PointerEvent) => {
                if (e.pointerType === "mouse") show(i);
              }}
              onFocus={(e: React.FocusEvent<HTMLElement>) => {
                if (e.currentTarget.matches(":focus-visible")) show(i);
              }}
              onClick={(e: React.MouseEvent) => {
                if (isOpen) return;
                e.preventDefault();
                show(i);
              }}
              onTransitionEnd={(e: React.TransitionEvent<HTMLElement>) => {
                if (isOpen && e.target === e.currentTarget && e.propertyName === "flex-basis") reveal(e.currentTarget);
              }}
            >
              <div className="pj-shot">
                <Image src={project.image} alt="" fill draggable={false} sizes="(max-width: 720px) 78vw, 560px" />
                {project.award && <div className="pj-award">{project.award}</div>}
              </div>
              <div className="pj-spine" aria-hidden>
                <span className="pj-no">{String(i + 1).padStart(2, "0")}</span>
                <span className="pj-name">{project.name}</span>
                {project.award && <span className="pj-won">🏆</span>}
              </div>
              <div className="pj-info">
                <div>
                  <div className="pj-text">
                    <div className="pj-title">
                      {project.name}
                      {project.link && <span>↗</span>}
                    </div>
                    <p className="pj-desc">{project.description}</p>
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
