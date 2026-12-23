import type { Metadata } from "next";
import Bookshelf from "./Bookshelf";

const title = "Bookshelf · Sarah Gu";
const description = "What I’m reading, what I liked, and what I left unfinished.";

const preview = {
  url: "/bookshelf.png",
  width: 1680,
  height: 882,
  alt: "Sarah Gu’s bookshelf with two rows of colorful book spines and reading filters.",
};

export const metadata: Metadata = {
  title,
  description,
  robots: { index: false },
  alternates: { canonical: "/books" },
  openGraph: { title, description, url: "/books", images: [preview] },
  twitter: { card: "summary_large_image", title, description, images: [preview] },
};

export default function BooksPage() {
  return <Bookshelf />;
}
