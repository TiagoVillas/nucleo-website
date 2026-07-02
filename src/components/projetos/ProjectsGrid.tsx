"use client";

import { useState } from "react";
import Image from "next/image";
import type { Project } from "@/types";
import ProjectModal from "./ProjectModal";

function ProjectCard({ project, onClick }: { project: Project; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="group flex flex-col rounded-2xl overflow-hidden border transition-all duration-200 hover:shadow-lg hover:-translate-y-1 text-left w-full"
      style={{ borderColor: "#e5e7eb" }}
    >
      {/* Cover image */}
      <div className="relative overflow-hidden bg-gray-100" style={{ aspectRatio: "4/3" }}>
        {project.category && (
          <span
            className="absolute top-3 right-3 z-10 px-2.5 py-1 rounded-full text-xs font-semibold"
            style={{
              backgroundColor: "var(--color-primary)",
              color: "#ffffff",
            }}
          >
            {project.category.name}
          </span>
        )}
        {project.cover_image ? (
          <Image
            src={project.cover_image}
            alt={project.title}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          />
        ) : (
          <div
            className="w-full h-full flex items-center justify-center"
            style={{ backgroundColor: "var(--color-primary-light)" }}
          >
            <svg
              width="48"
              height="48"
              viewBox="0 0 24 24"
              fill="none"
              stroke="var(--color-primary)"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <path d="M21 15l-5-5L5 21" />
            </svg>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex flex-col flex-grow p-5">
        {project.temporada && (
          <p
            className="text-xs font-medium mb-2"
            style={{ color: "var(--color-text-secondary)" }}
          >
            {project.temporada}
          </p>
        )}

        <h3
          className="text-base font-semibold leading-snug mb-2"
          style={{
            fontFamily: "var(--font-poppins), sans-serif",
            color: "var(--color-text)",
          }}
        >
          {project.title}
        </h3>

        {project.description && (
          <p
            className="text-sm leading-relaxed line-clamp-2 mb-4"
            style={{
              fontFamily: "var(--font-inter), sans-serif",
              color: "var(--color-text-secondary)",
            }}
          >
            {project.description}
          </p>
        )}

        {/* Metrics */}
        {!!(project.cidades || project.publico) && (
          <div
            className="flex items-center gap-4 mt-auto pt-4 border-t"
            style={{ borderColor: "#e5e7eb" }}
          >
            {!!project.cidades && (
              <div>
                <p
                  className="text-base font-bold leading-none"
                  style={{ color: "var(--color-primary)" }}
                >
                  {project.cidades.toLocaleString("pt-BR")}
                </p>
                <p
                  className="text-xs mt-0.5"
                  style={{ color: "var(--color-text-secondary)" }}
                >
                  cidades
                </p>
              </div>
            )}
            {!!project.publico && (
              <div>
                <p
                  className="text-base font-bold leading-none"
                  style={{ color: "var(--color-primary)" }}
                >
                  {project.publico.toLocaleString("pt-BR")}
                </p>
                <p
                  className="text-xs mt-0.5"
                  style={{ color: "var(--color-text-secondary)" }}
                >
                  pessoas impactadas
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </button>
  );
}

export default function ProjectsGrid({ projects }: { projects: Project[] }) {
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  // Extract unique categories from projects
  const categories = Array.from(
    new Map(
      projects
        .filter((p) => p.category)
        .map((p) => [p.category!.id, p.category!])
    ).values()
  );

  const filtered =
    activeCategory === null
      ? projects
      : projects.filter((p) => p.category?.id === activeCategory);

  return (
    <div className="max-w-7xl mx-auto px-4 pb-24">
      {/* Category filters */}
      {categories.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-10">
          <button
            onClick={() => setActiveCategory(null)}
            className="px-4 py-2 rounded-full text-sm font-medium transition-all duration-200"
            style={{
              backgroundColor:
                activeCategory === null
                  ? "var(--color-primary)"
                  : "var(--color-bg-alt)",
              color:
                activeCategory === null
                  ? "#ffffff"
                  : "var(--color-text-secondary)",
            }}
          >
            Todos
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className="px-4 py-2 rounded-full text-sm font-medium transition-all duration-200"
              style={{
                backgroundColor:
                  activeCategory === cat.id
                    ? "var(--color-primary)"
                    : "var(--color-bg-alt)",
                color:
                  activeCategory === cat.id
                    ? "#ffffff"
                    : "var(--color-text-secondary)",
              }}
            >
              {cat.name}
            </button>
          ))}
        </div>
      )}

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <p
            className="text-lg font-medium mb-2"
            style={{ color: "var(--color-text)" }}
          >
            Nenhum projeto encontrado
          </p>
          <p
            className="text-sm"
            style={{ color: "var(--color-text-secondary)" }}
          >
            Em breve novos projetos serão adicionados.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {filtered.map((project) => (
            <ProjectCard key={project.id} project={project} onClick={() => setSelectedProject(project)} />
          ))}
        </div>
      )}

      {selectedProject && (
        <ProjectModal project={selectedProject} onClose={() => setSelectedProject(null)} />
      )}
    </div>
  );
}
