"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase-browser";
import { getClientByUserId } from "@/services/dashboard";
import { getClientInstances } from "@/services/dashboard";
import type { Client, ProjectInstance } from "@/types";

export default function DashboardPage() {
  const router = useRouter();
  const [client, setClient] = useState<Client | null>(null);
  const [instances, setInstances] = useState<ProjectInstance[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }

      try {
        const clientData = await getClientByUserId(user.id);
        setClient(clientData);
        const instancesData = await getClientInstances(clientData.id);
        setInstances(instancesData);
      } catch {
        // usuário sem cliente associado ainda
      }

      setLoading(false);
    }

    load();
  }, [router]);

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
    <div
      className="min-h-[calc(100vh-64px)]"
      style={{ backgroundColor: "var(--color-bg-alt)" }}
    >
      <div className="max-w-5xl mx-auto px-6 py-12">
        {/* Saudação */}
        <div className="mb-10">
          <h1
            className="text-3xl font-bold mb-1"
            style={{ color: "var(--color-text)", fontFamily: "var(--font-poppins)" }}
          >
            Olá, {client?.name ?? "bem-vindo"}
          </h1>
          <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
            Acompanhe aqui os projetos monitorados pela sua organização.
          </p>
        </div>

        {/* Projetos */}
        <h2
          className="text-sm font-semibold uppercase tracking-widest mb-6"
          style={{ color: "var(--color-text-secondary)" }}
        >
          Projetos monitorados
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
          <div className="grid gap-4 sm:grid-cols-2">
            {instances.map((instance) => (
              <div
                key={instance.id}
                className="bg-white rounded-xl p-6 shadow-sm border cursor-pointer hover:shadow-md transition-shadow"
                style={{ borderColor: "#eeeeee" }}
                onClick={() => router.push(`/dashboard/projeto/${instance.id}`)}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-semibold mb-1" style={{ color: "var(--color-text)" }}>
                      {instance.project?.title ?? "Projeto"}
                    </h3>
                    {instance.project?.category && (
                      <span
                        className="text-xs px-2 py-0.5 rounded-full"
                        style={{ backgroundColor: "var(--color-primary-light)", color: "var(--color-primary-dark)" }}
                      >
                        {instance.project.category.name}
                      </span>
                    )}
                  </div>
                  <span
                    className="text-xs px-2 py-1 rounded-full font-medium shrink-0"
                    style={{
                      backgroundColor: instance.status === "running" ? "#dcfce7" : instance.status === "planned" ? "#fef9c3" : "#f3f4f6",
                      color: instance.status === "running" ? "#166534" : instance.status === "planned" ? "#854d0e" : "#374151",
                    }}
                  >
                    {instance.status === "running" ? "Em andamento" : instance.status === "planned" ? "Planejado" : "Concluído"}
                  </span>
                </div>
                {(instance.start_date || instance.end_date) && (
                  <p className="text-xs mt-3" style={{ color: "var(--color-text-secondary)" }}>
                    {instance.start_date && new Date(instance.start_date).toLocaleDateString("pt-BR")}
                    {instance.start_date && instance.end_date && " → "}
                    {instance.end_date && new Date(instance.end_date).toLocaleDateString("pt-BR")}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
