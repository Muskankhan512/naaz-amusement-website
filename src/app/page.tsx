import { Header } from "@/components/shared/header";
import { Footer } from "@/components/shared/footer";
import { Hero } from "@/components/sections/hero";
import { AboutNaaz } from "@/components/sections/about-naaz";
import { AttractionsShowcase } from "@/components/sections/attractions-showcase";
import { JourneyPresence } from "@/components/sections/journey-presence";
import { WhyChoose } from "@/components/sections/why-choose";
import { PhotoGallery } from "@/components/sections/photo-gallery";
import { BusinessEnquiry } from "@/components/sections/business-enquiry";

export default function Home() {
  return (
    <div className="relative flex min-h-screen flex-col bg-[#0B061C] text-white">
      <Header />
      <main className="flex-1">
        <Hero />
        <AboutNaaz />
        <AttractionsShowcase />
        <JourneyPresence />
        <WhyChoose />
        <PhotoGallery />
        <BusinessEnquiry />
      </main>
      <Footer />
    </div>
  );
}
