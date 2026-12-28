import assert from "node:assert/strict";
import test from "node:test";
import { existsSync, readFileSync } from "node:fs";
import { tripSlug } from "../lib/brain.ts";

const load = (name) => JSON.parse(readFileSync(`data/${name}.json`, "utf8"));
const { details } = load("brain-content");
const { posts } = load("blog-posts");
const books = load("books");

test("each section has unique destinations for its dots", () => {
  const trips = [...new Set(details.travel.photos.map((photo) => photo.trip))];
  for (const slugs of [
    details.projects.map((p) => p.slug),
    details.experience.map((e) => e.slug),
    posts.map((post) => post.slug),
    trips.map(tripSlug),
    details.about.links.map((link) => tripSlug(link.label)),
  ]) {
    assert.ok(slugs.every(Boolean));
    assert.equal(new Set(slugs).size, slugs.length);
  }
});

test("every local image referenced by the site content exists", () => {
  const images = [
    details.about.photo,
    ...details.projects.map((p) => p.image),
    ...details.experience.map((e) => e.logo).filter(Boolean),
    ...details.travel.photos.map((photo) => photo.src),
    ...posts.map((post) => post.image).filter(Boolean),
    ...books.map((book) => `/books/${book.cover}.webp`),
  ];
  for (const image of images) assert.ok(existsSync("public" + image), image);
});
