"use client";

import { useEffect } from "react";
import Image from "next/image";
import type { Project } from "@/types";

type Variant = 'realized' | 'available'

export default function ProjectModal({
  project,
  variant = 'realized',
  onClose,
}: {
  project: Project;
  variant?: Variant;
  onClose: () => void;
}) {
  // Fecha com Escape
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleKey);
    // Trava scroll do body
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: "rgba(0,0,0,0.6)" }}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl"
        style={{ backgroundColor: "var(--color-bg)" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Botão fechar */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 w-9 h-9 flex items-center justify-center rounded-full transition-colors"
          style={{ backgroundColor: "rgba(0,0,0,0.35)", color: "#fff" }}
          aria-label="Fechar"
        >
          ✕
        </button>

        {/* Imagem de capa */}
        <div className="relative overflow-hidden rounded-t-2xl" style={{ aspectRatio: "16/7" }}>
          {project.cover_image ? (
            <Image
              src={project.cover_image}
              alt={project.title}
              fill
              className="object-cover"
              sizes="(max-width: 768px) 100vw, 700px"
            />
          ) : (
            <div
              className="w-full h-full flex items-center justify-center"
              style={{ backgroundColor: "var(--color-primary-light)" }}
            >
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none"
                stroke="var(--color-primary)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <path d="M21 15l-5-5L5 21" />
              </svg>
            </div>
          )}
          {project.category && (
            <span
              className="absolute bottom-4 left-4 px-3 py-1 rounded-full text-xs font-semibold"
              style={{ backgroundColor: "var(--color-primary)", color: "#fff" }}
            >
              {project.category.name}
            </span>
          )}
        </div>

        {/* Conteúdo */}
        <div className="p-6 md:p-8">
          {project.temporada && (
            <p className="text-xs font-medium mb-2" style={{ color: "var(--color-text-secondary)" }}>
              {project.temporada}
            </p>
          )}

          <h2
            className="text-2xl font-bold mb-3"
            style={{ fontFamily: "var(--font-poppins), sans-serif", color: "var(--color-text)" }}
          >
            {project.title}
          </h2>

          {project.description && (
            <p
              className="text-sm leading-relaxed mb-6"
              style={{ fontFamily: "var(--font-inter), sans-serif", color: "var(--color-text-secondary)" }}
            >
              {project.description}
            </p>
          )}

          {/* Métricas */}
          {variant === 'realized' && !!(project.cidades || project.publico) && (
            <div
              className="flex gap-8 pt-5 border-t"
              style={{ borderColor: "#e5e7eb" }}
            >
              {!!project.cidades && (
                <div>
                  <p className="text-2xl font-bold" style={{ color: "var(--color-primary)" }}>
                    {project.cidades.toLocaleString("pt-BR")}
                  </p>
                  <p className="text-xs mt-0.5" style={{ color: "var(--color-text-secondary)" }}>
                    cidades
                  </p>
                </div>
              )}
              {!!project.publico && (
                <div>
                  <p className="text-2xl font-bold" style={{ color: "var(--color-primary)" }}>
                    {project.publico.toLocaleString("pt-BR")}
                  </p>
                  <p className="text-xs mt-0.5" style={{ color: "var(--color-text-secondary)" }}>
                    pessoas impactadas
                  </p>
                </div>
              )}
            </div>
          )}

          {variant === 'available' && (
            <a
              href={`mailto:contato@nucleocultural.com?subject=${encodeURIComponent(`Interesse no projeto: ${project.title}`)}`}
              className="inline-flex items-center justify-center w-full mt-2 px-6 py-3 rounded-full text-sm font-semibold transition-colors"
              style={{
                backgroundColor: 'var(--color-primary)',
                color: '#ffffff',
              }}
            >
              Solicitar mais informações
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
