"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { supabase } from "@/lib/supabase-browser";
import {
  getClientByUserId,
  getClientInstances,
  getInstanceById,
  getInstanceMetrics,
  getInstancePresentations,
} from "@/services/dashboard";
import type { ProjectInstance, ProjectMetrics, Presentation } from "@/types";

const STATUS_LABEL: Record<string, string> = {
  completed: "Concluída",
  scheduled: "Agendada",
  rescheduled: "Remarcada",
  cancelled: "Cancelada",
};

const STATUS_STYLE: Record<string, { bg: string; color: string }> = {
  completed:  { bg: "#dcfce7", color: "#166534" },
  scheduled:  { bg: "#dbeafe", color: "#1e40af" },
  rescheduled: { bg: "#fef9c3", color: "#854d0e" },
  cancelled:  { bg: "#fee2e2", color: "#991b1b" },
};

function formatDate(dateStr: string | null) {
  if (!dateStr) return null;
  return new Date(dateStr).toLocaleString("pt-BR", {
    day: "2-digit", month: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

export default function ProjetoClientePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [instance, setInstance] = useState<ProjectInstance | null>(null);
  const [metrics, setMetrics] = useState<ProjectMetrics | null>(null);
  const [presentations, setPresentations] = useState<Presentation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setLoading(false); router.push("/login"); return; }

      try {
        // Verifica se é admin
        const { data: roleData } = await supabase
          .from('client_users')
          .select('role')
          .eq('user_id', user.id)
          .maybeSingle();
        const isAdmin = roleData?.role === 'admin';

        let found: ProjectInstance | null = null;
        if (isAdmin) {
          found = await getInstanceById(id);
        } else {
          const clientData = await getClientByUserId(user.id);
          if (!clientData) { router.push("/dashboard"); return; }
          const instances = await getClientInstances(clientData.id);
          found = instances.find((i) => i.id === id) ?? null;
        }
        if (!found) { router.push("/dashboard"); return; }

        setInstance(found);

        const [m, p] = await Promise.all([
          getInstanceMetrics(id),
          getInstancePresentations(id),
        ]);
        setMetrics(m);
        setPresentations(p);
      } catch {
        setLoading(false);
        router.push("/dashboard");
      }

      setLoading(false);
    }
    load();
  }, [id, router]);

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-64px)] flex items-center justify-center">
        <div
          className="w-8 h-8 rounded-full border-2 border-t-transparent animate-spin"
          style={{ borderColor: "var(--color-primary)", borderTopColor: "transparent" }}
        />
      </div>
    );
  }

  if (!instance) return null;

  const project = instance.project;

  return (
    <div className="min-h-[calc(100vh-64px)]" style={{ backgroundColor: "var(--color-bg-alt)" }}>

      {/* Hero */}
      <div className="relative w-full overflow-hidden" style={{ height: 300 }}>
        {project?.cover_image ? (
          <Image
            src={project.cover_image}
            alt={project?.title ?? ""}
            fill
            className="object-cover"
            sizes="100vw"
            priority
          />
        ) : (
          <div className="w-full h-full" style={{ backgroundColor: "var(--color-bg-dark)" }} />
        )}
        {/* Overlay gradiente */}
        <div
          className="absolute inset-0"
          style={{ background: "linear-gradient(to top, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0.2) 60%, transparent 100%)" }}
        />
        {/* Textos sobre o hero */}
        <div className="absolute bottom-0 left-0 right-0 p-6 md:p-10">
          {project?.category && (
            <span
              className="inline-block text-xs px-2 py-0.5 rounded-full mb-2 font-medium"
              style={{ backgroundColor: "var(--color-primary)", color: "white" }}
            >
              {project.category.name}
            </span>
          )}
          <h1
            className="text-2xl md:text-3xl font-bold text-white"
            style={{ fontFamily: "var(--font-poppins)" }}
          >
            {project?.title ?? "Projeto"}
          </h1>
        </div>
        {/* Botão voltar */}
        <button
          onClick={() => router.push("/dashboard")}
          className="absolute top-4 left-4 md:top-6 md:left-6 flex items-center gap-1 text-sm text-white font-medium px-3 py-1.5 rounded-lg transition-colors"
          style={{ backgroundColor: "rgba(0,0,0,0.35)" }}
        >
          ← Voltar
        </button>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-10 flex flex-col gap-10">

        {/* Métricas */}
        {metrics && (
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: "Apresentações", value: metrics.presentations_count },
              { label: "Pessoas Impactadas", value: metrics.people_impacted.toLocaleString("pt-BR") },
              { label: "Cidades", value: metrics.cities_count },
            ].map(({ label, value }) => (
              <div
                key={label}
                className="bg-white rounded-xl border p-6 text-center"
                style={{ borderColor: "#eeeeee" }}
              >
                <p
                  className="font-bold mb-1"
                  style={{ fontSize: "2rem", color: "var(--color-text)", fontFamily: "var(--font-poppins)" }}
                >
                  {value}
                </p>
                <p className="text-xs font-medium uppercase tracking-wide" style={{ color: "var(--color-text-secondary)" }}>
                  {label}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* Régua do patrocinador */}
        {instance.sponsor_logo && (
          <div
            className="bg-white rounded-xl border py-6 px-10 flex items-center justify-center"
            style={{ borderColor: "#eeeeee" }}
          >
            <Image
              src={instance.sponsor_logo}
              alt={instance.sponsor_name ?? "Patrocinador"}
              width={600}
              height={80}
              className="object-contain w-full"
              style={{ maxHeight: 80 }}
            />
          </div>
        )}

        {/* Lista de apresentações */}
        <div>
          <h2
            className="text-lg font-bold mb-4"
            style={{ color: "var(--color-text)", fontFamily: "var(--font-poppins)" }}
          >
            Apresentações
          </h2>

          {presentations.length === 0 ? (
            <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
              Nenhuma apresentação registrada ainda.
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {presentations.map((p, idx) => {
                const style = STATUS_STYLE[p.status] ?? STATUS_STYLE.scheduled;
                return (
                  <div
                    key={p.id}
                    className="bg-white rounded-xl border p-5"
                    style={{ borderColor: "#eeeeee" }}
                  >
                    <div className="flex items-start justify-between gap-4 mb-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="text-sm font-bold shrink-0"
                          style={{ color: "var(--color-primary)", fontFamily: "var(--font-poppins)" }}
                        >
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <span className="font-semibold truncate" style={{ color: "var(--color-text)" }}>
                          {p.location_name ?? p.title ?? "Apresentação"}
                        </span>
                      </div>
                      <span
                        className="text-xs px-2 py-0.5 rounded-full font-medium shrink-0"
                        style={{ backgroundColor: style.bg, color: style.color }}
                      >
                        {STATUS_LABEL[p.status] ?? p.status}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs" style={{ color: "var(--color-text-secondary)" }}>
                      {p.city && <span>{p.city}</span>}
                      {p.presentation_date && <span>{formatDate(p.presentation_date)}</span>}
                      {p.audience && <span>{p.audience.toLocaleString("pt-BR")} pessoas</span>}
                    </div>

                    {p.address && (
                      <p className="text-xs mt-1" style={{ color: "#aaaaaa" }}>
                        {p.address}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
