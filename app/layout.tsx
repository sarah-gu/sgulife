import type { Metadata } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
});

const cormorant = Cormorant_Garamond({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  style: ["normal", "italic"],
});

const SITE_TITLE = "Sarah Gu - software engineer & builder";
const SITE_DESCRIPTION =
  "Columbia CS '24 · ex-Citadel Securities · building something new in San Francisco.";
const SITE_URL = "https://sgu.life";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    siteName: "sgu.life",
    images: [
      {
        url: "/sgu-life.png",
        width: 1200,
        height: 630,
        alt: "sgu.life - Sarah Gu's interactive brain portfolio",
      },
    ],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ["/sgu-life.png"],
  },
};

// Resolve the palette before first paint, including on statically generated pages.
const themeScript = `
  (() => {
    const dark = matchMedia("(prefers-color-scheme: dark)");
    function sync() {
      let saved;
      try { saved = localStorage.getItem("theme"); } catch {}
      document.documentElement.dataset.theme =
        saved === "dark" || saved === "light" ? saved : dark.matches ? "dark" : "light";
    }
    sync();
    dark.addEventListener("change", sync);
    window.addEventListener("storage", e => {
      if (e.key === "theme" || e.key === null) sync();
    });
  })();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${cormorant.variable} antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
