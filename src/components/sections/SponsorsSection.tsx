"use client";

import { useInView } from "react-intersection-observer";

// Placeholder sponsors — will be replaced with real logos from Supabase (Phase 5)
const sponsors = [
  { id: 1, name: "Bradesco" },
  { id: 2, name: "Vale" },
  { id: 3, name: "Petrobras" },
  { id: 4, name: "Itaú" },
  { id: 5, name: "Ambev" },
  { id: 6, name: "Natura" },
  { id: 7, name: "Embraer" },
  { id: 8, name: "Vivo" },
  { id: 9, name: "Banco do Brasil" },
  { id: 10, name: "Correios" },
];

const allSponsors = [...sponsors, ...sponsors];

export default function SponsorsSection() {
  const { ref, inView } = useInView({ triggerOnce: true, threshold: 0.1 });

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
          Empresas que já patrocinaram projetos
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
          <div className="marquee-track">
            {allSponsors.map((sponsor, index) => (
              <div
                key={`${sponsor.id}-${index}`}
                className="flex-shrink-0 mx-6 flex items-center justify-center rounded-xl px-8 py-5 transition-all duration-300 cursor-default group"
                style={{
                  minWidth: "160px",
                  border: "1.5px solid #e5e7eb",
                  backgroundColor: "#fff",
                }}
              >
                <span
                  className="font-semibold text-sm whitespace-nowrap transition-colors duration-300 group-hover:text-[#95c13d]"
                  style={{
                    fontFamily: "var(--font-poppins), sans-serif",
                    color: "#9ca3af",
                    letterSpacing: "0.02em",
                  }}
                >
                  {sponsor.name}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
