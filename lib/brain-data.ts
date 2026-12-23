import {
  HUBS_BASE,
  postDay,
  tripSlug,
  type BlogDetail,
  type BlogPost,
  type BrainData,
  type Hub,
  type HubId,
  type NeuronContent,
  type NowContent,
  type SubDot,
  type DetailContent,
} from "./brain";
import { closeSync, openSync, readSync } from "node:fs";
import { join } from "node:path";
import content from "@/data/brain-content.json";
import books from "@/data/books.json";
import blogPosts from "@/data/blog-posts.json";

// The blog hub is built from the synced Substack posts (data/blog-posts.json, written by
// `npm run sync:substack`); the content file holds only its headline.
type WrittenHubId = Exclude<HubId, "blog">;
type RawContent = {
  hubs: Record<WrittenHubId, { stat: string; recent: string }>;
  neurons: Record<WrittenHubId, NeuronContent>;
  details: Omit<DetailContent, "blog" | "asOf"> & { blog: Pick<BlogDetail, "headline"> };
  now: Pick<NowContent, "music">;
};

function buildSubDots(details: DetailContent): SubDot[] {
  const subs: SubDot[] = [];

  details.projects.forEach((p) => {
    subs.push({
      id: `projects:${p.slug}`,
      parentId: "projects",
      label: p.name,
      slug: p.slug,
      kind: "project",
    });
  });

  details.experience.forEach((e) => {
    subs.push({
      id: `experience:${e.slug}`,
      parentId: "experience",
      label: e.company,
      slug: e.slug,
      kind: "experience",
    });
  });

  const seenTrips = new Set<string>();
  details.travel.photos.forEach((photo) => {
    if (seenTrips.has(photo.trip)) return;
    seenTrips.add(photo.trip);
    const slug = tripSlug(photo.trip);
    subs.push({
      id: `travel:${slug}`,
      parentId: "travel",
      label: photo.trip,
      slug,
      kind: "trip",
    });
  });

  details.about.links.forEach((link) => {
    const slug = tripSlug(link.label);
    subs.push({
      id: `about:${slug}`,
      parentId: "about",
      label: link.label,
      slug,
      kind: "link",
    });
  });

  details.blog.posts.forEach((post) => {
    subs.push({
      id: `blog:${post.slug}`,
      parentId: "blog",
      label: post.title,
      slug: post.slug,
      kind: "post",
    });
  });

  return subs;
}

/** Width over height of a PNG in public/, from its header. Undefined for any other file, or one that can't be read. */
function pngAspect(image: string): number | undefined {
  try {
    const head = Buffer.alloc(24);
    const file = openSync(join(process.cwd(), "public", image), "r");
    try {
      readSync(file, head, 0, 24, 0);
    } finally {
      closeSync(file);
    }
    if (head.toString("latin1", 1, 4) !== "PNG") return undefined;
    const width = head.readUInt32BE(16);
    const height = head.readUInt32BE(20);
    return width > 0 && height > 0 ? width / height : undefined;
  } catch {
    return undefined;
  }
}

export function loadBrainData(): BrainData {
  const c = content as unknown as RawContent;

  const reading = books.find((book) => book.status === "reading");
  const posts = blogPosts.posts as BlogPost[];
  const postCount = `${posts.length} ${posts.length === 1 ? "post" : "posts"}`;
  const details: DetailContent = {
    ...c.details,
    asOf: new Date().toISOString().slice(0, 7),
    projects: c.details.projects.map((p) => ({ ...p, aspect: pngAspect(p.image) })),
    blog: { ...c.details.blog, home: blogPosts.home, posts },
  };

  const hubs: Hub[] = HUBS_BASE.map((b) =>
    b.id === "blog"
      ? { ...b, stat: postCount, recent: posts[0]?.title ?? "" }
      : { ...b, stat: c.hubs[b.id].stat, recent: c.hubs[b.id].recent },
  );

  const visitedCount = c.details.travel.visited.length;
  const neurons: BrainData["neurons"] = {
    ...c.neurons,
    travel: {
      ...c.neurons.travel,
      metric: { ...c.neurons.travel.metric, value: String(visitedCount) },
    },
    blog: {
      headline: details.blog.headline,
      summary: "",
      threads: posts.slice(0, 3).map((p) => ({ label: postDay(p.date), text: p.title })),
      metric: { value: String(posts.length), unit: "posts", sub: "on Substack" },
    },
  };

  return {
    hubs,
    neurons,
    details,
    subDots: buildSubDots(details),
    now: {
      music: c.now.music,
      reading: reading && { title: reading.title, author: reading.author },
    },
  };
}
