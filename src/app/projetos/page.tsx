import { getCompletedProjects } from "@/services/projects";
import ProjectsGrid from "@/components/projetos/ProjectsGrid";
import type { Project } from "@/types";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Projetos Realizados | Núcleo Cultural",
  description:
    "Conheça os projetos culturais e sociais realizados pela Núcleo Cultural em todo o Brasil.",
};

export default async function ProjetosPage() {
  let projects: Project[] = [];
  try {
    projects = await getCompletedProjects();
  } catch (err) {
    console.error("[projetos] Erro ao buscar projetos:", err);
  }

  return (
    <main style={{ backgroundColor: "var(--color-bg)" }}>
      {/* Hero */}
      <section
        className="py-16 px-6"
        style={{
          background:
            "linear-gradient(160deg, var(--color-primary-light) 0%, var(--color-bg) 60%)",
        }}
      >
        <div className="max-w-5xl mx-auto">
          <p
            className="text-sm font-semibold uppercase tracking-widest mb-3"
            style={{ color: "var(--color-primary)" }}
          >
            Portfólio
          </p>
          <h1
            className="text-4xl md:text-5xl font-bold mb-4"
            style={{
              fontFamily: "var(--font-poppins), sans-serif",
              color: "var(--color-text)",
            }}
          >
            Projetos Realizados
          </h1>
          <p
            className="text-lg max-w-2xl"
            style={{
              fontFamily: "var(--font-inter), sans-serif",
              color: "var(--color-text-secondary)",
            }}
          >
            Impacto que pode ser medido. Mais de 271 projetos executados em todo
            o território nacional.
          </p>
        </div>
      </section>

      {/* Grid + filtros */}
      <section className="pt-12">
        <ProjectsGrid projects={projects} />
      </section>
    </main>
  );
}
