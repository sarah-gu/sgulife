"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import {
  ICE,
  postDay,
  type BrainData,
  type Hub,
  type HubId,
  type SubDot,
} from "@/lib/brain";
import ThemeToggle from "@/components/ThemeToggle";
import NeuronDetail from "./NeuronDetail";
import NowReadout from "./NowReadout";
import { useIsMobile } from "./use-mobile";

const DREAM_IDLE_MS = 40_000;

const Brain3D = dynamic(() => import("./Brain3D"), { ssr: false });

export default function BrainPage({
  data,
  initialRoute,
}: {
  data: BrainData;
  initialRoute: "brain" | HubId;
}) {
  const [hover, setHover] = useState<number | "photos" | null>(null);
  const [hoveredSubId, setHoveredSubId] = useState<string | null>(null);
  const [nowOpen, setNowOpen] = useState(false);
  const [dreaming, setDreaming] = useState(false);
  const route = initialRoute;
  const router = useRouter();
  const isMobile = useIsMobile();

  // Idle → dream mode (only on brain hub page).
  useEffect(() => {
    if (route !== "brain") return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const reset = () => {
      setDreaming(false);
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => setDreaming(true), DREAM_IDLE_MS);
    };
    const events: Array<keyof WindowEventMap> = [
      "pointermove",
      "pointerdown",
      "touchstart",
      "keydown",
      "wheel",
      "scroll",
    ];
    events.forEach((ev) => window.addEventListener(ev, reset, { passive: true }));
    reset();
    return () => {
      events.forEach((ev) => window.removeEventListener(ev, reset));
      if (timer) clearTimeout(timer);
    };
  }, [route]);

  const onHubClick = (idx: number) => {
    router.push(`/${data.hubs[idx].id}`);
  };

  const navPreview = (target: number | "photos") => {
    const show = () => {
      setHoveredSubId(null);
      setHover(target);
    };
    const hide = () => setHover(null);
    return { onMouseEnter: show, onMouseLeave: hide, onFocus: show, onBlur: hide };
  };

  const onSubClick = (info: {
    id: string;
    slug: string;
    parentId: string;
    parentIdx: number;
  }) => {
    if (info.parentId === "about") {
      const link = data.details.about.links.find(
        (l) => l.label.toLowerCase() === info.slug.toLowerCase(),
      );
      if (link?.href) {
        window.open(link.href, "_blank", "noopener,noreferrer");
        return;
      }
    }
    router.push(`/${info.parentId}#${info.slug}`);
  };

  const headerLinks = data.details.about.links.filter(
    (link) => link.label !== "Instagram",
  );
  const hoveredSub: SubDot | null = hoveredSubId
    ? (data.subDots.find((s) => s.id === hoveredSubId) ?? null)
    : null;

  // Client-only. The page is prerendered at build time, so computing the
  // date during render bakes the build date into the HTML and trips a
  // hydration mismatch on every later visit. Server snapshot is empty.
  const today = useSyncExternalStore(
    subscribeNoop,
    getTodayLabel,
    () => "",
  );

  return (
    <div
      className={route === "brain" ? "brain-home" : undefined}
      style={{
        position: "absolute",
        inset: 0,
        overflow: "hidden",
        background: `radial-gradient(ellipse at 50% 45%, var(--center) 0%, ${ICE.bg1} 65%, var(--edge) 100%)`,
        color: ICE.mid,
        fontFamily: "var(--font-sans)",
      }}
    >
      {route === "brain" ? (
        <>
          <div
            style={{
              position: "absolute",
              inset: 0,
              pointerEvents: "none",
              background:
                "radial-gradient(ellipse at center, transparent 35%, var(--vignette) 100%)",
              zIndex: 2,
            }}
          />
          <Grain />

          <button
            type="button"
            aria-label={nowOpen ? "close now readout" : "open now readout"}
            aria-expanded={nowOpen}
            data-now-trigger
            onClick={() => setNowOpen((v) => !v)}
          >
            sgu
          </button>

          {nowOpen && (
            <NowReadout now={data.now} onClose={() => setNowOpen(false)} />
          )}

          <div className="date-row">
            {today || "\u00a0"}
            <ThemeToggle />
          </div>
          <div className="brain-social">
            {headerLinks.map((link) => (
              <a key={link.label} href={link.href} target="_blank" rel="noopener noreferrer">
                {link.label.toLowerCase()}
              </a>
            ))}
          </div>

          <div className="brain-intro" style={{ opacity: dreaming || hover !== null ? 0.4 : 1 }}>
            <h1>
              hi, I&rsquo;m sarah gu
              <Image src="/sgu/sarahgu.jpg" alt="" width={56} height={56} sizes="56px" priority />
            </h1>
            <p>software engineer in san francisco.</p>
          </div>

          <div className="brain-scene">
            <Brain3D
              hubs={data.hubs}
              subDots={data.subDots}
              onHubHover={setHover}
              onHubClick={onHubClick}
              onSubHover={setHoveredSubId}
              onSubClick={onSubClick}
              activeHub={typeof hover === "number" ? hover : null}
              hoveredSubId={hoveredSubId}
              dreaming={dreaming}
            />

            {hover === "photos" ? (
              <div className="brain-preview">
                <div className="brain-preview-title">Photos</div>
                <div>photos.sgu.life</div>
              </div>
            ) : hover !== null ? (
              <HubPreview key={hover} hub={data.hubs[hover]} compact={isMobile} />
            ) : hoveredSub && (
              <SubPreview key={hoveredSub.id} sub={hoveredSub} details={data.details} />
            )}
          </div>

          <p
            className="brain-hint"
            aria-hidden={dreaming || hover !== null || !!hoveredSub}
          >
            drag to rotate · <span className="mouse-action">click</span>
            <span className="touch-action">tap</span> to explore
          </p>

          <nav className="hub-nav" aria-label="Main">
            {data.hubs.map((hub, i) => (
              <Link
                key={hub.id}
                href={`/${hub.id}`}
                prefetch={false}
                data-hub-idx={i}
                data-active={hover === i}
                {...navPreview(i)}
              >
                {hub.label.toLowerCase()}
              </Link>
            ))}
            <a
              href="https://photos.sgu.life"
              target="_blank"
              rel="noopener noreferrer"
              {...navPreview("photos")}
            >
              photos
            </a>
          </nav>
        </>
      ) : (
        <NeuronDetail
          hubId={route}
          hubLabel={data.hubs.find((h) => h.id === route)?.label ?? route}
          hubRegion={data.hubs.find((h) => h.id === route)?.region ?? ""}
          details={data.details}
          hubs={data.hubs}
          onBack={() => router.push("/")}
          onNavigate={(id) => router.push(`/${id}`)}
        />
      )}
    </div>
  );
}

