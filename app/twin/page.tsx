import type { Metadata, Viewport } from "next";
import TwinSwitch from "@/components/twin/TwinSwitch";

// The link preview (X, iMessage, Slack): the game's own words from the intro card in TwinSwitch.tsx,
// and a picture of the texting window made from scripts/twin-card.html. Both blocks are spelled out
// because a page's openGraph or twitter block replaces the site's whole block, image included. The
// image address is on this host, which serves it without the redirect sgu.life adds.
const CARD_TITLE = "which sarah is better";
const CARD_DESCRIPTION = "there are two AI versions of me in here, A and B. text both and vote for whichever one sounds more like me";
const CARD_IMAGE = { url: "https://twin.sgu.life/twin-card.png", width: 2400, height: 1260, alt: "A texting window with Sarah Gu's two AI twins, A and B" };

export const metadata: Metadata = {
  title: "Sarah Gu",
  description: "Text Sarah.",
  alternates: { canonical: "https://twin.sgu.life" },
  openGraph: {
    title: CARD_TITLE,
    description: CARD_DESCRIPTION,
    url: "https://twin.sgu.life",
    siteName: "twin.sgu.life",
    type: "website",
    images: [CARD_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: CARD_TITLE,
    description: CARD_DESCRIPTION,
    images: [CARD_IMAGE],
  },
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
