import { Hero } from "@/components/landing/hero";
import { Intro } from "@/components/landing/intro";
import { VendorShowcase } from "@/components/landing/vendor-showcase";

export default function HomePage() {
  return (
    <>
      <Hero />
      <Intro />
      <VendorShowcase />
    </>
  );
}
