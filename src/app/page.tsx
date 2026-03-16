import HeroSection from "@/components/sections/HeroSection";
import SponsorsSection from "@/components/sections/SponsorsSection";
import MetricsSection from "@/components/sections/MetricsSection";
import ServicesSection from "@/components/sections/ServicesSection";
import ExpertiseSection from "@/components/sections/ExpertiseSection";
import AudienceSection from "@/components/sections/AudienceSection";
import { getProjects } from "@/services/projects";
import { getSponsors } from "@/services/sponsors";
import type { Project, Sponsor } from "@/types";

export const dynamic = "force-dynamic";

export default async function Home() {
  let projects: Project[] = [];
  let sponsors: Sponsor[] = [];

  try {
    const all = await getProjects();
    const withImage = all.filter((p) => p.cover_image);
    for (let i = withImage.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [withImage[i], withImage[j]] = [withImage[j], withImage[i]];
    }
    projects = withImage;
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
