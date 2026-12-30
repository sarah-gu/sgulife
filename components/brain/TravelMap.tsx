"use client";

import { useMemo, useRef, useState } from "react";
import {
  COUNTRY_PATHS,
  WORLD_VIEWBOX,
  type CountryPath,
} from "@/lib/world-paths.generated";
import type { VisitedCountry } from "@/lib/brain";
import styles from "./Travel.module.css";

type Props = {
  home: string;
  visited: VisitedCountry[];
};

// Year → swatch. Tuned to feel like the rest of the ice/aurora theme:
// muted, low-saturation, with newer years brighter and cooler.
const YEAR_PALETTE: Record<
  string,
  { fill: string; stroke: string; label: string }
> = {
  "<2021": { fill: "#3a4a6e", stroke: "#5a6e96", label: "before 2021" },
  "2022": { fill: "#4a6494", stroke: "#7a9bd4", label: "2022" },
  "2023": { fill: "#5680b8", stroke: "#8fb6df", label: "2023" },
  "2024": { fill: "#62a0c8", stroke: "#9fdcef", label: "2024" },
  "2025": { fill: "#7cc1de", stroke: "#bfe2f4", label: "2025" },
  "2026": { fill: "#9cd5ff", stroke: "#d6ecff", label: "2026" },
};

const YEAR_ORDER = ["<2021", "2022", "2023", "2024", "2025", "2026"] as const;

const HOME_FILL = "rgba(var(--text-rgb),0.92)";
const HOME_STROKE = "var(--heading)";
const UNVISITED_FILL = "light-dark(#d5e2f0, rgba(64, 86, 124, 0.28))";
const UNVISITED_STROKE = "light-dark(#f7fbff, rgba(140, 180, 230, 0.18))";

// City-states / micro-territories too small to render as paths at 110m
// resolution. Coordinates are pre-projected via the same geoNaturalEarth1
// projection used for the country paths (980x480 viewBox).
const POINT_MARKERS: Record<string, { x: number; y: number }> = {
  Singapore: { x: 760.3, y: 232.2 },
  "Hong Kong": { x: 780.4, y: 168.9 },
};

function yearKey(y: VisitedCountry["year"]): string {
  return typeof y === "number" ? String(y) : y;
}

