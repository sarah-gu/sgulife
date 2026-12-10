"use client";

// The experience hub: one timeline that scrolls sideways, the present at the left and each year
// further back a column to the right, so it reads most recent first. Every stretch of a role is a
// bar on one track, named above or below it, and a role returned to shows up once per stretch.
// The schools run as long bars under the track. Pointing at a stretch, tapping it or tabbing to
// it shows that role under the timeline, and it stays shown. /experience#<slug>, where a role's
// sub-dot on the brain leads, starts with that role shown and in view.

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ICE, type ExperienceItem, type SchoolDetail } from "@/lib/brain";
import { useHash } from "./use-hash";

type Props = { items: ExperienceItem[]; schools: SchoolDetail[]; asOf: string; eyebrow: string; headline: string };
type Side = "above" | "below";

const YEAR_WIDTH = 280; // pixels a year takes
const BAR_TOP = 156; // where the track runs, from the top of the timeline
const BAR_HEIGHT = 12;
const SCHOOL_TOP = 282;
const SCHOOL_HEIGHT = 46;
const HEIGHT = SCHOOL_TOP + SCHOOL_HEIGHT + 14;

/** A month as a count of years: "2023-06" is the start of June 2023, 2023 + 5/12. */
function monthStart(month: string): number {
  const [year, m] = month.split("-").map(Number);
  return year + (m - 1) / 12;
}

/** Roughly how wide a stretch's name runs, to keep two on the same side from overlapping. */
function nameWidth(company: string, role: string, when: string): number {
  return Math.max(38 + company.length * 10.4, role.length * 7.8, when.length * 7.2) + 26;
}

/**
 * Which side of the track each name goes on, given where each starts and how wide it runs, in
 * order from the left. They alternate, and one that would run into the last name on its side
 * takes the other side when there is room there.
 */
function sides(names: { left: number; width: number }[]): Side[] {
  const free: Record<Side, number> = { above: -Infinity, below: -Infinity };
  let next: Side = "above";
  return names.map(({ left, width }) => {
    const other: Side = next === "above" ? "below" : "above";
    const side = left < free[next] && left >= free[other] ? other : next;
    free[side] = left + width;
    next = side === "above" ? "below" : "above";
    return side;
  });
}

function Logo({ item, size }: { item: ExperienceItem; size: number }) {
  return (
    <span className="xt-logo" style={{ width: size, height: size, fontSize: size * 0.62 }}>
      {item.logo ? <Image src={item.logo} alt="" fill sizes={`${size}px`} /> : item.company.charAt(0)}
    </span>
  );
}

