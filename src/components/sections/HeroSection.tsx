"use client";

import Link from "next/link";
import { motion } from "framer-motion";

const projectSlides = [
  {
    id: 1,
    title: "Festival de Teatro",
    category: "Teatro",
    image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=250&fit=crop&auto=format",
  },
  {
    id: 2,
    title: "Feira Literária",
    category: "Livros",
    image: "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=400&h=250&fit=crop&auto=format",
  },
  {
    id: 3,
    title: "Copa Cultural",
    category: "Esporte",
    image: "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400&h=250&fit=crop&auto=format",
  },
  {
    id: 4,
    title: "Circo Social",
    category: "Circo",
    image: "https://images.unsplash.com/photo-1547658719-da2b51169166?w=400&h=250&fit=crop&auto=format",
  },
  {
    id: 5,
    title: "Arte em Exposição",
    category: "Exposições",
    image: "https://images.unsplash.com/photo-1541367777708-7905fe3296c0?w=400&h=250&fit=crop&auto=format",
  },
  {
    id: 6,
    title: "Oficinas Culturais",
    category: "Oficinas",
    image: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&h=250&fit=crop&auto=format",
  },
  {
    id: 7,
    title: "Show de Música",
    category: "Músicas",
    image: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=250&fit=crop&auto=format",
  },
  {
    id: 8,
    title: "Produção Audiovisual",
    category: "Audiovisual",
    image: "https://images.unsplash.com/photo-1485846234645-a62644f84728?w=400&h=250&fit=crop&auto=format",
  },
];

// Duplicate for seamless infinite loop
const allSlides = [...projectSlides, ...projectSlides];

export default function HeroSection() {
  return (
    <section
      className="flex flex-col justify-center pt-20 pb-0 overflow-hidden min-h-[90vh]"
      style={{
        background:
          "linear-gradient(160deg, var(--color-primary-light) 0%, var(--color-bg) 60%)",
      }}
    >
      {/* Main hero content */}
      <div className="max-w-5xl mx-auto text-center px-6 pb-16">
        <motion.h1
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0 }}
          className="text-4xl md:text-5xl lg:text-6xl font-bold leading-tight mb-6"
          style={{
            fontFamily: "var(--font-poppins), sans-serif",
            color: "var(--color-text)",
          }}
        >
          Desenvolvimento, execução e gestão de projetos culturais e sociais em
          todo o Brasil.
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="text-lg md:text-xl mb-10 max-w-2xl mx-auto"
          style={{
            fontFamily: "var(--font-inter), sans-serif",
            color: "var(--color-text-secondary)",
          }}
        >
          Lei Rouanet, Lei do Esporte, Fumcad, Idoso, Pronas, Pronon — Leis de
          Incentivo com método, segurança e impacto social.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="flex flex-col sm:flex-row gap-4 justify-center"
        >
          <Link
            href="/projetos"
            className="inline-block px-8 py-4 rounded-lg font-semibold text-white transition-all duration-200 hover:opacity-90 hover:shadow-lg"
            style={{
              backgroundColor: "var(--color-primary)",
              fontFamily: "var(--font-inter), sans-serif",
            }}
          >
            Conhecer projetos
          </Link>

          <a
            href="mailto:contato@nucleocultural.com"
            className="inline-block px-8 py-4 rounded-lg font-semibold transition-all duration-200 hover:shadow-md"
            style={{
              fontFamily: "var(--font-inter), sans-serif",
              color: "var(--color-primary-dark)",
              border: "2px solid var(--color-primary)",
              backgroundColor: "transparent",
            }}
          >
            Falar conosco
          </a>
        </motion.div>
      </div>

      {/* Project carousel strip */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.8, delay: 0.7 }}
        className="w-full relative"
      >
        {/* Fade masks on left and right edges */}
        <div
          className="absolute left-0 top-0 bottom-0 w-20 z-10 pointer-events-none"
          style={{
            background:
              "linear-gradient(to right, var(--color-primary-light), transparent)",
          }}
        />
        <div
          className="absolute right-0 top-0 bottom-0 w-20 z-10 pointer-events-none"
          style={{
            background:
              "linear-gradient(to left, var(--color-bg), transparent)",
          }}
        />

        {/* Scrolling track */}
        <div className="overflow-hidden">
          <div className="marquee-track pb-6">
            {allSlides.map((slide, index) => (
              <div
                key={`${slide.id}-${index}`}
                className="flex-shrink-0 mx-3 rounded-xl overflow-hidden relative group cursor-pointer"
                style={{ width: "280px", height: "180px" }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={slide.image}
                  alt={slide.title}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                {/* Overlay with title */}
                <div
                  className="absolute inset-0 flex flex-col justify-end p-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                  style={{
                    background:
                      "linear-gradient(to top, rgba(0,0,0,0.75) 0%, transparent 60%)",
                  }}
                >
                  <span
                    className="text-xs font-semibold uppercase tracking-wide mb-1"
                    style={{ color: "var(--color-primary)" }}
                  >
                    {slide.category}
                  </span>
                  <span className="text-white text-sm font-semibold leading-tight">
                    {slide.title}
                  </span>
                </div>
                {/* Subtle category badge always visible */}
                <div
                  className="absolute top-3 left-3 px-2 py-1 rounded-full text-xs font-semibold"
                  style={{
                    backgroundColor: "rgba(149,193,61,0.9)",
                    color: "white",
                    fontFamily: "var(--font-inter), sans-serif",
                  }}
                >
                  {slide.category}
                </div>
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    </section>
  );
}