export default function TravelMap({ home, visited }: Props) {
  const visitedByName = useMemo(() => {
    const map = new Map<string, VisitedCountry>();
    for (const v of visited) map.set(v.name, v);
    return map;
  }, [visited]);

  const [hovered, setHovered] = useState<CountryPath | null>(null);
  const [tooltipPos, setTooltipPos] = useState({
    x: 0,
    y: 0,
    left: false,
    above: false,
  });
  const wrapRef = useRef<HTMLDivElement>(null);

  const homeIndex = useMemo(
    () => COUNTRY_PATHS.findIndex((c) => c.name === home),
    [home],
  );

  const summary = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const v of visited) {
      const k = yearKey(v.year);
      counts[k] = (counts[k] ?? 0) + 1;
    }
    return counts;
  }, [visited]);

  const positionTooltip = (clientX: number, clientY: number) => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const r = wrap.getBoundingClientRect();
    const x = clientX - r.left;
    const y = clientY - r.top;
    setTooltipPos({ x, y, left: x > r.width / 2, above: y > r.height / 2 });
  };

  const focusCountry = (element: SVGElement, country: CountryPath) => {
    const box = element.getBoundingClientRect();
    positionTooltip(box.left + box.width / 2, box.top + box.height / 2);
    setHovered(country);
  };

  const onPathEnter = (c: CountryPath) => setHovered(c);
  const onPathLeave = () => setHovered(null);

  const hoveredVisit = hovered ? visitedByName.get(hovered.name) : undefined;
  const hoveredIsHome = hovered?.name === home;

  return (
    <>
      <div className={styles.map} ref={wrapRef} onMouseMove={(e) => positionTooltip(e.clientX, e.clientY)}>
        <svg
          viewBox={`0 0 ${WORLD_VIEWBOX.width} ${WORLD_VIEWBOX.height}`}
          preserveAspectRatio="xMidYMid meet"
          role="group"
          aria-label="World map highlighting countries Sarah has visited"
        >
          <defs>
            <pattern
              id="home-stripes"
              patternUnits="userSpaceOnUse"
              width="6"
              height="6"
              patternTransform="rotate(45)"
            >
              <rect width="6" height="6" fill="rgba(var(--text-rgb),0.18)" />
              <rect width="3" height="6" fill="rgba(var(--text-rgb),0.55)" />
            </pattern>
            <filter
              id="visited-glow"
              x="-20%"
              y="-20%"
              width="140%"
              height="140%"
            >
              <feGaussianBlur stdDeviation="1.6" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {COUNTRY_PATHS.map((c, i) => {
            if (i === homeIndex) return null;
            const visit = visitedByName.get(c.name);
            const palette = visit ? YEAR_PALETTE[yearKey(visit.year)] : null;
            const isHover = hovered?.id === c.id;
            const fill = palette ? palette.fill : UNVISITED_FILL;
            const stroke = palette ? palette.stroke : UNVISITED_STROKE;
            return (
              <path
                key={c.id}
                d={c.d}
                fill={fill}
                stroke={stroke}
                strokeWidth={isHover ? 0.8 : 0.4}
                strokeLinejoin="round"
                filter={palette ? "url(#visited-glow)" : undefined}
                onMouseEnter={() => onPathEnter(c)}
                onMouseLeave={onPathLeave}
                aria-label={visit ? c.name : undefined}
                onFocus={(e) => focusCountry(e.currentTarget, c)}
                onBlur={onPathLeave}
                tabIndex={visit ? 0 : -1}
                style={{
                  transition:
                    "fill 0.2s ease, stroke 0.2s ease, filter 0.25s ease",
                  cursor: visit ? "pointer" : "default",
                  outline: "none",
                }}
              />
            );
          })}

          {homeIndex >= 0 && (
            <>
              <path
                d={COUNTRY_PATHS[homeIndex].d}
                fill={HOME_FILL}
                stroke={HOME_STROKE}
                strokeWidth={0.6}
                strokeLinejoin="round"
                opacity={0.18}
                onMouseEnter={() => onPathEnter(COUNTRY_PATHS[homeIndex])}
                onMouseLeave={onPathLeave}
              />
              <path
                d={COUNTRY_PATHS[homeIndex].d}
                fill="url(#home-stripes)"
                stroke={HOME_STROKE}
                strokeWidth={0.6}
                strokeLinejoin="round"
                filter="url(#visited-glow)"
                onMouseEnter={() => onPathEnter(COUNTRY_PATHS[homeIndex])}
                onMouseLeave={onPathLeave}
                aria-label={home}
                onFocus={(e) => focusCountry(e.currentTarget, COUNTRY_PATHS[homeIndex])}
                onBlur={onPathLeave}
                style={{ cursor: "pointer", outline: "none" }}
                tabIndex={0}
              />
            </>
          )}

          {Object.entries(POINT_MARKERS).map(([name, pt]) => {
            const visit = visitedByName.get(name);
            if (!visit) return null;
            const palette = YEAR_PALETTE[yearKey(visit.year)];
            const isHover = hovered?.id === `marker-${name}`;
            const synthetic: CountryPath = {
              id: `marker-${name}`,
              name,
              d: "",
            };
            return (
              <g
                key={name}
                onMouseEnter={() => onPathEnter(synthetic)}
                onMouseLeave={onPathLeave}
                aria-label={name}
                onFocus={(e) => focusCountry(e.currentTarget, synthetic)}
                onBlur={onPathLeave}
                tabIndex={0}
                style={{ cursor: "pointer", outline: "none" }}
              >
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isHover ? 5.5 : 4}
                  fill={palette.fill}
                  stroke={palette.stroke}
                  strokeWidth={1}
                  filter="url(#visited-glow)"
                  style={{ transition: "r 0.2s ease" }}
                />
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={9}
                  fill="transparent"
                  pointerEvents="all"
                />
              </g>
            );
          })}
        </svg>

        {hovered && (
          <div
            className={styles.tooltip}
            style={{ left: tooltipPos.x, top: tooltipPos.y }}
            data-left={tooltipPos.left}
            data-above={tooltipPos.above}
          >
            {hovered.name}
            <span>
              {hoveredIsHome
                ? "home"
                : hoveredVisit
                  ? `visited · ${YEAR_PALETTE[yearKey(hoveredVisit.year)]?.label ?? hoveredVisit.year}`
                  : "not yet"}
            </span>
          </div>
        )}
      </div>
      <div className={styles.legend} role="group" aria-label="Countries visited by year">
        {YEAR_ORDER.map((year) => {
          const palette = YEAR_PALETTE[year];
          return (
            <span key={year}>
              <i aria-hidden style={{ background: palette.fill, borderColor: palette.stroke }} />
              {palette.label} <span>{summary[year] ?? 0}</span>
            </span>
          );
        })}
        <span><i aria-hidden className={styles.home} />home</span>
      </div>
    </>
  );
}
