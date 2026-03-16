import { getAvailableProjects } from "@/services/projects";
import AvailableProjectsGrid from "@/components/projetos/AvailableProjectsGrid";
import type { Project } from "@/types";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Projetos Disponíveis | Núcleo Cultural",
  description:
    "Conheça os projetos culturais e sociais disponíveis para realização pela Núcleo Cultural.",
};

export default async function DisponiveisPage() {
  let projects: Project[] = [];
  try {
    projects = await getAvailableProjects();
  } catch (err) {
    console.error("[disponiveis] Erro ao buscar projetos:", err);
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
            Oportunidades
          </p>
          <h1
            className="text-4xl md:text-5xl font-bold mb-4"
            style={{
              fontFamily: "var(--font-poppins), sans-serif",
              color: "var(--color-text)",
            }}
          >
            Projetos Disponíveis
          </h1>
          <p
            className="text-lg max-w-2xl"
            style={{
              fontFamily: "var(--font-inter), sans-serif",
              color: "var(--color-text-secondary)",
            }}
          >
            Projetos culturais e sociais prontos para serem realizados em todo o
            território nacional.
          </p>
        </div>
      </section>

      {/* Grid + filtros */}
      <section className="pt-12">
        <AvailableProjectsGrid projects={projects} />
      </section>
    </main>
  );
}
