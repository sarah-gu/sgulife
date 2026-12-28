import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const page = (name) => readFileSync(`.next/server/app/${name}.html`, "utf8");
const sections = ["projects", "experience", "travel", "blog", "about"];

test("the six navigation links stay in order and only the About list shows Instagram", () => {
  const home = page("index");
  const nav = home.match(/<nav class="hub-nav".*?<\/nav>/s)[0];
  const destinations = Array.from(nav.matchAll(/href="([^"]+)"/g), (m) => m[1]);
  assert.deepEqual(destinations, [...sections.map((s) => "/" + s), "https://photos.sgu.life"]);
  assert.doesNotMatch(home, /<a [^>]*href="https:\/\/www\.instagram\.com\//);
  assert.match(page("about"), /<a [^>]*href="https:\/\/www\.instagram\.com\//);
});

test("each section has its own title, canonical address and social URL", () => {
  const titles = new Set();
  for (const slug of [...sections, "books"]) {
    const html = page(slug);
    titles.add(html.match(/<title>(.*?)<\/title>/)[1]);
    assert.ok(html.includes(`rel="canonical" href="https://sgu.life/${slug}"`), slug);
    assert.ok(html.includes(`property="og:url" content="https://sgu.life/${slug}"`), slug);
    assert.match(html, /<button [^>]*aria-label="Back to top"[^>]*disabled/);
  }
  assert.equal(titles.size, sections.length + 1);
});

test("travel photos have anchor targets before hydration", () => {
  const html = page("travel");
  const photos = JSON.parse(readFileSync("data/brain-content.json", "utf8")).details.travel.photos;
  assert.equal(Array.from(html.matchAll(/<figure id="/g)).length, new Set(photos.map((p) => p.trip)).size);
  assert.match(html, /<figure id="camino-de-santiago"/);
});

test("the reading filter follows the current shelf", () => {
  const reading = JSON.parse(readFileSync("data/books.json", "utf8")).some((b) => b.status === "reading");
  assert.equal(page("books").includes('value="reading"'), reading);
});

test("Twin shows the chat disclosure before the message field", () => {
  const html = page("twin");
  assert.match(html, /AI twin[^<]*PostHog.*<textarea[^>]*aria-describedby="twin-notice-/s);
});
