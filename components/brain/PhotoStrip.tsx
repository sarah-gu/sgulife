"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef } from "react";
import { tripSlug, type TravelPhoto } from "@/lib/brain";
import { Arrow } from "./DetailLayout";
import { useHash } from "./use-hash";
import styles from "./Travel.module.css";

export default function PhotoStrip({ photos }: { photos: TravelPhoto[] }) {
  const hash = useHash();
  const target = useRef<HTMLElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (hash) target.current?.scrollIntoView({ block: "center", inline: "center" });
  }, [hash]);

  const groups = useMemo(() => {
    const map = new Map<string, TravelPhoto[]>();
    for (const photo of photos) {
      const group = map.get(photo.trip);
      if (group) group.push(photo);
      else map.set(photo.trip, [photo]);
    }
    return Array.from(map, ([trip, photos]) => ({ trip, photos }));
  }, [photos]);

  function move(direction: number) {
    const el = strip.current;
    if (!el) return;
    const images = Array.from(el.children) as HTMLElement[];
    // Go one frame at a time, wrapping at the ends of the strip.
    const next = direction > 0
      ? images.find((image) => image.offsetLeft > el.scrollLeft + 2)
      : images.reverse().find((image) => image.offsetLeft < el.scrollLeft - 2);
    const end = el.scrollWidth - el.clientWidth;
    const left = direction > 0 && end - el.scrollLeft < 2 ? 0 : next?.offsetLeft ?? end;
    el.scrollTo({ left, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }

  return (
    <section className={styles.photos} aria-label="Trip photos">
      <div className={styles.photoHeader}>
        <h2>Photos <span>{photos.length}</span></h2>
        <div className="hd-controls">
          <button type="button" onClick={() => move(-1)} aria-label="Previous photo"><Arrow direction="left" /></button>
          <button type="button" onClick={() => move(1)} aria-label="Next photo"><Arrow /></button>
        </div>
      </div>
      <div className={styles.strip} ref={strip}>
        {groups.map(({ trip, photos }) => photos.map((photo, i) => {
          const slug = i === 0 ? tripSlug(trip) : undefined;
          const linked = slug === hash;
          return (
            <figure id={slug} key={photo.src} className={linked ? "hd-pulse" : undefined} ref={linked ? target : undefined}>
              <div className={styles.frame}>
                <Image src={photo.src} alt={photo.title} fill sizes="(max-width: 720px) 76vw, 340px" />
              </div>
              <figcaption>
                <span className="detail-caption">{trip}</span>
                <span>{photo.title}</span>
                <span>{photo.where}</span>
              </figcaption>
            </figure>
          );
        }))}
      </div>
    </section>
  );
}
