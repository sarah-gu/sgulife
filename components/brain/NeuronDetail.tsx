"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useEffect } from "react";
import { DetailLayout, HubTitle } from "./DetailLayout";
import BlogCarousel from "./BlogCarousel";
import ExperienceTimeline from "./ExperienceTimeline";
import ProjectShelf from "./ProjectShelf";
import {
  ICE,
  type BlogDetail,
  type DetailContent,
  type ExperienceItem,
  type Hub,
  type HubId,
  type ProjectItem,
  type SchoolDetail,
  type AboutDetail,
  type TravelDetail,
} from "@/lib/brain";

const TravelMap = dynamic(() => import("./TravelMap"), {
  ssr: false,
  loading: () => (
    <div
      style={{
        width: "100%",
        aspectRatio: "980 / 480",
        borderRadius: 16,
        border: "0.5px solid rgba(var(--accent-rgb),0.16)",
        background: "rgba(var(--panel-rgb),0.6)",
      }}
    />
  ),
});

const PhotoStrip = dynamic(() => import("./PhotoStrip"), { ssr: false });

const SPELL = [
  "zero",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
];
const spellOut = (n: number) => (n < 10 ? SPELL[n] : String(n));

type Props = {
  hubId: HubId;
  hubLabel: string;
  hubRegion: string;
  details: DetailContent;
  hubs: Hub[];
  onBack: () => void;
  onNavigate: (id: HubId) => void;
};

export default function NeuronDetail({
  hubId,
  hubLabel,
  hubRegion,
  details,
  hubs,
  onBack,
  onNavigate,
}: Props) {
  const idx = hubs.findIndex((h) => h.id === hubId);
  const prev = idx >= 0 ? hubs[(idx - 1 + hubs.length) % hubs.length] : null;
  const next = idx >= 0 ? hubs[(idx + 1) % hubs.length] : null;

  useEffect(() => {
    if (typeof window === "undefined") return;
    const hash = window.location.hash.replace(/^#/, "");
    if (!hash) return;
    const handle = window.setTimeout(() => {
      const el = document.querySelector<HTMLElement>(
        `[data-slug="${CSS.escape(hash)}"]`,
      );
      if (!el) return;
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.classList.add("hd-pulse");
      window.setTimeout(() => el.classList.remove("hd-pulse"), 1600);
    }, 320);
    return () => window.clearTimeout(handle);
  }, [hubId]);

  return (
    <DetailLayout hubId={hubId} hubLabel={hubLabel} hubRegion={hubRegion} onBack={onBack}>
      {hubId === "about" && <AboutView about={details.about} />}
      {hubId === "experience" && (
        <ExperienceView items={details.experience} schools={details.schools} asOf={details.asOf} />
      )}
      {hubId === "projects" && <ProjectsView items={details.projects} />}
      {hubId === "travel" && <TravelView travel={details.travel} />}
      {hubId === "blog" && <BlogView blog={details.blog} />}
      {prev && next && (
        <NeuronFooter prev={prev} next={next} onNavigate={onNavigate} />
      )}
    </DetailLayout>
  );
}

function NeuronFooter({
  prev,
  next,
  onNavigate,
}: {
  prev: Hub;
  next: Hub;
  onNavigate: (id: HubId) => void;
}) {
  return (
    <div
      className="hd-pad"
      style={{
        position: "fixed",
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 20,
        paddingTop: 14,
        paddingBottom: "calc(14px + env(safe-area-inset-bottom, 0px))",
        background:
          "linear-gradient(0deg, rgba(var(--bar-rgb),0.94) 0%, rgba(var(--bar-rgb),0.82) 65%, rgba(var(--bar-rgb),0.55) 100%)",
        backdropFilter: "blur(16px) saturate(140%)",
        WebkitBackdropFilter: "blur(16px) saturate(140%)",
        borderTop: "0.5px solid rgba(var(--accent-rgb),0.14)",
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: 16,
      }}
    >
      <NeuronFooterLink direction="prev" hub={prev} onNavigate={onNavigate} />
      <NeuronFooterLink direction="next" hub={next} onNavigate={onNavigate} />
    </div>
  );
}

function NeuronFooterLink({
  direction,
  hub,
  onNavigate,
}: {
  direction: "prev" | "next";
  hub: Hub;
  onNavigate: (id: HubId) => void;
}) {
  const isNext = direction === "next";
  return (
    <button
      onClick={() => onNavigate(hub.id)}
      style={{
        background: "transparent",
        border: "none",
        cursor: "pointer",
        padding: 0,
        textAlign: isNext ? "right" : "left",
        color: "inherit",
        fontFamily: "inherit",
        display: "flex",
        flexDirection: "column",
        alignItems: isNext ? "flex-end" : "flex-start",
        gap: 4,
      }}
    >
      <span className="hd-eyebrow">{isNext ? "next →" : "← previous"}</span>
      <span
        style={{
          fontFamily: "var(--font-serif)",
          fontSize: 24,
          fontWeight: 400,
          color: ICE.hi,
          letterSpacing: -0.2,
        }}
      >
        {hub.label.toLowerCase()}
      </span>
    </button>
  );
}

// ── About ───────────────────────────────────────────────────────────────
function AboutView({ about }: { about: AboutDetail }) {
  return (
    <>
      <div className="hd-pad">
        <div className="hd-about-stack">
          <div
            style={{
              position: "relative",
              width: 140,
              height: 140,
              borderRadius: "50%",
              overflow: "hidden",
              border: "0.5px solid rgba(var(--accent-rgb),0.3)",
              boxShadow:
                "0 0 32px rgba(var(--accent-rgb),0.18), inset 0 0 0 1px rgba(220,238,255,0.06)",
              flexShrink: 0,
            }}
          >
            <Image
              src={about.photo}
              alt={about.name}
              fill
              priority
              sizes="140px"
              style={{ objectFit: "cover" }}
            />
          </div>

          <h1
            style={{
              fontFamily: "var(--font-serif)",
              fontSize: 34,
              fontWeight: 400,
              lineHeight: 1.1,
              letterSpacing: -0.4,
              color: ICE.hi,
              margin: "22px 0 6px",
            }}
          >
            {about.name}
          </h1>
          <div
            style={{
              fontFamily: "var(--font-serif)",
              fontSize: 16,
              fontStyle: "italic",
              color: "var(--body)",
              letterSpacing: 0.1,
            }}
          >
            {about.tagline}
          </div>
          <div
            style={{
              marginTop: 10,
              display: "flex",
              alignItems: "center",
              gap: 8,
              fontSize: 11,
              color: "var(--muted)",
              letterSpacing: 1.6,
              textTransform: "uppercase",
            }}
          >
            <span
              style={{
                width: 5,
                height: 5,
                borderRadius: 3,
                background: ICE.accent,
                boxShadow: `0 0 8px ${ICE.accent}`,
              }}
            />
            <span>based in san francisco</span>
          </div>

          <div className="hd-about-rule" />

          <div
            style={{
              width: "100%",
              textAlign: "left",
              fontSize: 16,
              lineHeight: 1.7,
              color: "var(--body)",
              textWrap: "pretty",
            }}
          >
            {about.paragraphs.map((p, i) => (
              <p key={i} style={{ marginBottom: 18 }}>{p}</p>
            ))}
            <section className="pt-1">
              <h2 className="hd-eyebrow mb-2">What I’m into</h2>
              <p>{about.interests}</p>
              <Link
                href="/books"
                className="group mt-2 inline-flex items-center gap-2 py-1 text-sm focus-visible:outline-(--accent)"
                style={{ color: ICE.accent }}
              >
                <svg aria-hidden="true" width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round">
                  <path d="M2 3h3v14H2zM7 5h3v12H7zM12 4l3-1 4 13-3 1z" />
                </svg>
                <span className="group-hover:underline">my bookshelf</span>
                <span aria-hidden="true">→</span>
              </Link>
            </section>
          </div>

          <div className="hd-about-rule" />

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "center",
              gap: 8,
            }}
          >
            {about.links.map((l) => (
              <a
                key={l.label}
                className="hd-social-pill"
                href={l.href}
                target="_blank"
                rel="noopener noreferrer"
              >
                {l.label.toLowerCase()}
                <span style={{ color: ICE.accent, opacity: 0.6, fontSize: 10 }}>↗</span>
              </a>
            ))}
          </div>

          <div
            style={{
              marginTop: 24,
              fontSize: 13,
              color: "var(--muted)",
              fontStyle: "italic",
              letterSpacing: 0.2,
            }}
          >
            always open to a coffee.{" "}
            <a
              href={about.links[0]?.href}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                color: ICE.accent,
                textDecoration: "none",
                borderBottom: `0.5px solid ${ICE.accent}`,
                paddingBottom: 1,
                fontStyle: "normal",
              }}
            >
              {about.contactCta.toLowerCase()} →
            </a>
          </div>
        </div>
      </div>
    </>
  );
}

