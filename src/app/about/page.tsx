import { AboutHero, AboutProduction, AboutSequence, AboutTeam } from "@/components/about/AboutSections";

export const metadata = { title: "ALT Experience — MediaALT" };

export default function Page() {
  return (
    <>
      <AboutHero />
      <AboutProduction />
      <AboutSequence />
      <AboutTeam />
    </>
  );
}
