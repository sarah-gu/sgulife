import type { Metadata } from "next";
import Bookshelf from "./Bookshelf";

const title = "Bookshelf · Sarah Gu";
const description = "What I’m reading, what I liked, and what I left unfinished.";

export const metadata: Metadata = {
  title,
  description,
  robots: { index: false },
  alternates: { canonical: "/books" },
  openGraph: { title, description, url: "/books" },
  twitter: { card: "summary", title, description },
};

export default function BooksPage() {
  return <Bookshelf />;
}
