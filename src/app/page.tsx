import HeroSection from "@/components/sections/HeroSection";
import SponsorsSection from "@/components/sections/SponsorsSection";
import MetricsSection from "@/components/sections/MetricsSection";
import ServicesSection from "@/components/sections/ServicesSection";
import ExpertiseSection from "@/components/sections/ExpertiseSection";
import AudienceSection from "@/components/sections/AudienceSection";

export default function Home() {
  return (
    <main>
      <HeroSection />
      <SponsorsSection />
      <MetricsSection />
      <ServicesSection />
      <ExpertiseSection />
      <AudienceSection />
    </main>
  );
}
