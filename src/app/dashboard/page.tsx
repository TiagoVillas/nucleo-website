"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { supabase } from "@/lib/supabase-browser";
import {
  getClientByUserId,
  getClientInstances,
  getAllInstances,
  getMetricsByInstances,
  getCompletedCountByInstances,
} from "@/services/dashboard";
import type { Client, ProjectInstance, ProjectMetrics } from "@/types";

export default function DashboardPage() {
  const router = useRouter();
  const [isAdmin, setIsAdmin] = useState(false);
  const [client, setClient] = useState<Client | null>(null);
  const [instances, setInstances] = useState<ProjectInstance[]>([]);
  const [metricsMap, setMetricsMap] = useState<Record<string, ProjectMetrics>>({});
  const [completedMap, setCompletedMap] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [userEmail, setUserEmail] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setLoading(false); router.push("/login"); return; }
      setUserEmail(user.email ?? null);

      try {
        // Verifica se é admin
        const { data: roleData } = await supabase
          .from('client_users')
          .select('role')
          .eq('user_id', user.id)
          .maybeSingle();
        const admin = roleData?.role === 'admin';
        setIsAdmin(admin);

        if (admin) {
          // Admin vê todas as instâncias de todos os clientes
          const instancesData = await getAllInstances();
          setInstances(instancesData);

          if (instancesData.length > 0) {
            const ids = instancesData.map((i) => i.id);
            const [metricsResult, completedResult] = await Promise.allSettled([
              getMetricsByInstances(ids),
              getCompletedCountByInstances(ids),
            ]);
            const metricsList = metricsResult.status === 'fulfilled' ? metricsResult.value : [];
            const completed = completedResult.status === 'fulfilled' ? completedResult.value : {};
            const mMap: Record<string, ProjectMetrics> = {};
            for (const m of metricsList) mMap[m.project_instance_id] = m;
            setMetricsMap(mMap);
            setCompletedMap(completed);
          }
        } else {
          // Cliente normal — vê só os seus projetos
          const clientData = await getClientByUserId(user.id);
          if (!clientData) {
            setLoading(false);
            return;
          }
          setClient(clientData);
          const instancesData = await getClientInstances(clientData.id);
          setInstances(instancesData);

          if (instancesData.length > 0) {
            const ids = instancesData.map((i) => i.id);
            const [metricsResult, completedResult] = await Promise.allSettled([
              getMetricsByInstances(ids),
              getCompletedCountByInstances(ids),
            ]);
            const metricsList = metricsResult.status === 'fulfilled' ? metricsResult.value : [];
            const completed = completedResult.status === 'fulfilled' ? completedResult.value : {};
            const mMap: Record<string, ProjectMetrics> = {};
            for (const m of metricsList) mMap[m.project_instance_id] = m;
            setMetricsMap(mMap);
            setCompletedMap(completed);
          }
        }
      } catch (err) {
        console.error('[dashboard] load error:', err)
        setError('Não foi possível carregar os projetos. Tente novamente.')
      }

      setLoading(false);
    }
    load();
  }, [router]);

  if (error) {
    return (
      <div className="min-h-[calc(100vh-64px)] flex items-center justify-center">
        <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{error}</p>
      </div>
    );
  }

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

  return (
    <div className="min-h-[calc(100vh-64px)] relative" style={{ backgroundColor: "var(--color-bg-alt)" }}>
      <div className="max-w-5xl mx-auto px-6 py-12">
        <div className="mb-10">
          <h1
            className="text-3xl font-bold mb-1"
            style={{ color: "var(--color-text)", fontFamily: "var(--font-poppins)" }}
          >
            {isAdmin ? "Visão geral" : `Olá, ${client?.name ?? "bem-vindo"}`}
          </h1>
          <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
            {isAdmin
              ? "Todos os projetos monitorados por todos os clientes."
              : "Acompanhe aqui os projetos monitorados pela sua organização."}
          </p>
        </div>

        <h2
          className="text-sm font-semibold uppercase tracking-widest mb-6"
          style={{ color: "var(--color-text-secondary)" }}
        >
          {isAdmin ? `Todos os projetos — ${instances.length}` : "Projetos monitorados"}
        </h2>

        {instances.length === 0 ? (
          <div
            className="rounded-xl border-2 border-dashed flex flex-col items-center justify-center py-20 text-center"
            style={{ borderColor: "#dddddd" }}
          >
            <div
              className="w-12 h-12 rounded-full flex items-center justify-center mb-4"
              style={{ backgroundColor: "var(--color-primary-light)" }}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: "var(--color-primary)" }}>
                <path d="M3 3h18v18H3z" /><path d="M3 9h18M9 21V9" />
              </svg>
            </div>
            <p className="font-medium mb-1" style={{ color: "var(--color-text)" }}>
              Nenhum projeto registrado ainda
            </p>
            <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
              Quando um projeto for associado à sua conta, ele aparecerá aqui.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {instances.map((instance) => {
              const metrics = metricsMap[instance.id];
              const completed = completedMap[instance.id] ?? 0;
              const project = instance.project;

              return (
                <div
                  key={instance.id}
                  role="button"
                  tabIndex={0}
                  className="bg-white rounded-xl border overflow-hidden cursor-pointer hover:shadow-md transition-shadow flex"
                  style={{ borderColor: "#eeeeee", minHeight: 120 }}
                  onClick={() => router.push(`/dashboard/projeto/${instance.id}`)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') router.push(`/dashboard/projeto/${instance.id}`) }}
                >
                  {/* Imagem de capa */}
                  <div className="relative shrink-0" style={{ width: "35%", minWidth: 120, maxWidth: 200 }}>
                    {project?.cover_image ? (
                      <Image
                        src={project.cover_image}
                        alt={project.title}
                        fill
                        className="object-cover"
                        sizes="200px"
                      />
                    ) : (
                      <div
                        className="w-full h-full flex items-center justify-center text-2xl font-bold"
                        style={{ backgroundColor: "var(--color-primary-light)", color: "var(--color-primary)" }}
                      >
                        {project?.title?.[0]?.toUpperCase() ?? "P"}
                      </div>
                    )}
                  </div>

                  {/* Conteúdo */}
                  <div className="flex flex-col justify-between p-4 flex-1 min-w-0">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        {project?.category && (
                          <span
                            className="text-xs px-2 py-0.5 rounded-full"
                            style={{ backgroundColor: "var(--color-primary-light)", color: "var(--color-primary-dark)" }}
                          >
                            {project.category.name}
                          </span>
                        )}
                        {isAdmin && instance.client && (
                          <span
                            className="text-xs px-2 py-0.5 rounded-full font-medium"
                            style={{ backgroundColor: "#f3f4f6", color: "#6b7280" }}
                          >
                            {instance.client.name}
                          </span>
                        )}
                      </div>
                      <h3 className="font-semibold text-base leading-snug mb-1" style={{ color: "var(--color-text)" }}>
                        {project?.title ?? "Projeto"}
                      </h3>
                      {project?.description && (
                        <p
                          className="text-xs line-clamp-2"
                          style={{ color: "var(--color-text-secondary)" }}
                        >
                          {project.description}
                        </p>
                      )}
                    </div>

                    {metrics && (
                      <div className="flex flex-wrap gap-2 mt-3">
                        <span
                          className="text-xs px-2 py-0.5 rounded-full font-medium"
                          style={{
                            backgroundColor: completed > 0 ? "#dcfce7" : "#f3f4f6",
                            color: completed > 0 ? "#166534" : "#6b7280",
                          }}
                        >
                          {completed}/{metrics.presentations_count} apresentações concluídas
                        </span>
                        <span
                          className="text-xs px-2 py-0.5 rounded-full font-medium"
                          style={{ backgroundColor: "#f3f4f6", color: "#6b7280" }}
                        >
                          {metrics.people_impacted.toLocaleString("pt-BR")} pessoas impactadas
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* User info + logout — fixed bottom-left */}
      <div
        className="fixed bottom-5 left-5 flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg border"
        style={{ backgroundColor: "var(--color-bg)", borderColor: "#e5e7eb" }}
      >
        <div className="flex flex-col min-w-0">
          <span className="text-xs font-medium truncate max-w-[160px]" style={{ color: "var(--color-text-secondary)" }}>
            {userEmail}
          </span>
        </div>
        <button
          onClick={async () => {
            await supabase.auth.signOut();
            router.push("/login");
          }}
          className="text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors"
          style={{ backgroundColor: "var(--color-bg-alt)", color: "var(--color-text-secondary)" }}
        >
          Sair
        </button>
      </div>
    </div>
  );
}
