"use client";

// The experience hub: the roles on a timeline. The years run left to right from the first role to
// the present. Each role has a lane, the first at the bottom and the current one at the top, so
// they climb from the bottom left to the top right. A role's bars sit where it ran, and a role
// returned to has more than one. Each school is a faint band behind the lanes with its name, and
// the degree if there is one, at the foot. Pointing at a lane, tapping it or tabbing to it shows that role under the chart, and
// it stays shown. /experience#<slug>, where a role's sub-dot on the brain leads, starts with that
// role shown.
// The page's heading sits in the empty top left of the chart.
// A phone has no room for the chart and gets a list in its place: the roles newest first down a
// rail, those held during a school gathered in that school's band, each with the years it ran.
// Tapping a role opens what it was under its name, and one is open at a time.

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
  const list = useRef<HTMLDivElement>(null);

  const linked = items.findIndex((item) => item.slug === hash);
  // -1 when the open role in the phone's list has been tapped shut.
  const active = pick && pick.under === hash ? pick.i : linked >= 0 ? linked : 0;
  const shown = items[active] ?? items[0];

  // "Now" is the middle of the month the page was built in, at the right edge. The axis starts
  // with the year of the first role, and a school that began before then runs off the left edge.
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
  const axisStart = Math.floor(Math.min(...lanes.flat().map((r) => r.start)));
  const at = (t: number) => (Math.max(0, t - axisStart) / (now - axisStart)) * 100; // percent from the left
  const years = Array.from({ length: Math.floor(now) - axisStart + 1 }, (_, k) => axisStart + k);

  // A school's band rises from the axis to the highest lane with a bar inside its years. A summer
  // that ends the month the school starts is not inside them.
  const bandTop = (band: (typeof bands)[number]) =>
    Math.max(
      0,
      lanes.findIndex((lane) => lane.some((r) => r.start < band.end - 0.01 && r.end > band.start + 0.01)),
    );

  // The phone's list. A role's stint is its longest, and the earliest of them when they match.
  const stints = lanes.map((bars) => bars.reduce((a, b) => (b.end - b.start >= a.end - a.start - 0.01 ? b : a)));
  // The years a role ran, first to last: "2018 to 2020", "2024", "2026 to now".
  const yearsOf = (bars: (typeof lanes)[number]) => {
    const first = Math.floor(Math.min(...bars.map((r) => r.start)) + 0.01);
    const last = bars[0].open ? "now" : Math.floor(bars[0].end - 0.01);
    return first === last ? `${first}` : `${first} to ${last}`;
  };
  // Roles that began during the same school, and next to each other in the list, share its band.
  const schoolOf = (i: number) => bands.findIndex((b) => stints[i].start >= b.start - 0.01 && stints[i].start < b.end - 0.01);
  const groups: { school: number; rows: number[] }[] = [];
  items.forEach((_, i) => {
    const school = schoolOf(i);
    const last = groups[groups.length - 1];
    if (last && last.school === school) last.rows.push(i);
    else groups.push({ school, rows: [i] });
  });

  // In the list, a role opened by a tap or reached by its #slug is brought into view. Opening one
  // shuts another, which can move the one just tapped off the screen.
  const chosen = pick !== null || linked >= 0;
  useEffect(() => {
    const el = list.current;
    if (!chosen || !el || !el.offsetParent) return; // nothing chosen yet, or this screen shows the chart
    el.querySelector(`[data-row="${active}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [active, chosen]);

  return (
    <div className="xt">
      <style>{`
        /* The lanes spread out on a taller screen, so the chart and the role under it fill the page. */
        .xt { --xt-edge: 56px; --xt-lane: clamp(44px, 5.6vh, 60px); --xt-h1: clamp(40px, 4.2vw, 60px); position: relative;
          padding: 16px var(--xt-edge) 40px; }

        /* The heading, in the empty top left of the chart. */
        .xt-heading { position: absolute; left: var(--xt-edge); top: 16px; z-index: 2; pointer-events: none; }
        .xt-h1 { margin: 12px 0 0; font-family: var(--font-serif); font-weight: 400; font-size: var(--xt-h1); line-height: 1.04;
          letter-spacing: -0.8px; white-space: nowrap; color: ${ICE.hi}; }

        .xt-chart { position: relative; }

        /* A faint line where each year turns, cut away behind the heading. */
        .xt-grid { --cut-w: calc(var(--xt-h1) * 4.3); --cut-h: calc(var(--xt-h1) * 1.04 + 46px); position: absolute;
          inset: 0 0 ${AXIS_HEIGHT}px 0; pointer-events: none;
          clip-path: polygon(var(--cut-w) 0, 100% 0, 100% 100%, 0 100%, 0 var(--cut-h), var(--cut-w) var(--cut-h)); }
        .xt-grid i { position: absolute; top: 0; bottom: 0; border-left: 0.5px solid rgba(var(--accent-rgb),0.09); }

        .xt-lane { position: absolute; left: 0; right: 0; height: var(--xt-lane); }

        /* A lane's name starts where its longest stint does. The space before it gives way when the
           name would run past the right edge, so the name ends there instead. */
        .xt-name-row { position: absolute; left: 0; right: 0; top: 2px; display: flex; pointer-events: none; }
        .xt-label { flex: none; display: inline-flex; align-items: center; gap: 9px; margin: 0; padding: 2px 0; border: 0;
          background: none; color: inherit; font: inherit; white-space: nowrap; cursor: pointer; outline: none; pointer-events: auto; }
        .xt-logo { position: relative; flex: none; display: grid; place-items: center; overflow: hidden; background: light-dark(#e0ebf8, #0f1b33);
          border: 0.5px solid ${ICE.hairline}; font-family: var(--font-serif); line-height: 1; color: ${ICE.hi}; }
        .xt-logo img { object-fit: cover; }
        .xt-co { font-family: var(--font-serif); font-size: 21px; line-height: 1; letter-spacing: 0.1px; color: var(--heading);
          transition: color 0.25s ease; }
        .xt-lane[data-on="true"] .xt-co { color: light-dark(#09213f, #fff); }
        .xt-label:focus-visible { box-shadow: 0 0 0 1px ${ICE.accent}; }

        .xt-bar { position: absolute; top: 33px; height: 7px; background: rgba(var(--accent-rgb),0.5); cursor: pointer;
          transition: background 0.25s ease, box-shadow 0.25s ease; }
        .xt-bar::before { content: ""; position: absolute; inset: -6px 0 -8px; } /* easier to point at than a 7px bar */
        .xt-lane[data-on="true"] .xt-bar { background: light-dark(#1161b1, #d6eeff); box-shadow: 0 0 16px rgba(var(--accent-rgb),0.7), 0 0 3px var(--heading); }
        /* A hairline joins the stints of a role that was returned to. */
        .xt-link { position: absolute; top: 36px; border-top: 0.5px solid rgba(var(--accent-rgb),0.32); pointer-events: none;
          transition: border-color 0.25s ease; }
        .xt-lane[data-on="true"] .xt-link { border-top-color: rgba(var(--accent-rgb),0.7); }
        /* The role still going ends in a lit point at "now". */
        .xt-now { position: absolute; right: -4px; top: 50%; width: 9px; height: 9px; margin-top: -4.5px; border-radius: 50%; background: #fff;
          box-shadow: 0 0 10px 2px rgba(var(--accent-rgb),0.9); animation: xt-pulse 2.6s ease-in-out infinite; }
        @keyframes xt-pulse { 0%, 100% { box-shadow: 0 0 8px 1px rgba(var(--accent-rgb),0.7); } 50% { box-shadow: 0 0 16px 5px rgba(var(--accent-rgb),0.95); } }

        /* A school: a faint band behind the lanes, named at its foot. */
        .xt-school { position: absolute; bottom: ${AXIS_HEIGHT}px; display: flex; align-items: flex-end; pointer-events: none;
          background: linear-gradient(180deg, rgba(var(--accent-rgb),0.03) 0%, rgba(var(--accent-rgb),0.09) 100%);
          border-left: 0.5px solid rgba(var(--accent-rgb),0.22); border-right: 0.5px solid rgba(var(--accent-rgb),0.22); }
        .xt-school[data-cut="true"] { border-left: 0; } /* it began before the axis does */
        .xt-school span { flex: 1; min-width: 0; height: ${SCHOOL_ROW}px; padding: 0 10px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
          font-family: var(--font-serif); font-style: italic; font-size: 16px; line-height: ${SCHOOL_ROW}px; color: var(--body); }

        .xt-school small { margin-left: 6px; font-size: 15px; color: var(--muted); } /* the degree */
        .xt-school span[data-degree="true"] { overflow: visible; } /* on a narrow band the degree runs past its edge and is not cut short */

        .xt-axis { position: absolute; left: 0; right: 0; bottom: 0; height: ${AXIS_HEIGHT}px; border-top: 0.5px solid rgba(var(--accent-rgb),0.34); }
        /* A year's number sits in the middle of its stretch of the axis, after the tick where it starts. */
        .xt-year { position: absolute; top: 0; height: 7px; border-left: 0.5px solid rgba(var(--accent-rgb),0.5); }
        .xt-year span { position: absolute; left: 0; right: 0; top: 11px; text-align: center; font-family: var(--font-serif); font-size: 17px;
          line-height: 1; color: var(--body); }
        .xt-axis em { position: absolute; right: 0; top: -${SCHOOL_ROW - 9}px; font-family: var(--font-serif); font-size: 16px; line-height: 1;
          color: ${ICE.hi}; }

        /* The role shown. */
        .xt-detail { display: grid; grid-template-columns: minmax(0, 380px) minmax(0, 1fr); gap: 48px; align-items: start; margin-top: 26px;
          min-height: 158px; animation: xt-in 0.3s ease; }
        @keyframes xt-in { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: none; } }
        .xt-who { display: flex; align-items: flex-start; gap: 16px; min-width: 0; }
        .xt-name { font-family: var(--font-serif); font-size: 30px; line-height: 1.08; letter-spacing: -0.2px; color: ${ICE.hi}; }
        .xt-sub { margin-top: 7px; font-size: 14px; line-height: 1.45; color: var(--heading); }
        .xt-sub span { color: var(--muted); }
        .xt-dates { margin-top: 10px; font: 500 10.5px/1.4 ui-monospace, 'SF Mono', Menlo, monospace; letter-spacing: 1.2px; text-transform: uppercase;
          color: ${ICE.accent}; opacity: 0.75; }
        .xt-text { margin: 5px 0 0; max-width: 70ch; font-size: 15px; line-height: 1.65; color: var(--body); text-wrap: pretty; }

        /* The phone's list. The rail runs down behind the logos, which are its stops: each row and
           each school's name draws its own stretch, from the first logo to the last and no further. */
        .xt-list { display: none; }
        .xt-row, .xt-group-head { position: relative; }
        .xt-row::before, .xt-group-head::before { content: ""; position: absolute; left: 13px; top: 0; bottom: 0;
          border-left: 0.5px solid rgba(var(--accent-rgb),0.3); }
        .xt-group > :first-child::before { top: -20px; } /* across the gap from the group above */
        .xt-row[data-first="true"]::before { top: 21px; }
        .xt-row[data-last="true"]::before { bottom: auto; height: 21px; }
        /* A school's band, around the roles held during it. */
        /* Its edge is a shadow and not a border, which would push its rows off the rail by its own width. */
        .xt-group[data-school="true"] { margin: 8px -10px; padding: 10px 10px 2px;
          background: linear-gradient(180deg, rgba(var(--accent-rgb),0.075) 0%, rgba(var(--accent-rgb),0.03) 100%);
          box-shadow: inset 0 0 0 0.5px rgba(var(--accent-rgb),0.2); }
        .xt-group-head { display: grid; grid-template-columns: minmax(0, 1fr) auto; column-gap: 12px; align-items: baseline; padding: 0 0 4px 38px;
          font-family: var(--font-serif); font-style: italic; font-size: 17px; line-height: 1.22; color: var(--heading); }
        .xt-group-head small { display: block; margin-top: 2px; font-size: 15px; color: var(--muted); } /* the degree */
        .xt-when { font: 400 12.5px/1.2 var(--font-sans, system-ui), sans-serif; font-style: normal; font-variant-numeric: tabular-nums; letter-spacing: 0.1px;
          white-space: nowrap; color: var(--muted); }
        .xt-when b { font-weight: 400; color: ${ICE.hi}; }
        .xt-row-head { position: relative; display: grid; grid-template-columns: 26px minmax(0, 1fr) auto; column-gap: 12px; align-items: center; width: 100%;
          min-height: 46px; margin: 0; padding: 8px 0; border: 0; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer;
          outline: none; -webkit-tap-highlight-color: transparent; }
        .xt-row-name { font-family: var(--font-serif); font-size: 21px; line-height: 1.14; letter-spacing: 0.1px; color: var(--heading);
          transition: color 0.25s ease; }
        .xt-row { scroll-margin: 12px 0 104px; } /* brought into view clear of the bar fixed to the foot of the page */
        .xt-row .xt-logo { transition: box-shadow 0.25s ease; }
        .xt-row[data-on="true"] .xt-row-name { color: light-dark(#09213f, #fff); }
        .xt-row[data-on="true"] .xt-logo { box-shadow: 0 0 0 1px rgba(var(--accent-rgb),0.75), 0 0 14px rgba(var(--accent-rgb),0.55); } /* lit, like its lane on the chart */
        .xt-row-head:focus-visible .xt-row-name { text-decoration: underline; text-decoration-color: ${ICE.accent}; text-underline-offset: 4px; }
        .xt-row-body { padding: 0 0 16px 38px; animation: xt-in 0.3s ease; }
        .xt-row-body .xt-sub { margin-top: 0; }
        .xt-row-body .xt-text { margin-top: 8px; }

        @media (max-width: 999px) {
          .xt { --xt-edge: 32px; }
          .xt-detail { grid-template-columns: minmax(0, 1fr); gap: 16px; }
        }
        /* A phone: the heading sits above, and the list stands in for the chart and the role under it. */
        @media (max-width: 720px) {
          .xt { --xt-edge: 18px; padding-top: 10px; }
          .xt-heading { position: static; margin-bottom: 14px; }
          .xt-scroll, .xt-detail { display: none; }
          .xt-list { display: block; }
        }
        @media (prefers-reduced-motion: reduce) {
          .xt-now, .xt-detail, .xt-row-body { animation: none; }
        }
      `}</style>

      <div className="xt-heading">
        <div className="hd-eyebrow">{eyebrow}</div>
        <h1 className="xt-h1">{headline}</h1>
      </div>

      <div className="xt-scroll">
        <div
          className="xt-chart"
          style={{ height: `calc(var(--xt-lane) * ${items.length} + ${SCHOOL_ROW + AXIS_HEIGHT}px)` }}
        >
          <div className="xt-grid" aria-hidden="true">
            {years.slice(1).map((year) => (
              <i key={year} style={{ left: `${at(year)}%` }} />
            ))}
          </div>

          {bands.map((band) => (
            <div
              key={band.name}
              className="xt-school"
              data-cut={band.start < axisStart}
              style={{ left: `${at(band.start)}%`, width: `${at(band.end) - at(band.start)}%`, top: `calc(var(--xt-lane) * ${bandTop(band)})` }}
            >
              <span data-degree={Boolean(band.note)}>
                {band.name}
                {band.note && <small> {band.note}</small>}
              </span>
            </div>
          ))}

          {items.map((item, i) => {
            const bars = lanes[i];
            const main = stints[i];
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
                <div className="xt-name-row">
                  <span style={{ flex: `0 1 ${at(main.start)}%` }} />
                  <button
                    type="button"
                    className="xt-label"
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
                  </button>
                </div>
                {bars.length > 1 && (
                  <span
                    className="xt-link"
                    aria-hidden="true"
                    style={{ left: `${at(bars[bars.length - 1].start)}%`, width: `${at(bars[0].end) - at(bars[bars.length - 1].start)}%` }}
                  />
                )}
                {bars.map((r) => (
                  <span
                    key={r.start}
                    className="xt-bar"
                    aria-hidden="true"
                    title={r.when}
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
            <em>now</em>
            {years.map((year) => {
              const left = at(year);
              const wide = at(Math.min(now, year + 1)) - left;
              return (
                <div key={year} className="xt-year" style={{ left: `${left}%`, width: `${wide}%` }}>
                  {wide > 4 && <span>{year}</span>}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="xt-list" ref={list}>
        {groups.map((group) => {
          const band = group.school >= 0 ? bands[group.school] : null;
          return (
            <div key={items[group.rows[0]].slug} className="xt-group" data-school={band !== null}>
              {band && (
                <div className="xt-group-head">
                  <div>
                    {band.name}
                    {band.note && <small>{band.note}</small>}
                  </div>
                  <span className="xt-when">{band.label}</span>
                </div>
              )}
              {group.rows.map((i) => {
                const item = items[i];
                const open = i === active;
                const when = yearsOf(lanes[i]);
                return (
                  <div
                    key={item.slug}
                    className="xt-row"
                    data-row={i}
                    data-on={open}
                    data-first={i === 0}
                    data-last={i === items.length - 1}
                  >
                    <button
                      type="button"
                      className="xt-row-head"
                      aria-expanded={open}
                      onClick={() => setPick({ under: hash, i: open ? -1 : i })}
                    >
                      <Logo item={item} size={26} />
                      <span className="xt-row-name">{item.company}</span>
                      <span className="xt-when">
                        {when.endsWith("now") ? (
                          <>
                            {when.slice(0, -3)}
                            <b>now</b>
                          </>
                        ) : (
                          when
                        )}
                      </span>
                    </button>
                    {open && (
                      <div className="xt-row-body">
                        <div className="xt-sub">
                          {item.role}
                          {item.blurb && <span> · {item.blurb}</span>}
                        </div>
                        <div className="xt-dates">{item.dates}</div>
                        <p className="xt-text">{item.details}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}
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
