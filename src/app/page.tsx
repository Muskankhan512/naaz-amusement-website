import { Header } from "@/components/shared/header";
import { Footer } from "@/components/shared/footer";
import { Hero } from "@/components/sections/hero";
import { HighlightStrip } from "@/components/sections/highlight-strip";
import { AboutNaaz } from "@/components/sections/about-naaz";
import { AttractionsShowcase } from "@/components/sections/attractions-showcase";
import { JourneyPresence } from "@/components/sections/journey-presence";
import { PastMelas } from "@/components/sections/past-melas";
import { WhyChoose } from "@/components/sections/why-choose";
import { PhotoGallery } from "@/components/sections/photo-gallery";
import { BusinessEnquiry } from "@/components/sections/business-enquiry";
import { InstallAppCard } from "@/components/sections/install-app-card";

export default function Home() {
  return (
    <div className="relative flex min-h-screen flex-col bg-[#0B061C] text-white">
      <Header />
      <main className="flex-1">
        <Hero />
        <HighlightStrip />
        <AboutNaaz />
        <AttractionsShowcase />
        <JourneyPresence />
        <PastMelas />
        <WhyChoose />
        <PhotoGallery />
        <BusinessEnquiry />
        <InstallAppCard />
      </main>
      <Footer />
    </div>
  );
}
