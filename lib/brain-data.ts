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
import content from "@/data/brain-content.json";
import blogPosts from "@/data/blog-posts.json";

// The blog hub is built from the synced Substack posts (data/blog-posts.json, written by
// `npm run sync:substack`); the content file holds only its headline and summary.
type WrittenHubId = Exclude<HubId, "blog">;
type RawContent = {
  hubs: Record<WrittenHubId, { stat: string; recent: string }>;
  neurons: Record<WrittenHubId, NeuronContent>;
  details: Omit<DetailContent, "blog"> & { blog: Pick<BlogDetail, "headline" | "summary"> };
  now: NowContent;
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

export function loadBrainData(): BrainData {
  const c = content as unknown as RawContent;

  const posts = blogPosts.posts as BlogPost[];
  const postCount = `${posts.length} ${posts.length === 1 ? "post" : "posts"}`;
  const details: DetailContent = {
    ...c.details,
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
      summary: details.blog.summary,
      threads: posts.slice(0, 3).map((p) => ({ label: postDay(p.date), text: p.title })),
      metric: { value: String(posts.length), unit: "posts", sub: "on Substack" },
    },
  };

  return {
    hubs,
    neurons,
    details,
    subDots: buildSubDots(details),
    now: c.now,
  };
}
