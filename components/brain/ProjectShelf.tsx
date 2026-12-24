"use client";

// The projects hub: a row of tall panels that scrolls sideways, beside a column of empty space
// with the page's heading at its foot. Each panel is a slice of the project's screenshot with its
// name across the middle. Pointing at a panel puts the whole screenshot and the description in
// the empty space; moving off the row clears it again. A panel is a link to the project.
// Without a mouse, tabbing to a panel or tapping it shows the same thing and keeps it there, and
// a second tap follows the link. /projects#<slug>, where a project's sub-dot on the brain leads,
// starts with that project shown. On a narrow screen the space sits above the row, and a shown
// project takes the heading's place.

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ICE, type ProjectItem } from "@/lib/brain";
import { useHash } from "./use-hash";

type Props = { items: ProjectItem[]; eyebrow: string; headline: string };

/** "getperch.xyz" from the project's link, for the line under its description. */
function hostOf(link?: string): string {
  if (!link) return "";
  try {
    return new URL(link).host.replace(/^www\./, "");
  } catch {
    return "";
  }
}

export default function ProjectShelf({ items, eyebrow, headline }: Props) {
  const hash = useHash();
  const [hovered, setHovered] = useState<number | null>(null); // under the mouse right now
  // Kept by a tap or the keyboard. It holds only for the #slug it was made under, so a new #slug
  // always shows its own project.
  const [pick, setPick] = useState<{ under: string; i: number } | null>(null);
  const [last, setLast] = useState(0); // what the space last showed, so it can fade out with its content
  const row = useRef<HTMLDivElement>(null);

  const linked = items.findIndex((p) => p.slug === hash);
  const kept = pick && pick.under === hash ? pick.i : linked >= 0 ? linked : null;
  const active = hovered ?? kept;
  const shown = items[active ?? last];
  const host = hostOf(shown?.link);

  // A mouse wheel only scrolls up and down, so over the row it moves the panels sideways. At either
  // end the wheel goes back to the page.
  useEffect(() => {
    const el = row.current;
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

  // A project reached by its #slug is brought to the middle of the row.
  useEffect(() => {
    const el = row.current;
    const panel = el?.children[linked] as HTMLElement | undefined;
    if (!el || !panel || linked < 0) return;
    el.scrollTo({ left: panel.offsetLeft - (el.clientWidth - panel.offsetWidth) / 2, behavior: "smooth" });
  }, [linked]);

  return (
    <div className="pj">
      <style>{`
        .pj { --pj-edge: 56px; --pj-side: clamp(380px, 36vw, 540px); --pj-w: clamp(190px, 16vw, 240px);
          display: grid; grid-template-columns: var(--pj-side) minmax(0, 1fr); height: max(460px, calc(100dvh - 168px)); }

        /* The empty space, with the heading at its foot. */
        .pj-side { display: flex; flex-direction: column; justify-content: space-between; gap: 32px; min-height: 0; padding: 14px 34px 26px var(--pj-edge); }
        .pj-detail { display: flex; flex-direction: column; min-height: 0; opacity: 0; transform: translateY(6px); transition: opacity 0.25s ease, transform 0.25s ease; pointer-events: none; }
        .pj-side[data-on="true"] .pj-detail { opacity: 1; transform: none; }
        .pj-swap { display: flex; flex-direction: column; gap: 16px; min-height: 0; animation: pj-in 0.3s ease; }
        @keyframes pj-in { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: none; } }
        /* The screenshot runs the full width of the space at its own shape. Where the space is too
           short for that, the photo gives up height and the screenshot is cut off at the foot. */
        .pj-photo { position: relative; flex: 0 1 auto; width: 100%; aspect-ratio: var(--pj-aspect, 16 / 9); min-height: 96px; overflow: hidden;
          background: #0a1222; border: 0.5px solid rgba(var(--accent-rgb),0.16); box-shadow: 0 20px 60px var(--shadow), inset 0 1px 0 rgba(220,238,255,0.05); }
        .pj-photo img { object-fit: cover; object-position: top; }
        .pj-words { flex: none; display: flex; flex-direction: column; align-items: flex-start; gap: 9px; min-width: 0; }
        .pj-name { align-self: stretch; display: flex; align-items: baseline; justify-content: space-between; gap: 10px;
          font-family: var(--font-serif); font-size: 30px; line-height: 1.1; letter-spacing: -0.3px; color: ${ICE.hi}; }
        .pj-name span { font-family: var(--font-sans); font-size: 15px; color: ${ICE.accent}; opacity: 0.6; }
        .pj-award { max-width: 100%; padding: 5px 10px; border-radius: 999px; background: light-dark(#fff7e6, rgba(8,14,28,0.78)); border: 0.5px solid rgba(220,200,140,0.45);
          color: light-dark(#805718, rgba(255,240,200,0.92)); font-size: 10.5px; letter-spacing: 0.3px; font-weight: 500; }
        .pj-desc { margin: 0; font-size: 14.5px; line-height: 1.6; color: var(--body); text-wrap: pretty; }
        .pj-host { font: 500 10.5px/1.2 ui-monospace, 'SF Mono', Menlo, monospace; letter-spacing: 1.2px; text-transform: uppercase; color: ${ICE.accent}; opacity: 0.7; }
        .pj-heading { transition: opacity 0.25s ease; }
        .pj-h1 { margin: 12px 0 0; font-family: var(--font-serif); font-weight: 400; font-size: clamp(40px, 4.2vw, 60px); line-height: 1.04;
          letter-spacing: -0.8px; color: ${ICE.hi}; text-wrap: balance; }

        /* The row of panels. */
        .pj-row { position: relative; display: flex; gap: 22px; min-width: 0; height: 100%; overflow-x: auto; overflow-y: hidden; padding: 14px var(--pj-edge) 26px 8px;
          overscroll-behavior-x: contain; scrollbar-width: thin; scrollbar-color: rgba(var(--accent-rgb),0.25) transparent;
          -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 10px, #000 calc(100% - 44px), transparent 100%);
          mask-image: linear-gradient(90deg, transparent 0, #000 10px, #000 calc(100% - 44px), transparent 100%); }
        .pj-row::after { content: ""; flex: 0 0 1px; } /* keeps the padding after the last panel */
        .pj-panel { position: relative; flex: 0 0 var(--pj-w); height: 100%; display: block; overflow: hidden;
          color: inherit; text-decoration: none; cursor: pointer; outline: none; background: #0a1222; border: 0.5px solid rgba(var(--accent-rgb),0.14);
          transition: border-color 0.3s ease, box-shadow 0.3s ease, filter 0.4s ease; }
        .pj-panel img { object-fit: cover; filter: saturate(0.9) brightness(0.82); transition: transform 0.7s cubic-bezier(0.22, 1, 0.36, 1), filter 0.4s ease; }
        .pj-panel::after { content: ""; position: absolute; inset: 0; pointer-events: none; transition: opacity 0.4s ease;
          background: linear-gradient(180deg, rgba(5,8,16,0.18) 0%, rgba(5,8,16,0.52) 42%, rgba(5,8,16,0.56) 64%, rgba(5,8,16,0.28) 100%); }
        .pj-panel[data-on="true"] { border-color: rgba(var(--accent-rgb),0.5);
          box-shadow: 0 0 0 1px rgba(var(--accent-rgb),0.22), 0 24px 60px var(--shadow), 0 0 40px rgba(var(--accent-rgb),0.12); }
        .pj-panel[data-on="true"] img { transform: scale(1.05); filter: none; }
        .pj-panel[data-on="true"]::after { opacity: 0.7; }
        .pj-panel:focus-visible { border-color: ${ICE.accent}; box-shadow: 0 0 0 2px rgba(var(--accent-rgb),0.5); }
        .pj-row[data-any="true"] .pj-panel:not([data-on="true"]) { filter: brightness(0.6) saturate(0.8); }
        .pj-label { position: absolute; left: 12px; right: 12px; top: 50%; transform: translateY(-50%); z-index: 1; display: flex; flex-direction: column; gap: 20px;
          text-align: center; text-shadow: 0 1px 16px rgba(0,0,0,0.7); text-wrap: balance; }
        .pj-label b { font-family: var(--font-serif); font-weight: 400; font-size: 26px; line-height: 1.1; letter-spacing: 0.1px; color: #fff; }
        .pj-label i { font-family: var(--font-serif); font-size: 15.5px; line-height: 1.3; color: rgba(255,255,255,0.88); }

        /* Narrow screens: the space sits above the row, and a shown project takes the heading's place. */
        @media (max-width: 860px) {
          .pj { --pj-edge: 18px; --pj-w: 150px; display: flex; flex-direction: column; height: max(480px, calc(100dvh - 168px)); }
          .pj-side { position: relative; flex: 0 0 172px; justify-content: flex-end; padding: 12px var(--pj-edge) 10px; }
          .pj-side[data-on="true"] .pj-heading { opacity: 0; }
          .pj-detail { position: absolute; inset: 10px var(--pj-edge) 6px; }
          .pj-swap { display: grid; grid-template-columns: 112px minmax(0, 1fr); gap: 12px; align-items: start; }
          .pj-photo { min-height: 0; max-height: 140px; }
          .pj-words { gap: 6px; }
          .pj-name { font-size: 21px; }
          .pj-award { display: none; }
          .pj-desc { font-size: 12.5px; line-height: 1.45; display: -webkit-box; -webkit-line-clamp: 5; -webkit-box-orient: vertical; overflow: hidden; }
          .pj-host { font-size: 9.5px; }
          .pj-row { flex: 1 1 auto; min-height: 0; gap: 12px; padding: 6px var(--pj-edge) 16px; }
          .pj-label b { font-size: 20px; }
          .pj-label i { font-size: 13.5px; }
        }
      `}</style>

      <div className="pj-side" data-on={active !== null}>
        <div className="pj-detail">
          {shown && (
            <div className="pj-swap" key={shown.slug}>
              <div className="pj-photo" style={shown.aspect ? ({ "--pj-aspect": shown.aspect } as React.CSSProperties) : undefined}>
                <Image src={shown.image} alt="" fill sizes="(max-width: 860px) 112px, 540px" />
              </div>
              <div className="pj-words">
                <div className="pj-name">
                  {shown.name}
                  {shown.link && <span>↗</span>}
                </div>
                {shown.award && <div className="pj-award">{shown.award}</div>}
                <p className="pj-desc">{shown.description}</p>
                {host && <div className="pj-host">{host}</div>}
              </div>
            </div>
          )}
        </div>
        <div className="pj-heading">
          <div className="hd-eyebrow">{eyebrow}</div>
          <h1 className="pj-h1">{headline}</h1>
        </div>
      </div>

      <div
        className="pj-row"
        ref={row}
        data-any={active !== null}
        onPointerLeave={(e) => {
          if (e.pointerType === "mouse") setHovered(null);
        }}
      >
        {items.map((project, i) => {
          const Panel: React.ElementType = project.link ? "a" : "div";
          const link = project.link ? { href: project.link, target: "_blank", rel: "noopener noreferrer" } : { tabIndex: 0 };
          const keep = () => {
            setPick({ under: hash, i });
            setLast(i);
          };
          return (
            <Panel
              key={project.slug}
              {...link}
              className="pj-panel"
              data-slug={project.slug}
              data-on={i === active}
              draggable={false}
              aria-label={`${project.name}. ${project.description}`}
              // Only a real mouse shows on hover. A tap also reports a hover first, and it is left to
              // the click so that the first tap shows the project and does not follow the link.
              onPointerEnter={(e: React.PointerEvent) => {
                if (e.pointerType !== "mouse") return;
                setHovered(i);
                setLast(i);
              }}
              onFocus={(e: React.FocusEvent<HTMLElement>) => {
                if (e.currentTarget.matches(":focus-visible")) keep();
              }}
              onClick={(e: React.MouseEvent) => {
                if (i === active) return;
                e.preventDefault();
                keep();
              }}
            >
              {/* The screenshot is scaled to the panel's height and the panel shows a slice of it, so the
                  image wanted is far wider than the panel. */}
              <Image
                src={project.image}
                alt=""
                fill
                draggable={false}
                sizes="(max-width: 860px) 600px, 900px"
                style={project.focus ? { objectPosition: project.focus } : undefined}
              />
              <span className="pj-label">
                <b>{project.name}</b>
                {project.award && <i>{project.award.replace(/^🏆\s*/, "")}</i>}
              </span>
            </Panel>
          );
        })}
      </div>
    </div>
  );
}