function subscribeNoop() {
  return () => {};
}

function getTodayLabel() {
  return new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
}

function HubPreview({ hub, compact }: { hub: Hub; compact: boolean }) {
  return (
    <div className="brain-preview">
      <div className="brain-preview-title">{hub.label}</div>
      <div>
        {hub.stat}
        {!compact && hub.recent && <> · {hub.recent}</>}
      </div>
    </div>
  );
}

function SubPreview({
  sub,
  details,
}: {
  sub: SubDot;
  details: BrainData["details"];
}) {
  let thumb: string | null = null;
  let title = sub.label;
  let subtitle = "";

  if (sub.kind === "project") {
    const p = details.projects.find((pr) => pr.slug === sub.slug);
    if (p) {
      thumb = p.image;
      title = p.name;
      subtitle = p.description;
    }
  } else if (sub.kind === "experience") {
    const e = details.experience.find((ex) => ex.slug === sub.slug);
    if (e) {
      thumb = e.logo ?? null;
      title = e.company;
      subtitle = `${e.role} · ${e.dates}`;
    }
  } else if (sub.kind === "trip") {
    const photos = details.travel.photos.filter((p) => p.trip === sub.label);
    thumb = photos[0]?.src ?? null;
    title = sub.label;
    const wheres = Array.from(new Set(photos.map((p) => p.where)));
    subtitle = wheres.join(" · ");
  } else if (sub.kind === "post") {
    const post = details.blog.posts.find((p) => p.slug === sub.slug);
    if (post) {
      thumb = post.image || null;
      title = post.title;
      subtitle = [postDay(post.date), post.subtitle].filter(Boolean).join(" · ");
    }
  } else if (sub.kind === "link") {
    const link = details.about.links.find(
      (l) => l.label.toLowerCase() === sub.slug.toLowerCase(),
    );
    title = sub.label;
    if (link?.href) {
      try {
        const u = new URL(link.href);
        subtitle = `${u.hostname.replace(/^www\./, "")}${u.pathname.replace(/\/$/, "")}`;
      } catch {
        subtitle = link.href;
      }
    }
  }

  return (
    <div className="brain-preview">
      {thumb && (
        <Image
          src={thumb}
          alt=""
          width={40}
          height={40}
          style={{ width: 40, height: 40, objectFit: "cover" }}
        />
      )}
      <div className="brain-preview-title">{title}</div>
      {subtitle && <div className="brain-preview-subtitle">{subtitle}</div>}
    </div>
  );
}

function Grain() {
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        mixBlendMode: "overlay",
        opacity: 0.12,
        zIndex: 3,
        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.5'/%3E%3C/svg%3E")`,
      }}
    />
  );
}
