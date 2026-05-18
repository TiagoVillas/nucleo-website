import dynamic from "next/dynamic";
import HeroSection from "@/components/sections/HeroSection";
import SponsorsSection from "@/components/sections/SponsorsSection";
import { getProjects } from "@/services/projects-cached";
import { getSponsors } from "@/services/sponsors";
import type { Project, Sponsor } from "@/types";

// Below-the-fold — code-split em chunks separados.
const MetricsSection = dynamic(() => import("@/components/sections/MetricsSection"));
const ServicesSection = dynamic(() => import("@/components/sections/ServicesSection"));
const ExpertiseSection = dynamic(() => import("@/components/sections/ExpertiseSection"));
const AudienceSection = dynamic(() => import("@/components/sections/AudienceSection"));

export const revalidate = 3600;

export default async function Home() {
  let projects: Project[] = [];
  let sponsors: Sponsor[] = [];

  try {
    const all = await getProjects();
    projects = all.filter((p) => p.cover_image);
  } catch {
    // fallback: hero renders with empty array (uses placeholders)
  }

  try {
    sponsors = await getSponsors();
  } catch {
    // fallback: SponsorsSection renders with empty array
  }

  return (
    <main>
      <HeroSection projects={projects} />
      <SponsorsSection sponsors={sponsors} />
      <MetricsSection />
      <ServicesSection />
      <ExpertiseSection />
      <AudienceSection />
    </main>
  );
}
