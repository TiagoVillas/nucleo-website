"use client";

import { useInView } from "react-intersection-observer";
import { motion } from "framer-motion";
import Image from "next/image";

const EXPERTISE_ITEMS = [
  { label: "Teatro",      image: "/expertise/teatro.png",    bg: "#f0eeff" },
  { label: "Livros",      image: "/expertise/livro.png",     bg: "#e8f3ff" },
  { label: "Esporte",     image: "/expertise/esporte.png",   bg: "#fdeef0" },
  { label: "Circo",       image: "/expertise/circo.png",     bg: "#fde8e8" },
  { label: "Exposições",  image: "/expertise/exposicao.png", bg: "#f5f0e8" },
  { label: "Oficinas",    image: "/expertise/oficina.png",   bg: "#ede8f5" },
  { label: "Músicas",     image: "/expertise/musica.png",    bg: "#f0f0f0" },
  { label: "Audiovisual", image: "/expertise/cinema.png",    bg: "#e8ecf2" },
  { label: "Reciclagem",  image: "/expertise/reciclagem.png",bg: "#eef5e8" },
];

export default function ExpertiseSection() {
  const { ref, inView } = useInView({ threshold: 0.1, triggerOnce: true });

  return (
    <section
      id="expertise"
      className="py-20 px-6"
      style={{ backgroundColor: "var(--color-bg-alt)" }}
    >
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="mb-10">
          <h2
            className="text-3xl md:text-4xl font-bold mb-3"
            style={{
              fontFamily: "var(--font-poppins), sans-serif",
              color: "var(--color-text)",
            }}
          >
            Nossa Expertise
          </h2>
          <p
            className="text-base md:text-lg"
            style={{
              fontFamily: "var(--font-inter), sans-serif",
              color: "var(--color-text-secondary)",
            }}
          >
            Atuamos com projetos locais e itinerantes, em todo o território
            nacional, por meio de diferentes linguagens e formatos.
          </p>
        </div>

        {/* Grid — 3 cols mobile, 5 cols on md+ */}
        <div
          ref={ref}
          className="grid grid-cols-3 md:grid-cols-5 gap-[30px] justify-items-center"
        >
          {EXPERTISE_ITEMS.map((item, i) => (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, y: 16 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.35, delay: i * 0.06 }}
              className="flex flex-col items-center cursor-default w-full"
              style={{ maxWidth: "112px" }}
            >
              {/* Icon card */}
              <div
                className="w-full rounded-2xl flex flex-col items-center border bg-white p-3 gap-2 transition-all duration-200 hover:scale-[1.04] hover:shadow-md hover:border-[#b0b8c1]"
                style={{ borderColor: "#e5e7eb" }}
              >
                <div
                  className="w-full rounded-xl flex items-center justify-center"
                  style={{ backgroundColor: item.bg, aspectRatio: "1" }}
                >
                  <Image
                    src={item.image}
                    alt={item.label}
                    width={40}
                    height={40}
                    className="w-10 h-10 object-contain"
                  />
                </div>

                {/* Label */}
                <span
                  className="text-sm font-semibold text-center leading-tight"
                  style={{
                    fontFamily: "var(--font-inter), sans-serif",
                    color: "var(--color-text)",
                  }}
                >
                  {item.label}
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
