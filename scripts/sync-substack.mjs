// Pulls Sarah's Substack posts into the site: `npm run sync:substack`.
// Writes data/blog-posts.json (newest first) and saves each post's cover to public/sgu/blog/.
// The blog hub, its sub-dots on the brain and the carousel on /blog are all built from that file,
// so a new post shows up after running this and deploying.
//
// The feed carries only the most recent posts (about 20). Once it is that full, older posts already
// in the file are kept. A saved post missing from a shorter feed was deleted or renamed on Substack,
// so it is dropped.

import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const HOME = "https://sarahg806860.substack.com";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "data/blog-posts.json");
const COVERS = path.join(ROOT, "public/sgu/blog");
const EXCERPT_CHARS = 260;
const WORDS_PER_MINUTE = 230;
const FULL_FEED = 15; // a feed at least this long may have pushed older posts out

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const decode = (s) =>
  s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (m, name) => ENTITIES[name.toLowerCase()] ?? m);

/** The text of one tag inside an RSS item, with CDATA unwrapped. */
function field(item, tag) {
  const m = item.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`));
  if (!m) return "";
  const cdata = m[1].match(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/);
  return (cdata ? cdata[1] : decode(m[1])).trim();
}

/** The post's paragraphs as plain text, without image captions, embeds, or Substack's subscribe and share prompts. */
function paragraphs(html) {
  const body = html.replace(/<(figure|figcaption|button|form|script|style|iframe)\b[\s\S]*?<\/\1>/gi, " ");
  return [...body.matchAll(/<p\b([^>]*)>([\s\S]*?)<\/p>/gi)]
    .filter((m) => !/class="[^"]*\b(button-wrapper|cta-caption)\b/.test(m[1]))
    .map((m) => decode(m[2].replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

/** The subtitle Sarah gave the post. With none, the feed repeats the opening of the post, which the excerpt already shows. */
function subtitleOf(description, paras) {
  const start = description.replace(/(\.{3}|…)\s*$/, "").trim();
  return start && paras.join(" ").startsWith(start) ? "" : description;
}

/** The cover's address. The enclosure of a podcast or voiceover post is its audio, which is not a cover. */
function coverOf(item) {
  const enclosure = item.match(/<enclosure\b[^>]*>/)?.[0] ?? "";
  if (!/\stype="image\//.test(enclosure)) return "";
  return decode(enclosure.match(/\surl="([^"]+)"/)?.[1] ?? "");
}

/** Feed posts first, then the saved posts worth keeping (see the note at the top). Newest first. */
function merge(feed, saved) {
  const inFeed = new Set(feed.map((p) => p.slug));
  const oldest = feed.reduce((min, p) => (p.published < min ? p.published : min), feed[0].published);
  const missing = saved.filter((p) => !inFeed.has(p.slug));
  const kept = feed.length >= FULL_FEED ? missing.filter((p) => p.published < oldest) : [];
  return {
    all: [...feed, ...kept].sort((a, b) => b.published.localeCompare(a.published)),
    dropped: missing.filter((p) => !kept.includes(p)),
  };
}

/** The opening of the post, cut at a word. */
function excerpt(paras) {
  let text = "";
  for (const p of paras) {
    text = text ? `${text} ${p}` : p;
    if (text.length >= EXCERPT_CHARS) break;
  }
  if (text.length <= EXCERPT_CHARS) return text;
  return text.slice(0, EXCERPT_CHARS).replace(/\s+\S*$/, "").replace(/[,;:.]+$/, "") + "…";
}

/** The day it was published where Sarah lives, so a late-night post keeps its date. */
const pacificDay = (date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);

async function saveCover(url, slug) {
  const file = path.join(COVERS, `${slug}.jpg`);
  if (!existsSync(file)) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`cover for ${slug}: ${res.status}`);
    const original = Buffer.from(await res.arrayBuffer());
    await sharp(original).rotate().resize({ width: 1280, withoutEnlargement: true }).jpeg({ quality: 80, mozjpeg: true }).toFile(file);
  }
  return `/sgu/blog/${slug}.jpg`;
}

const res = await fetch(`${HOME}/feed`, { headers: { "user-agent": "Mozilla/5.0 (feed reader)" } });
if (!res.ok) throw new Error(`feed: ${res.status}`);
const xml = await res.text();
const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => m[1]);
if (!items.length) throw new Error("the feed has no posts; not touching the saved file");

await mkdir(COVERS, { recursive: true });
const posts = [];
for (const item of items) {
  const url = field(item, "link");
  const slug = url.match(/\/p\/([a-z0-9-]+)/i)?.[1];
  if (!slug) continue;
  const published = new Date(field(item, "pubDate"));
  const paras = paragraphs(field(item, "content:encoded"));
  const words = paras.join(" ").split(/\s+/).filter(Boolean).length;
  const cover = coverOf(item);
  let image = "";
  if (cover) {
    // One cover that will not download or decode should not stop the other posts from syncing.
    try {
      image = await saveCover(cover, slug);
    } catch (err) {
      console.warn(`  no cover for ${slug}: ${err.message}`);
    }
  }
  posts.push({
    slug,
    title: field(item, "title"),
    subtitle: subtitleOf(field(item, "description"), paras),
    date: pacificDay(published),
    published: published.toISOString(),
    url,
    image,
    excerpt: excerpt(paras),
    minutes: Math.max(1, Math.round(words / WORDS_PER_MINUTE)),
  });
}

if (!posts.length) throw new Error("no post in the feed could be read; not touching the saved file");
const saved = existsSync(OUT) ? JSON.parse(await readFile(OUT, "utf8")).posts ?? [] : [];
const { all, dropped } = merge(posts, saved);
for (const p of dropped) await rm(path.join(COVERS, `${p.slug}.jpg`), { force: true });

await writeFile(OUT, JSON.stringify({ home: HOME, posts: all }, null, 2) + "\n");
console.log(`${all.length} posts written to data/blog-posts.json`);
for (const p of all) console.log(`  ${p.date}  ${p.title}`);
for (const p of dropped) console.log(`  dropped, no longer on Substack: ${p.title}`);
