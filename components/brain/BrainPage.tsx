"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  ICE,
  postDay,
  type BrainData,
  type Hub,
  type HubId,
  type SubDot,
} from "@/lib/brain";
import NeuronDetail from "./NeuronDetail";
import NowReadout from "./NowReadout";
import { useIsMobile } from "./use-mobile";

const DREAM_IDLE_MS = 40_000;

const Brain3D = dynamic(() => import("./Brain3D"), { ssr: false });

type SubScreenPos = { id: string; x: number; y: number; z: number };

export default function BrainPage({
  data,
  initialRoute,
}: {
  data: BrainData;
  initialRoute: "brain" | HubId;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const [hoveredSubId, setHoveredSubId] = useState<string | null>(null);
  const [subScreenPositions, setSubScreenPositions] = useState<SubScreenPos[]>(
    [],
  );
  const [nowOpen, setNowOpen] = useState(false);
  const [dreaming, setDreaming] = useState(false);
  const route = initialRoute;
  const router = useRouter();
  const wrapRef = useRef<HTMLDivElement>(null);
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

  const hoveredSub: SubDot | null = hoveredSubId
    ? (data.subDots.find((s) => s.id === hoveredSubId) ?? null)
    : null;
  const hoveredSubScreen = hoveredSubId
    ? (subScreenPositions.find((p) => p.id === hoveredSubId) ?? null)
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
      ref={wrapRef}
      style={{
        position: "absolute",
        inset: 0,
        overflow: "hidden",
        background: `radial-gradient(ellipse at 50% 45%, #0d1830 0%, ${ICE.bg1} 65%, #02040a 100%)`,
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
                "radial-gradient(ellipse at center, transparent 35%, rgba(0,0,0,0.75) 100%)",
              zIndex: 2,
            }}
          />
          {/* The brain fades out behind the intro text at the top and the caption above the nav, so
              its particles and glows don't sit under the words. On a wide screen the fade is a soft
              pool the size of the text, and hubs off to the side of it keep their full glow. */}
          <div
            style={{
              position: "absolute",
              inset: "0 0 auto 0",
              height: isMobile ? 220 : 400,
              pointerEvents: "none",
              background: isMobile
                ? "linear-gradient(to bottom, rgba(3,6,14,0.9) 0%, rgba(3,6,14,0.84) 58%, rgba(3,6,14,0) 100%)"
                : "radial-gradient(ellipse 540px 270px at 50% 120px, rgba(3,6,14,0.92) 0%, rgba(3,6,14,0.88) 55%, rgba(3,6,14,0) 100%)",
              zIndex: 2,
            }}
          />
          <div
            style={{
              position: "absolute",
              inset: "auto 0 0 0",
              height: isMobile ? 150 : 230,
              pointerEvents: "none",
              background: isMobile
                ? "linear-gradient(to top, rgba(3,6,14,0.9) 0%, rgba(3,6,14,0.8) 50%, rgba(3,6,14,0) 100%)"
                : "radial-gradient(ellipse 400px 220px at 50% 100%, rgba(3,6,14,0.92) 0%, rgba(3,6,14,0.84) 55%, rgba(3,6,14,0) 100%)",
              zIndex: 2,
            }}
          />
          <Grain />

          <Brain3D
            hubs={data.hubs}
            subDots={data.subDots}
            onHubHover={setHover}
            onHubClick={onHubClick}
            onSubHover={setHoveredSubId}
            onSubClick={onSubClick}
            onSubScreenUpdate={setSubScreenPositions}
            activeHub={hover}
            expandedHub={null}
            hoveredSubId={hoveredSubId}
            dreaming={dreaming}
          />

          <button
            type="button"
            aria-label={nowOpen ? "close now readout" : "open now readout"}
            aria-expanded={nowOpen}
            data-now-trigger
            onClick={() => setNowOpen((v) => !v)}
            style={{
              position: "absolute",
              top: isMobile ? 16 : 28,
              left: isMobile ? 18 : 36,
              zIndex: 5,
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: 0,
              margin: 0,
              background: "transparent",
              border: "none",
              cursor: "pointer",
              fontFamily: "inherit",
              outline: "none",
            }}
          >
            <span
              style={{
                width: 6,
                height: 6,
                borderRadius: 3,
                background: ICE.accent,
                boxShadow: `0 0 12px ${ICE.accent}`,
              }}
            />
            <span
              style={{
                fontSize: 11,
                letterSpacing: 2.6,
                textTransform: "lowercase",
                color: ICE.low,
                fontWeight: 400,
                fontFamily: "ui-monospace, 'SF Mono', Menlo, monospace",
              }}
            >
              sgu-brain
            </span>
          </button>

          {nowOpen && (
            <NowReadout
              now={data.now}
              onClose={() => setNowOpen(false)}
              isMobile={isMobile}
            />
          )}

          <div
            style={{
              position: "absolute",
              top: isMobile ? 16 : 28,
              right: isMobile ? 18 : 36,
              zIndex: 5,
              textAlign: "right",
              fontSize: isMobile ? 9 : 10,
              letterSpacing: 1.4,
              textTransform: "uppercase",
              color: ICE.low,
            }}
          >
            <div>{today || "\u00a0"}</div>
            <div
              style={{
                marginTop: 6,
                display: "flex",
                justifyContent: "flex-end",
                alignItems: "center",
                gap: 6,
              }}
            >
              {data.details.about.links.map((link, i) => (
                <span
                  key={link.label}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  {i > 0 && <span style={{ opacity: 0.4 }}>·</span>}
                  <a
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      color: "inherit",
                      textDecoration: "none",
                      opacity: 0.7,
                      letterSpacing: 1.4,
                    }}
                  >
                    {link.label.toLowerCase()}
                  </a>
                </span>
              ))}
            </div>
          </div>

          <div
            style={{
              position: "absolute",
              left: "50%",
              top: isMobile ? 52 : 64,
              transform: "translateX(-50%)",
              zIndex: 4,
              textAlign: "center",
              pointerEvents: "none",
              opacity: dreaming ? 0.4 : hover === null ? 1 : 0.4,
              transition: "opacity 0.4s ease",
              width: "min(640px, calc(100vw - 32px))",
            }}
          >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: isMobile ? 10 : 14,
                  fontFamily: "var(--font-serif)",
                  fontSize: isMobile ? 26 : 38,
                  lineHeight: 1.05,
                  fontWeight: 300,
                  color: ICE.hi,
                  letterSpacing: -0.4,
                  fontStyle: "italic",
                }}
              >
                <span>hi, I&rsquo;m sarah gu</span>
                <Image
                  src="/sgu/sarahgu.jpg"
                  alt="Sarah Gu"
                  width={isMobile ? 38 : 52}
                  height={isMobile ? 38 : 52}
                  sizes="52px"
                  style={{
                    width: isMobile ? 38 : 52,
                    height: isMobile ? 38 : 52,
                    borderRadius: "50%",
                    objectFit: "cover",
                    border: "0.5px solid rgba(156, 213, 255, 0.3)",
                    boxShadow:
                      "0 0 24px rgba(156, 213, 255, 0.2), inset 0 0 0 1px rgba(220, 238, 255, 0.08)",
                    flexShrink: 0,
                  }}
                />
              </div>
              <div
                style={{
                  fontFamily: "var(--font-sans)",
                  fontSize: isMobile ? 12 : 14,
                  lineHeight: 1.5,
                  color: "rgba(220, 238, 255, 0.9)",
                  fontWeight: 400,
                  letterSpacing: 0.2,
                  maxWidth: 560,
                  margin: isMobile ? "8px auto 0" : "12px auto 0",
                  textWrap: "balance",
                }}
              >
                software engineer in san francisco. building something new.
              </div>
              {!isMobile && (
                <div
                  style={{
                    marginTop: 18,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 16,
                    opacity: 0.8,
                  }}
                >
                  {[
                    { src: "/sgu/columbia.svg", alt: "Columbia", h: 30, w: 39 },
                    { src: "/sgu/neo.png", alt: "Neo", h: 18, w: 43 },
                    { src: "/sgu/citadel-strip.png", alt: "Citadel Securities", h: 24, w: 49 },
                    { src: "/sgu/microsoft.svg", alt: "Microsoft", h: 18, w: 84 },
                    { src: "/sgu/meta.svg", alt: "Meta", h: 16, w: 79 },
                    { src: "/sgu/mitre.svg", alt: "MITRE", h: 14, w: 49 },
                  ].map((logo, i, arr) => (
                    <span
                      key={logo.alt}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 16,
                      }}
                    >
                      <Image
                        src={logo.src}
                        alt={logo.alt}
                        width={logo.w}
                        height={logo.h}
                        style={{
                          height: logo.h,
                          width: "auto",
                          objectFit: "contain",
                          filter: "brightness(0) invert(1)",
                        }}
                      />
                      {i < arr.length - 1 && (
                        <span
                          style={{
                            color: ICE.low,
                            opacity: 0.5,
                            fontSize: 10,
                          }}
                        >
                          ·
                        </span>
                      )}
                    </span>
                  ))}
                </div>
              )}
              <div
                style={{
                  fontSize: isMobile ? 10 : 11,
                  letterSpacing: 2.2,
                  textTransform: "uppercase",
                  color: ICE.mid,
                  marginTop: isMobile ? 10 : 14,
                  fontWeight: 400,
                }}
              >
                {isMobile
                  ? "tap a glowing region"
                  : "click a glowing region to explore"}
              </div>
          </div>

          {hover === null && !isMobile && (
            <div
              key={dreaming ? "dreaming" : "default"}
              style={{
                position: "absolute",
                left: "50%",
                bottom: 134,
                transform: "translateX(-50%)",
                zIndex: 3,
                pointerEvents: "none",
                fontSize: 11,
                letterSpacing: 2.2,
                textTransform: "uppercase",
                color: ICE.mid,
                fontWeight: 400,
                display: "flex",
                alignItems: "center",
                gap: 12,
                animation: "caption-fade 0.6s ease",
              }}
            >
              <span
                style={{
                  width: 30,
                  height: 0.5,
                  background: ICE.hairline,
                }}
              />
              {dreaming ? "dreaming" : "drag to rotate · click a hub"}
              <span
                style={{
                  width: 30,
                  height: 0.5,
                  background: ICE.hairline,
                }}
              />
            </div>
          )}

          {hover !== null && (
            <HoverChip hub={data.hubs[hover]} compact={isMobile} />
          )}

          {hoveredSub && hoveredSubScreen && (
            <SubHoverChip
              sub={hoveredSub}
              details={data.details}
              x={hoveredSubScreen.x}
              y={hoveredSubScreen.y}
            />
          )}

          <HubNav
            hubs={data.hubs}
            hovered={hover}
            onHoverHub={setHover}
            onPickHub={(idx) => router.push(`/${data.hubs[idx].id}`)}
            compact={isMobile}
          />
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

