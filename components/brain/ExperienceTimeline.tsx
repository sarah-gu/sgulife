"use client";

// The experience hub: the roles on a timeline that reads most recent first. The present is at
// the left and the years run back to the right. Each role has a lane, newest at the bottom, so
// they step up from the current one at the bottom left to the first at the top right. A role's
// bars sit where it ran, and a role returned to has more than one. Each school is a faint band
// behind the lanes with its name at the foot. Pointing at a lane, tapping it or tabbing to it
// shows that role under the chart, and it stays shown. /experience#<slug>, where a role's sub-dot
// on the brain leads, starts with that role shown.
// The page's heading sits in the empty top left of the chart. On a narrow screen the chart keeps
// its width and scrolls sideways, and the heading goes with it.

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ICE, type ExperienceItem, type SchoolDetail } from "@/lib/brain";
import { useHash } from "./use-hash";

type Props = { items: ExperienceItem[]; schools: SchoolDetail[]; asOf: string; eyebrow: string; headline: string };

const AXIS_HEIGHT = 38;
const SCHOOL_ROW = 34; // the strip above the axis where the schools are named

/** A month as a count of years: "2023-06" is the start of June 2023, 2023 + 5/12. */
function monthStart(month: string): number {
  const [year, m] = month.split("-").map(Number);
  return year + (m - 1) / 12;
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
  // The lane last pointed at, tapped or tabbed to. It holds only for the #slug it was made under,
  // so a new #slug always shows its own role.
  const [pick, setPick] = useState<{ under: string; i: number } | null>(null);
  const scroller = useRef<HTMLDivElement>(null);

  const linked = items.findIndex((item) => item.slug === hash);
  const active = pick && pick.under === hash ? pick.i : linked >= 0 ? linked : 0;
  const shown = items[active];

  // "Now" is the middle of the month the page was built in, at the left edge. The axis runs back
  // to the start of the year the earliest bar begins in.
  const now = monthStart(asOf) + 0.5 / 12;
  const range = (from: string, to?: string) => ({
    start: monthStart(from),
    end: to ? monthStart(to) + 1 / 12 : now,
    open: !to,
  });
  // A lane's bars, most recent first.
  const lanes = items.map((item) =>
    item.spans.map((span) => ({ ...range(span.from, span.to), when: span.label })).sort((a, b) => b.end - a.end),
  );
  const bands = schools.map((school) => ({ ...school, ...range(school.from, school.to) }));
  const axisStart = Math.floor(Math.min(...lanes.flat().map((r) => r.start), ...bands.map((b) => b.start)));
  const at = (t: number) => ((now - t) / (now - axisStart)) * 100; // percent from the left, where now is
  const years = Array.from({ length: Math.floor(now) - axisStart + 1 }, (_, k) => Math.floor(now) - k);

  // Lanes count down from the top, so the newest role is in the last one.
  const rowOf = (i: number) => items.length - 1 - i;
  // A school's band rises from the axis to the highest lane with a bar inside its years. A summer
  // that ends the month the school starts is not inside them.
  const bandTop = (band: (typeof bands)[number]) => {
    const inside = lanes.map((lane) => lane.some((r) => r.start < band.end - 0.01 && r.end > band.start + 0.01));
    return inside.includes(true) ? rowOf(inside.lastIndexOf(true)) : items.length - 1;
  };

  // A role reached by its #slug is brought into view on a screen where the chart scrolls.
  useEffect(() => {
    const el = scroller.current;
    const lane = el?.querySelector<HTMLElement>(`[data-lane="${linked}"]`);
    const bar = lane?.querySelector<HTMLElement>(".xt-bar");
    if (!el || !lane || !bar || linked < 0) return;
    el.scrollTo({ left: Math.max(0, lane.offsetLeft + bar.offsetLeft - el.clientWidth * 0.3), behavior: "smooth" });
  }, [linked]);

  return (
    <div className="xt">
      <style>{`
        /* The lanes spread out on a taller screen, so the chart and the role under it fill the page. */
        .xt { --xt-edge: 56px; --xt-lane: clamp(44px, 5.6vh, 60px); --xt-h1: clamp(40px, 4.2vw, 60px); position: relative;
          padding: 16px var(--xt-edge) 40px; }

        .xt-chart { position: relative; }

        /* The heading, in the empty top left of the chart. */
        .xt-heading { position: absolute; left: 0; top: 0; z-index: 2; pointer-events: none; }
        .xt-h1 { margin: 12px 0 0; font-family: var(--font-serif); font-weight: 400; font-size: var(--xt-h1); line-height: 1.04;
          letter-spacing: -0.8px; white-space: nowrap; color: ${ICE.hi}; }

        /* A faint line where each year turns, cut away behind the heading. */
        .xt-grid { --cut-w: calc(var(--xt-h1) * 4.3); --cut-h: calc(var(--xt-h1) * 1.04 + 46px); position: absolute;
          inset: 0 0 ${AXIS_HEIGHT}px 0; pointer-events: none;
          clip-path: polygon(var(--cut-w) 0, 100% 0, 100% 100%, 0 100%, 0 var(--cut-h), var(--cut-w) var(--cut-h)); }
        .xt-grid i { position: absolute; top: 0; bottom: 0; border-left: 0.5px solid rgba(156,213,255,0.09); }

        .xt-lane { position: absolute; left: 0; right: 0; height: var(--xt-lane); }

        /* A lane's name starts over its most recent bar, or ends at its earliest when that is too near the right edge. */
        .xt-label { position: absolute; top: 2px; display: inline-flex; align-items: center; gap: 9px; margin: 0; padding: 2px 0; border: 0;
          background: none; color: inherit; font: inherit; white-space: nowrap; cursor: pointer; outline: none; }
        .xt-logo { position: relative; flex: none; display: grid; place-items: center; overflow: hidden; background: #0f1b33;
          border: 0.5px solid ${ICE.hairline}; font-family: var(--font-serif); line-height: 1; color: ${ICE.hi}; }
        .xt-logo img { object-fit: cover; }
        .xt-co { font-family: var(--font-serif); font-size: 21px; line-height: 1; letter-spacing: 0.1px; color: rgba(230,244,255,0.84);
          transition: color 0.25s ease; }
        .xt-role { font-size: 13px; letter-spacing: 0.1px; color: rgba(190,220,255,0.66); transition: color 0.25s ease; }
        .xt-lane[data-on="true"] .xt-co { color: #fff; }
        .xt-lane[data-on="true"] .xt-role { color: rgba(190,220,255,0.9); }
        .xt-label:focus-visible { box-shadow: 0 0 0 1px ${ICE.accent}; }

        .xt-bar { position: absolute; top: 33px; height: 7px; background: rgba(156,213,255,0.5); cursor: pointer;
          transition: background 0.25s ease, box-shadow 0.25s ease; }
        .xt-bar::before { content: ""; position: absolute; inset: -6px 0 -8px; } /* easier to point at than a 7px bar */
        .xt-lane[data-on="true"] .xt-bar { background: #d6eeff; box-shadow: 0 0 16px rgba(156,213,255,0.7), 0 0 3px rgba(220,238,255,0.9); }
        /* The role still going starts from a lit point at "now". */
        .xt-now { position: absolute; left: -4px; top: 50%; width: 9px; height: 9px; margin-top: -4.5px; border-radius: 50%; background: #fff;
          box-shadow: 0 0 10px 2px rgba(156,213,255,0.9); animation: xt-pulse 2.6s ease-in-out infinite; }
        @keyframes xt-pulse { 0%, 100% { box-shadow: 0 0 8px 1px rgba(156,213,255,0.7); } 50% { box-shadow: 0 0 16px 5px rgba(156,213,255,0.95); } }

        /* A school: a faint band behind the lanes, named at its foot. */
        .xt-school { position: absolute; bottom: ${AXIS_HEIGHT}px; display: flex; align-items: flex-end; pointer-events: none;
          background: linear-gradient(180deg, rgba(156,213,255,0.03) 0%, rgba(156,213,255,0.09) 100%);
          border-left: 0.5px solid rgba(156,213,255,0.22); border-right: 0.5px solid rgba(156,213,255,0.22); }
        .xt-school span { flex: 1; min-width: 0; height: ${SCHOOL_ROW}px; padding: 0 10px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
          font-family: var(--font-serif); font-style: italic; font-size: 16px; line-height: ${SCHOOL_ROW}px; color: rgba(210,232,255,0.8); }

        .xt-axis { position: absolute; left: 0; right: 0; bottom: 0; height: ${AXIS_HEIGHT}px; border-top: 0.5px solid rgba(156,213,255,0.34); }
        /* A year's number sits in the middle of its stretch of the axis, between the ticks where it starts and ends. */
        .xt-year { position: absolute; top: 0; height: 7px; border-right: 0.5px solid rgba(156,213,255,0.5); }
        .xt-year span { position: absolute; left: 0; right: 0; top: 11px; text-align: center; font-family: var(--font-serif); font-size: 17px;
          line-height: 1; color: rgba(200,226,255,0.8); }
        .xt-axis em { position: absolute; left: 0; top: -${SCHOOL_ROW - 9}px; font-family: var(--font-serif); font-size: 16px; line-height: 1;
          color: ${ICE.hi}; }

        /* The role shown. */
        .xt-detail { display: grid; grid-template-columns: minmax(0, 380px) minmax(0, 1fr); gap: 48px; align-items: start; margin-top: 26px;
          min-height: 158px; animation: xt-in 0.3s ease; }
        @keyframes xt-in { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: none; } }
        .xt-who { display: flex; align-items: flex-start; gap: 16px; min-width: 0; }
        .xt-name { font-family: var(--font-serif); font-size: 30px; line-height: 1.08; letter-spacing: -0.2px; color: ${ICE.hi}; }
        .xt-sub { margin-top: 7px; font-size: 14px; line-height: 1.45; color: rgba(220,238,255,0.86); }
        .xt-sub span { color: rgba(220,238,255,0.56); }
        .xt-dates { margin-top: 10px; font: 500 10.5px/1.4 ui-monospace, 'SF Mono', Menlo, monospace; letter-spacing: 1.2px; text-transform: uppercase;
          color: ${ICE.accent}; opacity: 0.75; }
        .xt-text { margin: 5px 0 0; max-width: 70ch; font-size: 15px; line-height: 1.65; color: rgba(220,238,255,0.8); text-wrap: pretty; }

        /* Narrow screens: the chart keeps its width and scrolls sideways. */
        @media (max-width: 999px) {
          .xt { --xt-edge: 18px; --xt-lane: 44px; padding-top: 10px; }
          .xt-scroll { margin: 0 calc(var(--xt-edge) * -1); padding: 0 var(--xt-edge); overflow-x: auto; overflow-y: hidden;
            overscroll-behavior-x: contain; scrollbar-width: none;
            -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 16px, #000 calc(100% - 16px), transparent 100%);
            mask-image: linear-gradient(90deg, transparent 0, #000 16px, #000 calc(100% - 16px), transparent 100%); }
          .xt-scroll::-webkit-scrollbar { display: none; }
          .xt-chart { width: 1100px; }
          .xt-detail { grid-template-columns: minmax(0, 1fr); gap: 16px; margin-top: 22px; }
          .xt-name { font-size: 26px; }
        }
        @media (prefers-reduced-motion: reduce) {
          .xt-now, .xt-detail { animation: none; }
        }
      `}</style>

      <div className="xt-scroll" ref={scroller}>
        <div
          className="xt-chart"
          style={{ height: `calc(var(--xt-lane) * ${items.length} + ${SCHOOL_ROW + AXIS_HEIGHT}px)` }}
        >
          <div className="xt-heading">
            <div className="hd-eyebrow">{eyebrow}</div>
            <h1 className="xt-h1">{headline}</h1>
          </div>

          <div className="xt-grid" aria-hidden="true">
            {years.map((year) => (
              <i key={year} style={{ left: `${at(year)}%` }} />
            ))}
          </div>

          {bands.map((band) => (
            <div
              key={band.name}
              className="xt-school"
              style={{ left: `${at(band.end)}%`, width: `${at(band.start) - at(band.end)}%`, top: `calc(var(--xt-lane) * ${bandTop(band)})` }}
            >
              <span>{band.name}</span>
            </div>
          ))}

          {items.map((item, i) => {
            const bars = lanes[i];
            const latest = bars[0];
            const earliest = bars[bars.length - 1];
            const choose = () => setPick({ under: hash, i });
            // Only a real mouse chooses by pointing. A tap reports a hover first, and it is left to the click.
            const point = (e: React.PointerEvent) => {
              if (e.pointerType === "mouse") choose();
            };
            return (
              <div
                key={item.slug}
                className="xt-lane"
                data-lane={i}
                data-on={i === active}
                style={{ top: `calc(var(--xt-lane) * ${rowOf(i)})` }}
              >
                <button
                  type="button"
                  className="xt-label"
                  style={at(latest.end) > 78 ? { right: `${100 - at(earliest.start)}%` } : { left: `${at(latest.end)}%` }}
                  aria-pressed={i === active}
                  aria-label={`${item.company}, ${item.role}. ${item.dates}`}
                  onPointerEnter={point}
                  onFocus={(e) => {
                    if (e.currentTarget.matches(":focus-visible")) choose();
                  }}
                  onClick={choose}
                >
                  <Logo item={item} size={22} />
                  <span className="xt-co">{item.company}</span>
                  <span className="xt-role">{item.role}</span>
                </button>
                {bars.map((r) => (
                  <span
                    key={r.start}
                    className="xt-bar"
                    aria-hidden="true"
                    title={r.when}
                    style={{ left: `${at(r.end)}%`, width: `${at(r.start) - at(r.end)}%` }}
                    onPointerEnter={point}
                    onClick={choose}
                  >
                    {r.open && <span className="xt-now" />}
                  </span>
                ))}
              </div>
            );
          })}

          <div className="xt-axis" aria-hidden="true">
            <em>now</em>
            {years.map((year) => {
              const left = at(Math.min(now, year + 1));
              const wide = at(year) - left;
              return (
                <div key={year} className="xt-year" style={{ left: `${left}%`, width: `${wide}%` }}>
                  {wide > 4 && <span>{year}</span>}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="xt-detail" key={shown.slug} aria-live="polite">
        <div className="xt-who">
          <Logo item={shown} size={56} />
          <div style={{ minWidth: 0 }}>
            <div className="xt-name">{shown.company}</div>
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
