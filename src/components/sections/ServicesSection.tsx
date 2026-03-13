"use client";

import { motion } from "framer-motion";
import { useInView } from "react-intersection-observer";

interface ServiceCard {
  icon: string;
  title: string;
  description: string;
}

const SERVICES: ServiceCard[] = [
  {
    icon: "📋",
    title: "Estruturação",
    description:
      "Projetos sob demanda ou a partir de portfólio alinhado às diretrizes do patrocinador.",
  },
  {
    icon: "⚙️",
    title: "Gestão Completa",
    description:
      "Da concepção à prestação de contas, com acompanhamento técnico em todas as etapas.",
  },
  {
    icon: "⚖️",
    title: "Conformidade Legal",
    description:
      "Rigor no cumprimento das leis, normas e exigências dos órgãos reguladores.",
  },
];

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, delay: i * 0.15 },
  }),
};

export default function ServicesSection() {
  const { ref, inView } = useInView({ threshold: 0.15, triggerOnce: true });

  return (
    <section
      id="forma-de-atuar"
      className="py-20 px-6"
      style={{ backgroundColor: "var(--color-bg)" }}
    >
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="text-center mb-14">
          <h2
            className="text-3xl md:text-4xl font-bold mb-4"
            style={{
              fontFamily: "var(--font-poppins), sans-serif",
              color: "var(--color-text)",
            }}
          >
            Forma de Atuar
          </h2>
          <p
            className="text-lg max-w-xl mx-auto"
            style={{
              fontFamily: "var(--font-inter), sans-serif",
              color: "var(--color-text-secondary)",
            }}
          >
            Soluções completas para projetos culturais e sociais.
          </p>
        </div>

        {/* Cards grid */}
        <div ref={ref} className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {SERVICES.map((service, i) => (
            <motion.div
              key={service.title}
              custom={i}
              initial="hidden"
              animate={inView ? "visible" : "hidden"}
              variants={cardVariants}
              className="group flex flex-col p-8 rounded-xl border bg-white transition-all duration-200 hover:shadow-lg"
              style={{
                borderColor: "var(--color-bg-alt)",
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLDivElement).style.borderColor =
                  "var(--color-primary)";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLDivElement).style.borderColor =
                  "var(--color-bg-alt)";
              }}
            >
              <span className="text-4xl mb-5">{service.icon}</span>
              <h3
                className="text-xl font-semibold mb-3"
                style={{
                  fontFamily: "var(--font-poppins), sans-serif",
                  color: "var(--color-text)",
                }}
              >
                {service.title}
              </h3>
              <p
                className="text-base leading-relaxed"
                style={{
                  fontFamily: "var(--font-inter), sans-serif",
                  color: "var(--color-text-secondary)",
                }}
              >
                {service.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
