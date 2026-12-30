"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import PhotoStrip from "./PhotoStrip";
import { Arrow, DetailLayout, HubTitle } from "./DetailLayout";
import BlogCarousel from "./BlogCarousel";
import ExperienceTimeline from "./ExperienceTimeline";
import ProjectShelf from "./ProjectShelf";
import {
  spellOut,
  type DetailContent,
  type Hub,
  type HubId,
  type AboutDetail,
} from "@/lib/brain";
import styles from "./NeuronDetail.module.css";
import travelStyles from "./Travel.module.css";

const TravelMap = dynamic(() => import("./TravelMap"), {
  ssr: false,
  loading: () => <div className={travelStyles.map} />,
});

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
  const prev = hubs[(idx - 1 + hubs.length) % hubs.length];
  const next = hubs[(idx + 1) % hubs.length];
  const { experience, projects, travel, blog } = details;
  const footer = (
    <nav className="hd-bar hd-footer" aria-label="More sections">
      <button type="button" onClick={() => onNavigate(prev.id)} aria-label={`Previous section, ${prev.label}`}>
        <Arrow direction="left" /> {prev.label.toLowerCase()}
      </button>
      <button type="button" onClick={() => onNavigate(next.id)} aria-label={`Next section, ${next.label}`}>
        {next.label.toLowerCase()} <Arrow />
      </button>
    </nav>
  );

  return (
    <DetailLayout hubId={hubId} hubLabel={hubLabel} hubRegion={hubRegion} onBack={onBack} footer={footer}>
      {hubId === "about" && <AboutView about={details.about} />}
      {hubId === "experience" && (
        <ExperienceTimeline
          items={experience}
          schools={details.schools}
          asOf={details.asOf}
          eyebrow={`${spellOut(experience.length)} roles`}
          headline="Experience."
        />
      )}
      {hubId === "projects" && (
        <ProjectShelf items={projects} eyebrow={`${spellOut(projects.length)} projects`} headline="Projects." />
      )}
      {hubId === "travel" && (
        <>
          <div className={travelStyles.atlas}>
            <HubTitle eyebrow={`${spellOut(travel.visited.length)} countries`} headline={travel.headline} />
            <TravelMap home={travel.home} visited={travel.visited} />
          </div>
          <PhotoStrip photos={travel.photos} />
        </>
      )}
      {hubId === "blog" && (
        <>
          <HubTitle eyebrow={`${spellOut(blog.posts.length)} ${blog.posts.length === 1 ? "post" : "posts"}`} headline={blog.headline}>
            <a className="hd-link" href={blog.home} target="_blank" rel="noopener noreferrer">
              Substack <Arrow direction="out" />
            </a>
          </HubTitle>
          <BlogCarousel posts={blog.posts} />
        </>
      )}
    </DetailLayout>
  );
}

function AboutView({ about }: { about: AboutDetail }) {
  return (
    <div className={styles.about}>
      <Image
        className={styles.portrait}
        src={about.photo}
        alt={about.name}
        width={640}
        height={800}
        sizes="(max-width: 720px) 96px, 320px"
        priority
      />
      <div className={styles.name}>
        <HubTitle eyebrow="Based in San Francisco" headline={about.name} />
      </div>
      <div className={styles.bio}>
        {about.paragraphs.map((p) => <p key={p}>{p}</p>)}
        <section>
          <h2 className="hd-eyebrow">What I’m into</h2>
          <p>{about.interests}</p>
          <Link href="/books" className="hd-link">
            <svg aria-hidden="true" width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round">
              <path d="M2 3h3v14H2zM7 5h3v12H7zM12 4l3-1 4 13-3 1z" />
            </svg>
            my bookshelf <Arrow />
          </Link>
        </section>
        <div className={styles.contact}>
          <p>
            always open to a coffee.{" "}
            <a href={about.links[0]?.href} className="hd-link" target="_blank" rel="noopener noreferrer">
              {about.contactCta.toLowerCase()} <Arrow direction="out" />
            </a>
          </p>
          <div className={styles.social}>
            {about.links.map((link) => (
              <a key={link.label} className="hd-link" href={link.href} target="_blank" rel="noopener noreferrer">
                {link.label.toLowerCase()} <Arrow direction="out" />
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
