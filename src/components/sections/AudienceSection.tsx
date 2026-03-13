"use client";

import { motion } from "framer-motion";
import { useInView } from "react-intersection-observer";

const AUDIENCE_CARDS = [
  {
    image: "/empresa-patrocinadoras.png",
    title: "Empresas Patrocinadoras",
    description:
      "Utilize Leis de Incentivo Fiscal com segurança jurídica, alinhamento estratégico e impacto social mensurável.",
    ctaHref: "#contato",
    ctaLabel: "Saiba mais",
  },
  {
    image: "/proponente-projeto.png",
    title: "Proponentes de Projetos",
    description:
      "Estruturamos, aprovamos e captamos recursos para projetos culturais e sociais.",
    ctaHref: "#contato",
    ctaLabel: "Saiba mais",
  },
];

const cardVariants = {
  hidden: { opacity: 0, y: 24 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, delay: i * 0.2 },
  }),
};

export default function AudienceSection() {
  const { ref, inView } = useInView({ threshold: 0.15, triggerOnce: true });

  return (
    <section
      id="para-quem"
      className="py-20 px-6"
      style={{ backgroundColor: "var(--color-bg)" }}
    >
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="mb-14">
          <h2
            className="text-3xl md:text-4xl font-bold mb-4"
            style={{
              fontFamily: "var(--font-poppins), sans-serif",
              color: "var(--color-text)",
            }}
          >
            Para Quem Atuamos
          </h2>
        </div>

        {/* Cards */}
        <div ref={ref} className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {AUDIENCE_CARDS.map((card, i) => (
            <motion.div
              key={card.title}
              custom={i}
              initial="hidden"
              animate={inView ? "visible" : "hidden"}
              variants={cardVariants}
              className="flex flex-col rounded-2xl overflow-hidden border transition-all duration-200 hover:shadow-lg"
              style={{ borderColor: "#e5e7eb" }}
            >
              {/* Photo */}
              <div className="w-full overflow-hidden" style={{ height: "320px" }}>
                <img
                  src={card.image}
                  alt={card.title}
                  className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                />
              </div>

              {/* Content */}
              <div
                className="flex flex-col flex-grow p-8"
                style={{ backgroundColor: "var(--color-bg)" }}
              >
                <h3
                  className="text-xl font-semibold mb-4"
                  style={{
                    fontFamily: "var(--font-poppins), sans-serif",
                    color: "var(--color-text)",
                  }}
                >
                  {card.title}
                </h3>

                <p
                  className="text-base leading-relaxed mb-8 flex-grow"
                  style={{
                    fontFamily: "var(--font-inter), sans-serif",
                    color: "var(--color-text-secondary)",
                  }}
                >
                  {card.description}
                </p>

                <a
                  href={card.ctaHref}
                  className="inline-block self-start px-6 py-3 rounded-lg font-semibold text-sm transition-all duration-200 hover:opacity-90 hover:shadow-md"
                  style={{
                    fontFamily: "var(--font-inter), sans-serif",
                    backgroundColor: "var(--color-primary)",
                    color: "#ffffff",
                  }}
                >
                  {card.ctaLabel}
                </a>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
