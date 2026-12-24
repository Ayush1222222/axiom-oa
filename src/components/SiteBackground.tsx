"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const Aurora = dynamic(() => import("./Aurora"), { ssr: false });

// Cool colours only: blending a warm stop into the ice would pass through green.
const SKY = ["#3b4fd8", "#67d4f1", "#6a5ae8"];

export function SiteBackground() {
  const pathname = usePathname();
  const [still, setStill] = useState(true);

  useEffect(() => {
    // Phones, and people who ask for less motion, get one still frame.
    const query = window.matchMedia("(max-width: 767px), (prefers-reduced-motion: reduce)");
    const update = () => setStill(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  // A question page already has a video player and a code editor to keep smooth.
  const paused = still || pathname.startsWith("/problems/");

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <Aurora
        colorStops={SKY}
        height={0.62}
        blend={0.7}
        glow={0.8}
        amplitude={1.1}
        brightness={0.45}
        layers={2}
        speed={0.6}
        dpr={0.5}
        mouseInteraction={false}
        paused={paused}
      />
      <div className="grid-cells absolute inset-0" />
    </div>
  );
}
