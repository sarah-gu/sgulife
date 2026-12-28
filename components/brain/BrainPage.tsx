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
              zIndex: 6, // Above the date row, which spans the trigger on narrow screens.
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: 6,
              margin: -6,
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
                fontFamily: "var(--font-serif)",
                fontSize: isMobile ? 17 : 19,
                fontStyle: "italic",
                fontWeight: 400,
                lineHeight: 1,
                color: ICE.mid,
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
            <div className="date-row">
              <ThemeToggle />
              {today || "\u00a0"}
            </div>
            <div
              style={{
                marginTop: 6,
                display: "flex",
                justifyContent: "flex-end",
                alignItems: "center",
                gap: 6,
              }}
            >
              {headerLinks.map((link, i) => (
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
                      opacity: "var(--link-opacity)",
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
                    border: "0.5px solid rgba(var(--accent-rgb),0.3)",
                    boxShadow:
                      "0 0 24px rgba(var(--accent-rgb),0.2), inset 0 0 0 1px rgba(220, 238, 255, 0.08)",
                    flexShrink: 0,
                  }}
                />
              </div>
              <div
                style={{
                  fontFamily: "var(--font-sans)",
                  fontSize: isMobile ? 12 : 13,
                  lineHeight: 1.5,
                  color: ICE.mid,
                  fontWeight: 300,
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
                    opacity: 0.55,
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
                          filter: "var(--logo-filter)",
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
              {/* A phone has no caption under the brain, so the hint sits here. */}
              {isMobile && (
                <div
                  style={{
                    fontSize: 9,
                    letterSpacing: 2.4,
                    textTransform: "uppercase",
                    color: ICE.low,
                    marginTop: 10,
                    fontWeight: 400,
                  }}
                >
                  tap a glowing region
                </div>
              )}
          </div>

          {hover === null && !hoveredSub && !isMobile && (
            <div
              key={dreaming ? "dreaming" : "default"}
              style={{
                position: "absolute",
                left: "50%",
                bottom: 134,
                transform: "translateX(-50%)",
                zIndex: 3,
                pointerEvents: "none",
                fontSize: 10,
                letterSpacing: 2.4,
                textTransform: "uppercase",
                color: ICE.low,
                fontWeight: 400,
                display: "flex",
                alignItems: "center",
                gap: 12,
                textShadow: "var(--label-shadow)",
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
              {dreaming ? "dreaming" : "drag to rotate · click a dot"}
              <span
                style={{
                  width: 30,
                  height: 0.5,
                  background: ICE.hairline,
                }}
              />
            </div>
          )}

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
      {!compact && <span className="detail-caption">{hub.region}</span>}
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
