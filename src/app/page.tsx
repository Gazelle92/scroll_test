import { Hero } from "@/components/home/Hero";
import { HomeAbout, HomePartners, HomeServices, HomeShowreel } from "@/components/home/HomeSections";

export default function Home() {
  return (
    <>
      <Hero />
      <HomeAbout />
      <HomeShowreel />
      <HomeServices />
      <HomePartners />
      <div aria-hidden className="h-footer-gap" />
    </>
  );
}
