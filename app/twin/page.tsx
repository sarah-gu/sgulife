import type { Metadata, Viewport } from "next";
import TwinSwitch from "@/components/twin/TwinSwitch";

export const metadata: Metadata = {
  title: "Sarah Gu",
  description: "Text Sarah.",
  alternates: { canonical: "https://twin.sgu.life" },
  // No link preview. With no Open Graph or X card tags a post on X shows the bare link, with no card.
  // null is needed, not just leaving these out: this page would otherwise inherit the homepage's card.
  openGraph: null,
  twitter: null,
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content", // browsers that support it shrink the page for the keyboard
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
};

export default function TwinPage() {
  // Everyone gets the A/B game between the Sonnet twin and the fine-tuned one (see TwinSwitch.tsx).
  // The fine-tuned twin needs the server's Tinker key, read here when the page is built; without it
  // the page is the Sonnet twin alone. Local development always shows the game.
  return <TwinSwitch game={process.env.NODE_ENV !== "production" || Boolean(process.env.TINKER_API_KEY)} />;
}