function HoverChip({ hub, compact = false }: { hub: Hub; compact?: boolean }) {
  return (
    <div
      style={{
        position: "absolute",
        bottom: compact ? 96 : 112,
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 4,
        pointerEvents: "none",
        padding: compact ? "8px 14px" : "10px 18px",
        background: "rgba(12, 20, 36, 0.65)",
        backdropFilter: "blur(20px) saturate(140%)",
        WebkitBackdropFilter: "blur(20px) saturate(140%)",
        border: `0.5px solid ${ICE.hairline}`,
        borderRadius: 999,
        display: "flex",
        alignItems: "center",
        gap: compact ? 10 : 14,
        maxWidth: "calc(100vw - 32px)",
        animation: "chip-in 0.3s ease",
      }}
    >
      <div
        style={{
          width: 6,
          height: 6,
          borderRadius: 3,
          background: ICE.accent,
          boxShadow: `0 0 10px ${ICE.accent}`,
        }}
      />
      <span
        style={{
          fontFamily: "var(--font-serif)",
          fontSize: 16,
          color: ICE.hi,
          letterSpacing: 0.3,
        }}
      >
        {hub.label}
      </span>
      {!compact && (
        <span
          style={{
            fontSize: 10,
            color: ICE.accent,
            opacity: 0.65,
            letterSpacing: 1.4,
            textTransform: "uppercase",
            fontFamily: "ui-monospace, monospace",
          }}
        >
          {hub.region}
        </span>
      )}
      <span
        style={{
          fontSize: 11,
          color: ICE.accent,
          opacity: 0.85,
          letterSpacing: 0.8,
        }}
      >
        {hub.stat}
      </span>
      {!compact && (
        <span style={{ fontSize: 11, color: ICE.low, fontStyle: "italic" }}>
          · {hub.recent}
        </span>
      )}
    </div>
  );
}

