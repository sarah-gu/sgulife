"use client";

// The experience hub: the roles on a timeline, one lane each, newest at the top, so they climb
// from the first at the bottom left to the current one at the top right. A role's bars sit where
// it ran, and a role returned to has more than one. The school years are a faint band behind them,
// and a break in the band is a semester away. Pointing at a lane, tapping it or tabbing to it
// shows that role under the chart, and it stays shown. /experience#<slug>, where a role's sub-dot
// on the brain leads, starts with that role shown.
// On a wide screen the page's heading sits in the empty top left of the chart. On a narrow one it
// sits above, and the chart keeps its width and scrolls sideways, starting at the present.

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ICE, type ExperienceItem, type MonthSpan, type SchoolDetail } from "@/lib/brain";
import { useHash } from "./use-hash";

type Props = { items: ExperienceItem[]; school: SchoolDetail; asOf: string; eyebrow: string; headline: string };

const AXIS_HEIGHT = 38;

/** A month as a count of years: "2023-06" is the start of June 2023, 2023 + 5/12. */
function monthStart(month: string): number {
  const [year, m] = month.split("-").map(Number);
  return year + (m - 1) / 12;
}

export default function ExperienceTimeline({ items, school, asOf, eyebrow, headline }: Props) {
  const hash = useHash();
  // The lane last pointed at, tapped or tabbed to. It holds only for the #slug it was made under,
  // so a new #slug always shows its own role.
  const [pick, setPick] = useState<{ under: string; i: number } | null>(null);
  const scroller = useRef<HTMLDivElement>(null);

  const linked = items.findIndex((item) => item.slug === hash);
  const active = pick && pick.under === hash ? pick.i : linked >= 0 ? linked : 0;
  const shown = items[active];

  // "Now" is the middle of the month the page was built in. The axis runs from the start of the
  // first role's year to now.
  const now = monthStart(asOf) + 0.5 / 12;
  const range = (span: MonthSpan) => ({
    start: monthStart(span.from),
    end: span.to ? monthStart(span.to) + 1 / 12 : now,
    open: !span.to,
  });
  const lanes = items.map((item) => item.spans.map(range).sort((a, b) => a.start - b.start));
  const axisStart = Math.floor(Math.min(...lanes.flat().map((r) => r.start)));
  const at = (t: number) => ((t - axisStart) / (now - axisStart)) * 100;
  const years = Array.from({ length: Math.floor(now) - axisStart + 1 }, (_, k) => axisStart + k);

  // The band runs from the axis up to the highest lane with a bar inside the school years.
  const schoolYears = school.spans.map(range);
  const inSchool = (lane: (typeof lanes)[number]) =>
    lane.some((r) => schoolYears.some((s) => r.start < s.end && r.end > s.start));
  const bandTop = Math.max(0, lanes.findIndex(inSchool));

  // A narrow screen starts at the right-hand end, where the present is.
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, []);

  // A role reached by its #slug is brought into view.
  useEffect(() => {
    const el = scroller.current;
    const bar = el?.querySelector<HTMLElement>(`[data-lane="${linked}"] .xt-bar:last-of-type`);
    if (!el || !bar || linked < 0) return;
    const lane = bar.parentElement as HTMLElement;
    el.scrollTo({ left: lane.offsetLeft + bar.offsetLeft - (el.clientWidth - bar.offsetWidth) / 2, behavior: "smooth" });
  }, [linked]);

  return (
    <div className="xt">
      <style>{`
        /* The lanes spread out on a taller screen, so the chart and the role under it fill the page. */
        .xt { --xt-edge: 56px; --xt-lane: clamp(46px, 6.4vh, 66px); position: relative; padding: 16px var(--xt-edge) 40px; }

        /* The heading, in the empty top left of the chart. */
        .xt-heading { position: absolute; left: var(--xt-edge); top: 16px; z-index: 2; pointer-events: none; }
        .xt-h1 { margin: 12px 0 0; font-family: var(--font-serif); font-weight: 400; font-size: clamp(40px, 4.2vw, 60px); line-height: 1.04;
          letter-spacing: -0.8px; color: ${ICE.hi}; }

        .xt-chart { position: relative; }
        .xt-lane { position: absolute; left: 0; right: 0; height: var(--xt-lane); }

        /* A lane's name sits over its first bar, or ends at its last when that is too near the right edge. */
        .xt-label { position: absolute; top: 3px; display: inline-flex; align-items: center; gap: 9px; margin: 0; padding: 2px 0; border: 0;
          background: none; color: inherit; font: inherit; white-space: nowrap; cursor: pointer; outline: none; }
        .xt-logo { position: relative; flex: none; width: 20px; height: 20px; overflow: hidden; background: #0a1222;
          border: 0.5px solid ${ICE.hairline}; }
        .xt-logo img { object-fit: cover; }
        .xt-co { font-family: var(--font-serif); font-size: 19px; line-height: 1; letter-spacing: 0.1px; color: rgba(230,244,255,0.82);
          transition: color 0.25s ease; }
        .xt-role { font-size: 12px; letter-spacing: 0.1px; color: rgba(190,220,255,0.62); transition: color 0.25s ease; }
        .xt-lane[data-on="true"] .xt-co { color: #fff; }
        .xt-lane[data-on="true"] .xt-role { color: rgba(190,220,255,0.85); }
        .xt-label:focus-visible { box-shadow: 0 0 0 1px ${ICE.accent}; }

        .xt-bar { position: absolute; top: 31px; height: 7px; background: rgba(156,213,255,0.48); cursor: pointer;
          transition: background 0.25s ease, box-shadow 0.25s ease; }
        .xt-bar::before { content: ""; position: absolute; inset: -6px 0 -8px; } /* easier to point at than a 7px bar */
        .xt-lane[data-on="true"] .xt-bar { background: #d6eeff; box-shadow: 0 0 16px rgba(156,213,255,0.7), 0 0 3px rgba(220,238,255,0.9); }
        /* The role still going ends in a lit point at "now". */
        .xt-now { position: absolute; right: -4px; top: 50%; width: 9px; height: 9px; margin-top: -4.5px; border-radius: 50%; background: #fff;
          box-shadow: 0 0 10px 2px rgba(156,213,255,0.9); animation: xt-pulse 2.6s ease-in-out infinite; }
        @keyframes xt-pulse { 0%, 100% { box-shadow: 0 0 8px 1px rgba(156,213,255,0.7); } 50% { box-shadow: 0 0 16px 5px rgba(156,213,255,0.95); } }

        .xt-school { position: absolute; bottom: ${AXIS_HEIGHT}px; pointer-events: none;
          background: linear-gradient(180deg, rgba(156,213,255,0.085) 0%, rgba(156,213,255,0.03) 100%);
          border-left: 0.5px solid rgba(156,213,255,0.2); border-right: 0.5px solid rgba(156,213,255,0.2); }
        .xt-school span { position: absolute; left: 9px; top: 7px; font-family: var(--font-serif); font-style: italic; font-size: 15px;
          line-height: 1; color: rgba(190,220,255,0.62); white-space: nowrap; }

        .xt-axis { position: absolute; left: 0; right: 0; bottom: 0; height: ${AXIS_HEIGHT}px; border-top: 0.5px solid rgba(156,213,255,0.3); }
        .xt-year { position: absolute; top: 0; padding: 11px 0 0 0; font-family: var(--font-serif); font-size: 16px; line-height: 1;
          color: rgba(190,220,255,0.72); }
        .xt-year::before { content: ""; position: absolute; left: 0; top: 0; height: 6px; border-left: 0.5px solid rgba(156,213,255,0.45); }
        .xt-year[data-now="true"] { right: 0; font-style: italic; color: ${ICE.hi}; }
        .xt-year[data-now="true"]::before { left: auto; right: 0; }

        /* The role shown. */
        .xt-detail { display: grid; grid-template-columns: minmax(0, 380px) minmax(0, 1fr); gap: 48px; align-items: start; margin-top: 26px;
          min-height: 158px; animation: xt-in 0.3s ease; }
        @keyframes xt-in { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: none; } }
        .xt-who { display: flex; align-items: flex-start; gap: 16px; min-width: 0; }
        .xt-tile { position: relative; flex: none; width: 56px; height: 56px; overflow: hidden; background: #0a1222; border: 0.5px solid ${ICE.hairline}; }
        .xt-tile img { object-fit: cover; }
        .xt-name { font-family: var(--font-serif); font-size: 30px; line-height: 1.08; letter-spacing: -0.2px; color: ${ICE.hi}; }
        .xt-sub { margin-top: 7px; font-size: 14px; line-height: 1.45; color: rgba(220,238,255,0.86); }
        .xt-sub span { color: rgba(220,238,255,0.56); }
        .xt-dates { margin-top: 10px; font: 500 10.5px/1.4 ui-monospace, 'SF Mono', Menlo, monospace; letter-spacing: 1.2px; text-transform: uppercase;
          color: ${ICE.accent}; opacity: 0.75; }
        .xt-text { margin: 5px 0 0; max-width: 70ch; font-size: 15px; line-height: 1.65; color: rgba(220,238,255,0.8); text-wrap: pretty; }

        /* Narrow screens: the heading sits above, and the chart keeps its width and scrolls sideways. */
        @media (max-width: 999px) {
          .xt { --xt-edge: 18px; --xt-lane: 42px; padding-top: 10px; }
          .xt-heading { position: static; margin-bottom: 22px; }
          .xt-scroll { margin: 0 calc(var(--xt-edge) * -1); padding: 0 var(--xt-edge); overflow-x: auto; overflow-y: hidden;
            overscroll-behavior-x: contain; scrollbar-width: none;
            -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 16px, #000 calc(100% - 16px), transparent 100%);
            mask-image: linear-gradient(90deg, transparent 0, #000 16px, #000 calc(100% - 16px), transparent 100%); }
          .xt-scroll::-webkit-scrollbar { display: none; }
          .xt-chart { width: 920px; }
          .xt-detail { grid-template-columns: minmax(0, 1fr); gap: 16px; margin-top: 22px; }
          .xt-name { font-size: 26px; }
        }
        @media (prefers-reduced-motion: reduce) {
          .xt-now, .xt-detail { animation: none; }
        }
      `}</style>

      <div className="xt-heading">
        <div className="hd-eyebrow">{eyebrow}</div>
        <h1 className="xt-h1">{headline}</h1>
      </div>

      <div className="xt-scroll" ref={scroller}>
        <div className="xt-chart" style={{ height: `calc(var(--xt-lane) * ${items.length} + ${AXIS_HEIGHT}px)` }}>
          {schoolYears.map((s, k) => (
            <div
              key={s.start}
              className="xt-school"
              style={{ left: `${at(s.start)}%`, width: `${at(s.end) - at(s.start)}%`, top: `calc(var(--xt-lane) * ${bandTop})` }}
            >
              {k === 0 && <span>{school.name}</span>}
            </div>
          ))}

          {items.map((item, i) => {
            const bars = lanes[i];
            const first = bars[0];
            const last = bars[bars.length - 1];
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
                style={{ top: `calc(var(--xt-lane) * ${i})` }}
              >
                <button
                  type="button"
                  className="xt-label"
                  style={at(first.start) > 70 ? { right: `${100 - at(last.end)}%` } : { left: `${at(first.start)}%` }}
                  aria-pressed={i === active}
                  aria-label={`${item.company}, ${item.role}. ${item.dates}`}
                  onPointerEnter={point}
                  onFocus={(e) => {
                    if (e.currentTarget.matches(":focus-visible")) choose();
                  }}
                  onClick={choose}
                >
                  <span className="xt-logo">
                    <Image src={item.logo} alt="" fill sizes="20px" />
                  </span>
                  <span className="xt-co">{item.company}</span>
                  <span className="xt-role">{item.role}</span>
                </button>
                {bars.map((r) => (
                  <span
                    key={r.start}
                    className="xt-bar"
                    aria-hidden="true"
                    style={{ left: `${at(r.start)}%`, width: `${at(r.end) - at(r.start)}%` }}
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
            {years
              .filter((y) => at(y) < 95) // a year this close to the end would sit under "now"
              .map((y) => (
                <span key={y} className="xt-year" style={{ left: `${at(y)}%`, paddingLeft: 7 }}>
                  {y}
                </span>
              ))}
            <span className="xt-year" data-now="true" style={{ paddingRight: 7 }}>
              now
            </span>
          </div>
        </div>
      </div>

      <div className="xt-detail" key={shown.slug} aria-live="polite">
        <div className="xt-who">
          <div className="xt-tile">
            <Image src={shown.logo} alt="" fill sizes="56px" />
          </div>
          <div style={{ minWidth: 0 }}>
            <div className="xt-name">{shown.company}</div>
            <div className="xt-sub">
              {shown.role}
              <span> · {shown.blurb}</span>
            </div>
            <div className="xt-dates">{shown.dates}</div>
          </div>
        </div>
        <p className="xt-text">{shown.details}</p>
      </div>
    </div>
  );
}
