"use client";

import { motion } from "framer-motion";
import { useInView } from "react-intersection-observer";
import Image from "next/image";

const EMAIL = "contato@nucleocultural.com";

const AUDIENCE_CARDS = [
  {
    image: "/empresa-patrocinadoras.webp",
    title: "Empresas Patrocinadoras",
    description:
      "Utilize Leis de Incentivo Fiscal com segurança jurídica, alinhamento estratégico e impacto social mensurável.",
    ctaLabel: "Entre em Contato",
    ctaHref:
      `mailto:${EMAIL}` +
      `?subject=${encodeURIComponent("Interesse em Patrocinar um Projeto")}` +
      `&body=${encodeURIComponent(
        "Olá, equipe Núcleo Cultural!\n\n" +
        "Tenho interesse em patrocinar um projeto por meio das Leis de Incentivo Fiscal e gostaria de conhecer as oportunidades disponíveis.\n\n" +
        "Seguem minhas informações para contato:\n\n" +
        "Nome: \n" +
        "Empresa: \n" +
        "Cargo: \n" +
        "Telefone: \n" +
        "Cidade/Estado: \n\n" +
        "Aguardo o retorno de vocês.\n\n" +
        "Atenciosamente,"
      )}`,
  },
  {
    image: "/proponente-projeto.webp",
    title: "Proponentes de Projetos",
    description:
      "Estruturamos, aprovamos e captamos recursos para projetos culturais e sociais.",
    ctaLabel: "Entre em Contato",
    ctaHref:
      `mailto:${EMAIL}` +
      `?subject=${encodeURIComponent("Interesse em Inscrever um Projeto")}` +
      `&body=${encodeURIComponent(
        "Olá, equipe Núcleo Cultural!\n\n" +
        "Tenho interesse em inscrever um projeto cultural/social e gostaria de entender como funciona o processo de estruturação e captação de recursos.\n\n" +
        "Seguem as informações do projeto:\n\n" +
        "Nome do projeto: \n" +
        "Área de atuação (teatro, música, esporte etc.): \n" +
        "Breve descrição: \n\n" +
        "Minhas informações para contato:\n\n" +
        "Nome: \n" +
        "Telefone: \n" +
        "Cidade/Estado: \n\n" +
        "Aguardo o retorno de vocês.\n\n" +
        "Atenciosamente,"
      )}`,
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
              <div className="relative w-full overflow-hidden" style={{ height: "320px" }}>
                <Image
                  src={card.image}
                  alt={card.title}
                  fill
                  className="object-cover transition-transform duration-500 hover:scale-105"
                  sizes="(max-width: 768px) 100vw, 50vw"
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
