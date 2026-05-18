"use client";

import { useEffect, useRef, useState } from "react";
import { useInView } from "react-intersection-observer";
import Image from "next/image";

const DURATION_MS = 1500;

function CountUp({
  target,
  suffix = "",
  prefix = "",
  inView,
}: {
  target: number;
  suffix?: string;
  prefix?: string;
  inView: boolean;
}) {
  const [count, setCount] = useState(0);
  const frameRef = useRef<number | null>(null);
  const startRef = useRef<number | null>(null);
  const animated = useRef(false);

  useEffect(() => {
    if (!inView || animated.current) return;
    animated.current = true;

    const tick = (ts: number) => {
      if (!startRef.current) startRef.current = ts;
      const progress = Math.min((ts - startRef.current) / DURATION_MS, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.round(eased * target));
      if (progress < 1) frameRef.current = requestAnimationFrame(tick);
      else setCount(target);
    };

    frameRef.current = requestAnimationFrame(tick);
    return () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
    };
  }, [inView, target]);

  return (
    <>
      {prefix}
      {count}
      {suffix}
    </>
  );
}

// Card backgrounds
const BG_MUTED = "#f0f0f0";
const BG_GREEN = "var(--color-primary-light)";

// Card borders
const BORDER_MUTED = "#d0d0d0";
const BORDER_GREEN = "var(--color-primary)";

function NumberCard({
  target,
  suffix,
  prefix,
  label,
  inView,
  size = "md",
  bg = BG_GREEN,
  borderColor,
  style,
  className,
}: {
  target: number;
  suffix?: string;
  prefix?: string;
  label: string;
  inView: boolean;
  size?: "sm" | "md" | "lg";
  bg?: string;
  borderColor?: string;
  style?: React.CSSProperties;
  className?: string;
}) {
  const [hovered, setHovered] = useState(false);

  const numSize =
    size === "lg"
      ? "text-8xl md:text-9xl lg:text-[10rem]"
      : size === "md"
      ? "text-7xl md:text-8xl"
      : "text-6xl md:text-7xl";

  return (
    <div
      className={`rounded-2xl flex flex-col items-center justify-center text-center p-8 cursor-default transition-all duration-300 hover:scale-[1.03] hover:shadow-xl border ${className ?? ""}`}
      style={{ backgroundColor: bg, borderColor, ...style }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <p
        className={`${numSize} leading-none mb-3 transition-all duration-300`}
        style={{
          fontFamily: "var(--font-poppins), sans-serif",
          color: "var(--color-primary)",
          fontWeight: hovered ? 600 : 300,
        }}
      >
        <CountUp target={target} suffix={suffix} prefix={prefix} inView={inView} />
      </p>
      <p
        className="text-sm font-medium leading-snug max-w-[160px]"
        style={{
          fontFamily: "var(--font-inter), sans-serif",
          color: "var(--color-primary-dark)",
        }}
      >
        {label}
      </p>
    </div>
  );
}

function MapCard({ inView }: { inView: boolean }) {
  return (
    <div
      className="rounded-2xl flex flex-col items-center justify-center text-center p-8 gap-3 cursor-default hover:scale-[1.03] hover:shadow-xl border"
      style={{
        backgroundColor: BG_MUTED,
        borderColor: BORDER_MUTED,
        opacity: inView ? 1 : 0,
        transition: "opacity 0.6s, transform 0.3s, box-shadow 0.3s",
      }}
    >
      <Image
        src="/mapa-brasil.webp"
        alt="Mapa do Brasil"
        width={80}
        height={96}
        className="w-20 h-24 object-contain"
      />
      <p
        className="text-sm font-medium leading-snug"
        style={{
          fontFamily: "var(--font-inter), sans-serif",
          color: "var(--color-primary-dark)",
        }}
      >
        Atuação em território nacional
      </p>
    </div>
  );
}

export default function MetricsSection() {
  const { ref, inView } = useInView({ threshold: 0.15, triggerOnce: true });

  return (
    <section
      id="quem-somos"
      ref={ref}
      className="py-20 px-6"
      style={{ backgroundColor: "var(--color-bg)" }}
    >
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="mb-12">
          <h2
            className="text-3xl md:text-4xl font-bold mb-4"
            style={{
              fontFamily: "var(--font-poppins), sans-serif",
              color: "var(--color-text)",
            }}
          >
            Quem Somos
          </h2>
          <p
            className="text-base md:text-lg"
            style={{
              fontFamily: "var(--font-inter), sans-serif",
              color: "var(--color-text-secondary)",
            }}
          >
            A Núcleo Cultural é uma empresa com atuação nacional, especializada no
            desenvolvimento, execução e gestão de projetos através das Leis de
            Incentivo, com foco na Lei Rouanet. Atuamos com rigor técnico,
            transparência e total conformidade legal.
          </p>
        </div>

        {/* Bento grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {/* Row 1 — 3 equal small cards */}
          <NumberCard
            target={12}
            label="Anos de atuação"
            inView={inView}
            size="sm"
            bg={BG_MUTED}
            borderColor={BORDER_MUTED}
          />
          <MapCard inView={inView} />
          <NumberCard
            target={30}
            prefix="+"
            label="Anos de experiência corporativa dos sócios"
            inView={inView}
            size="sm"
            bg={BG_MUTED}
            borderColor={BORDER_MUTED}
          />

          {/* Row 2 — 271 left, 672k tall right (spans rows 2-3) */}
          <NumberCard
            target={271}
            label="Projetos Realizados"
            inView={inView}
            size="md"
            bg={BG_GREEN}
            borderColor={BORDER_GREEN}
          />
          <NumberCard
            target={672}
            suffix="k"
            label="Pessoas impactadas"
            inView={inView}
            size="lg"
            bg={BG_GREEN}
            borderColor={BORDER_GREEN}
            className="col-span-2 md:col-span-2 md:row-span-2"
          />

          {/* Row 3 — 325 left */}
          <NumberCard
            target={325}
            label="Municípios com projetos executados"
            inView={inView}
            size="md"
            bg={BG_GREEN}
            borderColor={BORDER_GREEN}
          />

          {/* Row 4 — 3 equal small cards */}
          <NumberCard
            target={137}
            label="Projetos Aprovados na lei Rouanet"
            inView={inView}
            size="sm"
            bg={BG_MUTED}
            borderColor={BORDER_MUTED}
          />
          <NumberCard
            target={134}
            label="Empresas patrocinadoras atendidas"
            inView={inView}
            size="sm"
            bg={BG_MUTED}
            borderColor={BORDER_MUTED}
          />
          <NumberCard
            target={51}
            label="Prestações de contas realizadas"
            inView={inView}
            size="sm"
            bg={BG_MUTED}
            borderColor={BORDER_MUTED}
          />
        </div>
      </div>
    </section>
  );
}