function SubHoverChip({
  sub,
  details,
  x,
  y,
}: {
  sub: SubDot;
  details: BrainData["details"];
  x: number;
  y: number;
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
      thumb = e.logo;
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
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        transform: "translate(-50%, calc(-100% - 18px))",
        zIndex: 6,
        pointerEvents: "none",
        padding: "10px 14px 10px 12px",
        background: "rgba(12, 20, 36, 0.78)",
        backdropFilter: "blur(20px) saturate(140%)",
        WebkitBackdropFilter: "blur(20px) saturate(140%)",
        border: `0.5px solid ${ICE.hairline}`,
        borderRadius: 12,
        display: "flex",
        alignItems: "center",
        gap: 12,
        maxWidth: 320,
        boxShadow:
          "0 12px 32px rgba(0,0,0,0.55), inset 0 1px 0 rgba(220,238,255,0.05)",
        animation: "sub-chip-in 0.18s ease",
      }}
    >
      {thumb && (
        <div
          style={{
            position: "relative",
            width: 36,
            height: 36,
            flex: "0 0 36px",
            borderRadius: 8,
            overflow: "hidden",
            border: "0.5px solid rgba(156,213,255,0.18)",
            background: "rgba(0,0,0,0.3)",
          }}
        >
          <Image
            src={thumb}
            alt={title}
            fill
            sizes="36px"
            style={{ objectFit: "cover" }}
          />
        </div>
      )}
      <div style={{ minWidth: 0 }}>
        <div
          style={{
            fontFamily: "var(--font-serif)",
            fontSize: 14,
            color: ICE.hi,
            letterSpacing: 0.2,
            lineHeight: 1.2,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {title}
        </div>
        {subtitle && (
          <div
            style={{
              fontSize: 11,
              color: ICE.low,
              marginTop: 2,
              lineHeight: 1.35,
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}
          >
            {subtitle}
          </div>
        )}
      </div>
    </div>
  );
}

function HubNav({
  hubs,
  hovered,
  onHoverHub,
  onPickHub,
  compact = false,
}: {
  hubs: Hub[];
  hovered: number | null;
  onHoverHub: (idx: number | null) => void;
  onPickHub: (idx: number) => void;
  compact?: boolean;
}) {
  return (
    <div
      style={{
        position: "absolute",
        bottom: compact ? 8 : 32,
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 5,
        display: "flex",
        alignItems: "stretch",
        gap: compact ? 4 : 6,
        padding: compact ? "5px 6px" : "8px 10px",
        background: "rgba(12, 20, 36, 0.62)",
        backdropFilter: "blur(24px) saturate(140%)",
        WebkitBackdropFilter: "blur(24px) saturate(140%)",
        border: `0.5px solid ${ICE.hairline}`,
        borderRadius: 999,
        boxShadow:
          "0 12px 32px rgba(0,0,0,0.5), inset 0 1px 0 rgba(220,238,255,0.05)",
        maxWidth: "calc(100vw - 16px)",
        flexWrap: "nowrap",
        justifyContent: "center",
      }}
    >
      {hubs.map((h, i) => {
        const active = i === hovered;
        return (
          <button
            key={h.id}
            data-hub-idx={i}
            onMouseEnter={() => onHoverHub(i)}
            onMouseLeave={() => onHoverHub(null)}
            onFocus={() => onHoverHub(i)}
            onBlur={() => onHoverHub(null)}
            onClick={() => onPickHub(i)}
            style={{
              padding: compact ? "8px 10px" : "8px 14px", // five hubs have to fit a 360px-wide phone
              borderRadius: 999,
              border: active
                ? `0.5px solid ${ICE.accent}`
                : "0.5px solid transparent",
              background: active ? "rgba(156, 213, 255, 0.16)" : "transparent",
              color: active ? ICE.hi : ICE.mid,
              fontSize: compact ? 11 : 12.5,
              fontFamily: "inherit",
              letterSpacing: compact ? 0.2 : 0.2,
              cursor: "pointer",
              transition: "all 0.2s ease",
              boxShadow: active
                ? "inset 0 0 12px rgba(156,213,255,0.08), 0 0 16px rgba(156,213,255,0.18)"
                : "none",
              whiteSpace: "nowrap",
              textAlign: "center",
            }}
          >
            {h.label.toLowerCase()}
          </button>
        );
      })}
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
