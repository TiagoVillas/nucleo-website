"use client";

import { useInView } from "react-intersection-observer";
import Image from "next/image";
import type { Sponsor } from "@/types";

export default function SponsorsSection({ sponsors = [] }: { sponsors?: Sponsor[] }) {
  const { ref, inView } = useInView({ triggerOnce: true, threshold: 0.1 });

  if (sponsors.length === 0) return null;

  const allSponsors = [...sponsors, ...sponsors];

  return (
    <section
      ref={ref}
      className="py-12 overflow-hidden"
      style={{ backgroundColor: "var(--color-bg)" }}
    >
      {/* Label */}
      <div className="max-w-5xl mx-auto px-6">
        <p
          className="text-center text-xs font-semibold uppercase tracking-widest mb-8 transition-opacity duration-700"
          style={{
            color: "var(--color-text-secondary)",
            opacity: inView ? 1 : 0,
          }}
        >
          Patrocinadores
        </p>
      </div>

      {/* Marquee */}
      <div className="relative">
        {/* Fade masks */}
        <div
          className="absolute left-0 top-0 bottom-0 w-24 z-10 pointer-events-none"
          style={{
            background: "linear-gradient(to right, var(--color-bg), transparent)",
          }}
        />
        <div
          className="absolute right-0 top-0 bottom-0 w-24 z-10 pointer-events-none"
          style={{
            background: "linear-gradient(to left, var(--color-bg), transparent)",
          }}
        />

        <div className="overflow-hidden">
          <div className="marquee-track marquee-track--sponsors">
            {allSponsors.map((sponsor, index) => (
              <div
                key={`${sponsor.id}-${index}`}
                className="flex-shrink-0 mx-4 flex items-center justify-center px-6 py-4"
                style={{
                  minWidth: "240px",
                  height: "120px",
                }}
              >
                <Image
                  src={sponsor.logo_url}
                  alt={sponsor.name}
                  width={200}
                  height={80}
                  className="max-h-20 max-w-[200px] object-contain grayscale hover:grayscale-0 transition-all duration-300"
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
