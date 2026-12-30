"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { ProjectItem } from "@/lib/brain";
import { Arrow, HubTitle } from "./DetailLayout";
import styles from "./ProjectShelf.module.css";
import { useHash } from "./use-hash";

type Props = { items: ProjectItem[]; eyebrow: string; headline: string };

const isLocal = (link?: string) => !!link?.startsWith("/");

/** "getperch.xyz" from the project's link, for the line under its description. */
function hostOf(link?: string): string {
  if (!link) return "";
  if (isLocal(link)) return "sgu.life" + link;
  try {
    return new URL(link).host.replace(/^www\./, "");
  } catch {
    return "";
  }
}

export default function ProjectShelf({ items, eyebrow, headline }: Props) {
  const hash = useHash();
  const [pick, setPick] = useState<{ under: string; i: number } | null>(null);
  const row = useRef<HTMLDivElement>(null);
  const linked = items.findIndex((project) => project.slug === hash);
  const active = pick?.under === hash ? pick.i : Math.max(0, linked);
  const shown = items[active];

  function centerPanel(i: number) {
    const el = row.current;
    const panel = el?.children[i] as HTMLElement | undefined;
    if (!el || !panel) return;
    el.scrollTo({
      left: panel.offsetLeft - (el.clientWidth - panel.offsetWidth) / 2,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }

  function move(by: number) {
    const i = (active + by + items.length) % items.length;
    setPick({ under: hash, i });
    centerPanel(i);
  }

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

  useEffect(() => {
    if (linked >= 0) centerPanel(linked);
  }, [linked]);

  if (!shown) return <HubTitle eyebrow={eyebrow} headline={headline} />;

  return (
    <>
      <HubTitle eyebrow={eyebrow} headline={headline}>
        <div className="hd-controls">
          <span className={styles.count}>{active + 1} / {items.length}</span>
          <button type="button" aria-label="Previous project" onClick={() => move(-1)}><Arrow direction="left" /></button>
          <button type="button" aria-label="Next project" onClick={() => move(1)}><Arrow /></button>
        </div>
      </HubTitle>
      <div className={styles.shelf}>
        <div className={styles.detail}>
          <div className={styles.photo} key={shown.slug} style={{ aspectRatio: shown.aspect ?? 16 / 9 }}>
            <Image src={shown.image} alt="" fill sizes="(max-width: 860px) 90vw, 480px" priority />
          </div>
          <div className={styles.words}>
            <h2>{shown.name}</h2>
            {shown.award && <p className={styles.award}>{shown.award}</p>}
            <p>{shown.description}</p>
            {shown.link && (
              isLocal(shown.link) ? (
                <Link className="hd-link" href={shown.link}>{hostOf(shown.link)} <Arrow /></Link>
              ) : (
                <a className="hd-link" href={shown.link} target="_blank" rel="noopener noreferrer">
                  {hostOf(shown.link)} <Arrow direction="out" />
                </a>
              )
            )}
          </div>
        </div>

        <div className={styles.row} ref={row}>
          {items.map((project, i) => {
            const local = isLocal(project.link);
            const Panel: React.ElementType = local ? Link : project.link ? "a" : "div";
            const link = local
              ? { href: project.link }
              : project.link
                ? { href: project.link, target: "_blank", rel: "noopener noreferrer" }
                : { tabIndex: 0 };
            const choose = () => setPick({ under: hash, i });
            return (
              <Panel
                key={project.slug}
                {...link}
                className={styles.panel}
                data-active={i === active}
                draggable={false}
                aria-label={`${project.name}. ${project.description}`}
                onPointerEnter={(e: React.PointerEvent) => {
                  if (e.pointerType === "mouse") choose();
                }}
                onFocus={(e: React.FocusEvent<HTMLElement>) => {
                  if (e.currentTarget.matches(":focus-visible")) choose();
                }}
                onClick={(e: React.MouseEvent) => {
                  // A tap on another spine previews it first. A second tap follows its link.
                  if (i === active) return;
                  e.preventDefault();
                  choose();
                }}
              >
                <Image
                  src={project.image}
                  alt=""
                  fill
                  draggable={false}
                  sizes="(max-width: 860px) 480px, 900px"
                  loading={i < 3 ? "eager" : "lazy"}
                  style={project.focus ? { objectPosition: project.focus } : undefined}
                />
                <span className={styles.label}>
                  {project.name}
                  {project.award && <i>{project.award.replace(/^🏆\s*/, "")}</i>}
                </span>
              </Panel>
            );
          })}
        </div>
      </div>
    </>
  );
}
