import type { Metadata } from "next";
import { notFound } from "next/navigation";
import BrainPage from "@/components/brain/BrainPage";
import { HUBS_BASE, type HubId } from "@/lib/brain";
import { loadBrainData } from "@/lib/brain-data";

type Props = { params: Promise<{ hub: string }> };

const descriptions: Record<HubId, string> = {
  about: "A little about me, what I’m working on in San Francisco, and where to find me.",
  experience: "My work in engineering and research, from MITRE to Citadel Securities and my own startup.",
  projects: "Things I’ve built, including a race tracker for my friends and an AI twin that texts like me.",
  travel: "Places I’ve been and photos from trips to Peru, Banff, the Grand Canyon and more.",
  blog: "My essays on taking risks, walking the Camino de Santiago and life after college.",
};

function findHub(slug: string) {
  return HUBS_BASE.find((hub) => hub.id === slug) ?? notFound();
}

export function generateStaticParams() {
  return HUBS_BASE.map((h) => ({ hub: h.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id, label } = findHub((await params).hub);
  const title = `${label} · Sarah Gu`;
  const description = descriptions[id];
  const url = `/${id}`;
  const images = ["/sgu-life.png"];
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: "sgu.life", type: "website", images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export default async function HubPage({ params }: Props) {
  const { id } = findHub((await params).hub);
  return (
    <main style={{ position: "fixed", inset: 0 }}>
      <BrainPage data={loadBrainData()} initialRoute={id} />
    </main>
  );
}