export default function ExperienceTimeline({ items, schools, asOf, eyebrow, headline }: Props) {
  const hash = useHash();
  // The role last pointed at, tapped or tabbed to. It holds only for the #slug it was made under,
  // so a new #slug always shows its own role.
  const [pick, setPick] = useState<{ under: string; i: number } | null>(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  const scroller = useRef<HTMLDivElement>(null);
  const scrolledAt = useRef(0); // when the timeline last moved

  const linked = items.findIndex((item) => item.slug === hash);
  const active = pick && pick.under === hash ? pick.i : linked >= 0 ? linked : 0;
  const shown = items[active];

  // "Now" is the middle of the month the page was built in, at the left edge. The timeline runs
  // back to the start of the year its earliest bar begins in.
  const now = monthStart(asOf) + 0.5 / 12;
  const x = (t: number) => (now - t) * YEAR_WIDTH;

  const stretches = items
    .flatMap((item, i) =>
      item.spans.map((span) => ({
        i,
        item,
        role: span.role ?? item.role,
        when: span.label,
        open: !span.to,
        start: monthStart(span.from),
        end: span.to ? monthStart(span.to) + 1 / 12 : now,
      })),
    )
    .sort((a, b) => b.end - a.end);

  const side = sides(stretches.map((s) => ({ left: x(s.end), width: nameWidth(s.item.company, s.role, s.when) })));
  const placed = stretches.map((s, k) => ({ ...s, left: x(s.end), width: x(s.start) - x(s.end), side: side[k] }));

  const bars = schools.map((s) => ({ ...s, start: monthStart(s.from), end: monthStart(s.to) + 1 / 12 }));
  const firstYear = Math.floor(Math.min(...stretches.map((s) => s.start), ...bars.map((b) => b.start)));
  const width = x(firstYear);
  const years = Array.from({ length: Math.floor(now) - firstYear + 1 }, (_, k) => Math.floor(now) - k);

  const track = () => {
    scrolledAt.current = performance.now();
    const el = scroller.current;
    if (el) setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft > el.scrollWidth - el.clientWidth - 8 });
  };

  // A mouse wheel only scrolls up and down, so over the timeline it moves through the years. At
  // either end the wheel goes back to the page.
  useEffect(() => {
    const el = scroller.current;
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

  // A role reached by its #slug is brought into view.
  useEffect(() => {
    const el = scroller.current;
    const name = el?.querySelector<HTMLElement>(`[data-role="${linked}"]`);
    if (!el || !name || linked < 0) return;
    el.scrollTo({ left: Math.max(0, name.offsetLeft - el.clientWidth * 0.3), behavior: "smooth" });
  }, [linked]);

  const step = (dir: 1 | -1) => {
    const el = scroller.current;
    el?.scrollBy({ left: dir * el.clientWidth * 0.7, behavior: "smooth" });
  };

  return (
    <div className="xt">
      <style>{`
        .xt { --xt-edge: 56px; padding: 16px 0 40px; }
        .xt-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 24px; padding: 0 var(--xt-edge) 26px; }
        .xt-h1 { margin: 14px 0 0; font-family: var(--font-serif); font-weight: 400; font-size: clamp(38px, 4.2vw, 60px); line-height: 1.04;
          letter-spacing: -0.8px; color: ${ICE.hi}; }
        .xt-steps { display: flex; gap: 8px; padding-bottom: 6px; }
        .xt-step { width: 38px; height: 38px; border-radius: 50%; border: 0.5px solid rgba(156,213,255,0.3); background: rgba(8,14,28,0.6);
          color: ${ICE.hi}; font: inherit; font-size: 15px; cursor: pointer; transition: border-color 0.2s ease, opacity 0.2s ease; }
        .xt-step:hover { border-color: rgba(156,213,255,0.7); }
        .xt-step:focus-visible { outline: none; box-shadow: 0 0 0 2px rgba(156,213,255,0.5); }
        .xt-step:disabled { opacity: 0.3; cursor: default; border-color: rgba(156,213,255,0.3); }

        .xt-scroll { display: flex; overflow-x: auto; overflow-y: hidden; padding: 0 0 16px var(--xt-edge); overscroll-behavior-x: contain;
          scrollbar-width: thin; scrollbar-color: rgba(156,213,255,0.25) transparent;
          -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 24px, #000 calc(100% - 56px), transparent 100%);
          mask-image: linear-gradient(90deg, transparent 0, #000 24px, #000 calc(100% - 56px), transparent 100%); }
        .xt-scroll::after { content: ""; flex: 0 0 var(--xt-edge); } /* keeps the space after the last year */
        .xt-chart { position: relative; flex: none; }

        /* A year is a column with its number at the top, and every other one is tinted. */
        .xt-year { position: absolute; top: 0; bottom: 0; border-left: 0.5px solid rgba(156,213,255,0.2); }
        .xt-year:nth-child(even) { background: rgba(156,213,255,0.035); }
        .xt-year span { position: absolute; left: 14px; top: 6px; font-family: var(--font-serif); font-weight: 300; font-size: 46px; line-height: 1;
          letter-spacing: -0.5px; color: rgba(190,220,255,0.5); }

        .xt-bar { position: absolute; top: ${BAR_TOP}px; height: ${BAR_HEIGHT}px; background: rgba(156,213,255,0.5); cursor: pointer;
          transition: background 0.25s ease, box-shadow 0.25s ease; }
        .xt-bar::before { content: ""; position: absolute; inset: -8px 0; } /* easier to point at than a thin bar */
        .xt-bar[data-on="true"] { background: #dcf0ff; box-shadow: 0 0 18px rgba(156,213,255,0.75), 0 0 3px rgba(220,238,255,0.9); }
        /* The role still going starts from a lit point at "now". */
        .xt-now { position: absolute; left: -5px; top: 50%; width: 12px; height: 12px; margin-top: -6px; border-radius: 50%; background: #fff;
          box-shadow: 0 0 10px 2px rgba(156,213,255,0.9); animation: xt-pulse 2.6s ease-in-out infinite; }
        @keyframes xt-pulse { 0%, 100% { box-shadow: 0 0 8px 1px rgba(156,213,255,0.7); } 50% { box-shadow: 0 0 18px 6px rgba(156,213,255,0.95); } }

        /* A stretch's name starts at the end of its bar nearest the present. */
        .xt-name { position: absolute; display: flex; flex-direction: column; align-items: flex-start; gap: 5px; margin: 0; padding: 0; border: 0;
          background: none; color: inherit; font: inherit; text-align: left; white-space: nowrap; cursor: pointer; outline: none; }
        .xt-name[data-side="above"] { bottom: ${HEIGHT - BAR_TOP + 12}px; }
        .xt-name[data-side="below"] { top: ${BAR_TOP + BAR_HEIGHT + 12}px; }
        .xt-name:focus-visible { box-shadow: 0 0 0 1px ${ICE.accent}, 0 0 0 6px rgba(5,8,16,0.6); }
        .xt-co { display: flex; align-items: center; gap: 10px; font-family: var(--font-serif); font-size: 26px; line-height: 1.1;
          letter-spacing: -0.1px; color: rgba(230,244,255,0.86); transition: color 0.25s ease; }
        .xt-name[data-on="true"] .xt-co { color: #fff; }
        .xt-role { font-size: 14px; line-height: 1.25; color: rgba(220,238,255,0.8); }
        .xt-when { font-size: 13px; line-height: 1.25; color: ${ICE.accent}; opacity: 0.85; }
        .xt-logo { position: relative; flex: none; display: grid; place-items: center; overflow: hidden; background: #0f1b33;
          border: 0.5px solid ${ICE.hairline}; font-family: var(--font-serif); line-height: 1; color: ${ICE.hi}; }
        .xt-logo img { object-fit: cover; }

        /* A school's name stays in view for as long as its bar does. */
        .xt-school { position: absolute; top: ${SCHOOL_TOP}px; height: ${SCHOOL_HEIGHT}px; display: flex; align-items: center;
          background: rgba(156,213,255,0.1); border: 0.5px solid rgba(156,213,255,0.3); }
        .xt-school div { position: sticky; left: var(--xt-edge); display: flex; align-items: baseline; gap: 12px; padding: 0 16px; white-space: nowrap; }
        .xt-school b { font-family: var(--font-serif); font-weight: 400; font-size: 21px; color: ${ICE.hi}; }
        .xt-school span { font-size: 13px; color: rgba(220,238,255,0.72); }

        /* The role shown. */
        .xt-detail { display: grid; grid-template-columns: minmax(0, 400px) minmax(0, 1fr); gap: 48px; align-items: start; min-height: 150px;
          margin-top: 22px; padding: 0 var(--xt-edge); animation: xt-in 0.3s ease; }
        @keyframes xt-in { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: none; } }
        .xt-who { display: flex; align-items: flex-start; gap: 18px; min-width: 0; }
        .xt-title { font-family: var(--font-serif); font-size: 34px; line-height: 1.08; letter-spacing: -0.3px; color: ${ICE.hi}; }
        .xt-sub { margin-top: 8px; font-size: 15px; line-height: 1.45; color: rgba(220,238,255,0.88); }
        .xt-sub span { color: rgba(220,238,255,0.6); }
        .xt-dates { margin-top: 10px; font: 500 11px/1.4 ui-monospace, 'SF Mono', Menlo, monospace; letter-spacing: 1.2px; text-transform: uppercase;
          color: ${ICE.accent}; opacity: 0.8; }
        .xt-text { margin: 6px 0 0; max-width: 68ch; font-size: 16px; line-height: 1.65; color: rgba(220,238,255,0.84); text-wrap: pretty; }

        @media (max-width: 860px) {
          .xt { --xt-edge: 18px; padding-top: 10px; }
          .xt-head { padding-bottom: 18px; }
          .xt-co { font-size: 23px; }
          .xt-detail { grid-template-columns: minmax(0, 1fr); gap: 16px; }
          .xt-title { font-size: 28px; }
          .xt-text { font-size: 15px; }
        }
        @media (prefers-reduced-motion: reduce) {
          .xt-now, .xt-detail { animation: none; }
        }
      `}</style>

      <div className="xt-head">
        <div>
          <div className="hd-eyebrow">{eyebrow}</div>
          <h1 className="xt-h1">{headline}</h1>
        </div>
        <div className="xt-steps">
          <button type="button" className="xt-step" aria-label="Later years" disabled={edge.start} onClick={() => step(-1)}>
            ←
          </button>
          <button type="button" className="xt-step" aria-label="Earlier years" disabled={edge.end} onClick={() => step(1)}>
            →
          </button>
        </div>
      </div>

      <div className="xt-scroll" ref={scroller} onScroll={track} role="group" aria-label="Timeline of roles, most recent first">
        <div className="xt-chart" style={{ width, height: HEIGHT }}>
          {years.map((year) => {
            const left = x(Math.min(now, year + 1));
            return (
              <div key={year} className="xt-year" aria-hidden="true" style={{ left, width: x(year) - left }}>
                <span>{year}</span>
              </div>
            );
          })}

          {bars.map((school) => (
            <div key={school.name} className="xt-school" style={{ left: x(school.end), width: x(school.start) - x(school.end) }}>
              <div>
                <b>{school.name}</b>
                <span>{[school.note, school.label].filter(Boolean).join(" · ")}</span>
              </div>
            </div>
          ))}

          {placed.map((s) => {
            const choose = () => setPick({ under: hash, i: s.i });
            // Only a real mouse chooses by pointing. A tap reports a hover first, and it is left to the
            // click. A name that slides under a still pointer while the timeline scrolls is not chosen.
            const point = (e: React.PointerEvent) => {
              if (e.pointerType === "mouse" && performance.now() - scrolledAt.current > 300) choose();
            };
            const key = `${s.item.slug}-${s.start}`;
            return [
              <span
                key={`${key}-bar`}
                className="xt-bar"
                aria-hidden="true"
                data-on={s.i === active}
                style={{ left: s.left, width: s.width }}
                onPointerEnter={point}
                onClick={choose}
              >
                {s.open && <span className="xt-now" />}
              </span>,
              <button
                key={`${key}-name`}
                type="button"
                className="xt-name"
                data-side={s.side}
                data-role={s.i}
                data-on={s.i === active}
                style={{ left: s.left }}
                aria-pressed={s.i === active}
                onPointerEnter={point}
                onFocus={(e) => {
                  if (e.currentTarget.matches(":focus-visible")) choose();
                }}
                onClick={choose}
              >
                <span className="xt-co">
                  <Logo item={s.item} size={28} />
                  {s.item.company}
                </span>
                <span className="xt-role">{s.role}</span>
                <span className="xt-when">{s.when}</span>
              </button>,
            ];
          })}
        </div>
      </div>

      <div className="xt-detail" key={shown.slug} aria-live="polite">
        <div className="xt-who">
          <Logo item={shown} size={64} />
          <div style={{ minWidth: 0 }}>
            <div className="xt-title">{shown.company}</div>
            <div className="xt-sub">
              {shown.role}
              {shown.blurb && <span> · {shown.blurb}</span>}
            </div>
            <div className="xt-dates">{shown.dates}</div>
          </div>
        </div>
        <p className="xt-text">{shown.details}</p>
      </div>
    </div>
  );
}