// ── Experience ──────────────────────────────────────────────────────────
function ExperienceView({ items, schools, asOf }: { items: ExperienceItem[]; schools: SchoolDetail[]; asOf: string }) {
  // The timeline lays out its own heading, in the empty corner of the chart.
  return (
    <ExperienceTimeline
      items={items}
      schools={schools}
      asOf={asOf}
      eyebrow={`${spellOut(items.length)} roles`}
      headline="Past roles."
    />
  );
}

// ── Projects ────────────────────────────────────────────────────────────
function ProjectsView({ items }: { items: ProjectItem[] }) {
  // The shelf lays out its own heading, at the foot of the space beside the panels.
  return <ProjectShelf items={items} eyebrow={`${spellOut(items.length)} builds`} headline="Projects." />;
}

// ── Travel ──────────────────────────────────────────────────────────────
function TravelView({ travel }: { travel: TravelDetail }) {
  return (
    <>
      <style>{`
        .travel-stack {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }
        .travel-photos {
          height: 360px;
        }
        @media (max-width: 720px) {
          .travel-photos {
            height: 320px;
          }
        }
      `}</style>
      <HubTitle
        eyebrow={`${spellOut(travel.visited.length)} countries`}
        headline={travel.headline}
      />
      <div className="hd-pad" style={{ paddingBottom: 80 }}>
        <div className="travel-stack">
          <div style={{ minWidth: 0 }}>
            <TravelMap home={travel.home} visited={travel.visited} />
          </div>
          <div className="travel-photos">
            <PhotoStrip photos={travel.photos} />
          </div>
        </div>
      </div>
    </>
  );
}

// ── Blog ────────────────────────────────────────────────────────────────
function BlogView({ blog }: { blog: BlogDetail }) {
  const n = blog.posts.length;
  return (
    <>
      <HubTitle
        eyebrow={`${spellOut(n)} ${n === 1 ? "post" : "posts"}`}
        headline={blog.headline}
      />
      <div className="hd-pad" style={{ paddingBottom: 80 }}>
        <BlogCarousel posts={blog.posts} home={blog.home} />
      </div>
    </>
  );
}
