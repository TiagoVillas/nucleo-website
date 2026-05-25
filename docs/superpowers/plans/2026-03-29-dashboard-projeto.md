# Dashboard — Cards e Página de Acompanhamento

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesenhar os cards de projetos no dashboard do cliente e criar a página de acompanhamento `/dashboard/projeto/[id]` com hero, métricas, régua de patrocinador e lista de apresentações.

**Architecture:** Os dados são carregados client-side via `supabase-browser`. O dashboard busca instâncias + métricas + contagem de concluídas em paralelo. A página de detalhe busca instância, métricas e apresentações, verificando ownership antes de renderizar.

**Tech Stack:** Next.js App Router, TypeScript, Tailwind CSS, Supabase (`@supabase/ssr`), `next/image`

---

## Mapa de arquivos

| Arquivo | Ação | Responsabilidade |
|---|---|---|
| `src/services/dashboard.ts` | Modificar | Adicionar `getMetricsByInstances`, `getCompletedCountByInstances`; corrigir `getInstanceMetrics` para retornar `null` em vez de lançar erro |
| `src/app/dashboard/page.tsx` | Modificar | Redesign dos cards com imagem, categoria, descrição, pills de métricas |
| `src/app/dashboard/projeto/[id]/page.tsx` | Reescrever | Página completa: hero, métricas, patrocinador, apresentações |

---

## Task 1: Novos serviços em `dashboard.ts`

**Files:**
- Modify: `src/services/dashboard.ts`

- [ ] **Passo 1: Adicionar `getMetricsByInstances` e `getCompletedCountByInstances`**

Abrir `src/services/dashboard.ts` e adicionar ao final do arquivo (mantendo o que já existe):

```typescript
// Busca métricas de várias instâncias de uma vez (para o dashboard)
export async function getMetricsByInstances(
  instanceIds: string[]
): Promise<ProjectMetrics[]> {
  if (instanceIds.length === 0) return []
  const { data, error } = await supabase
    .from('project_metrics')
    .select('*')
    .in('project_instance_id', instanceIds)
  if (error) throw error
  return data ?? []
}

// Retorna { [instanceId]: completedCount } para várias instâncias
export async function getCompletedCountByInstances(
  instanceIds: string[]
): Promise<Record<string, number>> {
  if (instanceIds.length === 0) return {}
  const { data, error } = await supabase
    .from('presentations')
    .select('project_instance_id')
    .in('project_instance_id', instanceIds)
    .eq('status', 'completed')
  if (error) throw error
  const result: Record<string, number> = {}
  for (const row of data ?? []) {
    result[row.project_instance_id] = (result[row.project_instance_id] ?? 0) + 1
  }
  return result
}
```

- [ ] **Passo 2: Corrigir `getInstanceMetrics` para retornar `null` em vez de lançar**

Localizar a função `getInstanceMetrics` existente e substituir:

```typescript
export async function getInstanceMetrics(instanceId: string): Promise<ProjectMetrics | null> {
  const { data, error } = await supabase
    .from('project_metrics')
    .select('*')
    .eq('project_instance_id', instanceId)
    .maybeSingle()
  if (error) throw error
  return data
}
```

- [ ] **Passo 3: Verificar que `getInstancePresentations` ordena por data ascendente**

Localizar a função `getInstancePresentations` existente e confirmar/ajustar:

```typescript
export async function getInstancePresentations(instanceId: string): Promise<Presentation[]> {
  const { data, error } = await supabase
    .from('presentations')
    .select('*')
    .eq('project_instance_id', instanceId)
    .order('presentation_date', { ascending: true })
  if (error) throw error
  return data ?? []
}
```

- [ ] **Passo 4: Commit**

```bash
git add src/services/dashboard.ts
git commit -m "feat: add batch metrics/completed-count services for dashboard"
```

---

## Task 2: Redesign dos cards no dashboard (`page.tsx`)

**Files:**
- Modify: `src/app/dashboard/page.tsx`

- [ ] **Passo 1: Atualizar imports e estado**

Substituir o conteúdo de `src/app/dashboard/page.tsx` por:

```tsx
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { supabase } from "@/lib/supabase-browser";
import {
  getClientByUserId,
  getClientInstances,
  getMetricsByInstances,
  getCompletedCountByInstances,
} from "@/services/dashboard";
import type { Client, ProjectInstance, ProjectMetrics } from "@/types";

export default function DashboardPage() {
  const router = useRouter();
  const [client, setClient] = useState<Client | null>(null);
  const [instances, setInstances] = useState<ProjectInstance[]>([]);
  const [metricsMap, setMetricsMap] = useState<Record<string, ProjectMetrics>>({});
  const [completedMap, setCompletedMap] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push("/login"); return; }

      try {
        const clientData = await getClientByUserId(user.id);
        setClient(clientData);
        const instancesData = await getClientInstances(clientData.id);
        setInstances(instancesData);

        if (instancesData.length > 0) {
          const ids = instancesData.map((i) => i.id);
          const [metrics, completed] = await Promise.all([
            getMetricsByInstances(ids),
            getCompletedCountByInstances(ids),
          ]);
          const mMap: Record<string, ProjectMetrics> = {};
          for (const m of metrics) mMap[m.project_instance_id] = m;
          setMetricsMap(mMap);
          setCompletedMap(completed);
        }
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
    <div className="min-h-[calc(100vh-64px)]" style={{ backgroundColor: "var(--color-bg-alt)" }}>
      <div className="max-w-5xl mx-auto px-6 py-12">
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
          <div className="flex flex-col gap-4">
            {instances.map((instance) => {
              const metrics = metricsMap[instance.id];
              const completed = completedMap[instance.id] ?? 0;
              const project = instance.project;

              return (
                <div
                  key={instance.id}
                  className="bg-white rounded-xl border overflow-hidden cursor-pointer hover:shadow-md transition-shadow flex"
                  style={{ borderColor: "#eeeeee", minHeight: 120 }}
                  onClick={() => router.push(`/dashboard/projeto/${instance.id}`)}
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
                      {project?.category && (
                        <span
                          className="inline-block text-xs px-2 py-0.5 rounded-full mb-1"
                          style={{ backgroundColor: "var(--color-primary-light)", color: "var(--color-primary-dark)" }}
                        >
                          {project.category.name}
                        </span>
                      )}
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
    </div>
  );
}
```

- [ ] **Passo 2: Verificar no browser que os cards aparecem corretamente**

Acessar `/dashboard` logado como cliente. Verificar:
- Imagem de capa aparece à esquerda
- Categoria, título, descrição visíveis
- Pills de métricas aparecem (se houver métricas no banco)
- Clicar no card navega para `/dashboard/projeto/[id]`

- [ ] **Passo 3: Commit**

```bash
git add src/app/dashboard/page.tsx
git commit -m "feat: redesign dashboard project cards with cover image and metrics"
```

---

## Task 3: Página de acompanhamento `/dashboard/projeto/[id]`

**Files:**
- Rewrite: `src/app/dashboard/projeto/[id]/page.tsx`

- [ ] **Passo 1: Reescrever a página de detalhe**

Substituir o conteúdo de `src/app/dashboard/projeto/[id]/page.tsx` por:

```tsx
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { supabase } from "@/lib/supabase-browser";
import {
  getClientByUserId,
  getClientInstances,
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

export default function ProjetoClientePage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const [instance, setInstance] = useState<ProjectInstance | null>(null);
  const [metrics, setMetrics] = useState<ProjectMetrics | null>(null);
  const [presentations, setPresentations] = useState<Presentation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.push("/login"); return; }

      try {
        const clientData = await getClientByUserId(user.id);
        const instances = await getClientInstances(clientData.id);
        const found = instances.find((i) => i.id === params.id);
        if (!found) { router.push("/dashboard"); return; }

        setInstance(found);

        const [m, p] = await Promise.all([
          getInstanceMetrics(params.id),
          getInstancePresentations(params.id),
        ]);
        setMetrics(m);
        setPresentations(p);
      } catch {
        router.push("/dashboard");
      }

      setLoading(false);
    }
    load();
  }, [params.id, router]);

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
```

- [ ] **Passo 2: Verificar no browser**

Acessar `/dashboard` → clicar em um card → verificar:
- Hero com imagem + overlay + título + botão voltar
- Bloco de 3 métricas (se houver métricas no banco)
- Régua do patrocinador (se `sponsor_logo` preenchido na instância)
- Lista de apresentações com número sequencial, status colorido, cidade, data, público, endereço
- Botão voltar leva de volta ao `/dashboard`

- [ ] **Passo 3: Commit**

```bash
git add src/app/dashboard/projeto/[id]/page.tsx
git commit -m "feat: project detail page with hero, metrics, sponsor bar and presentations list"
```

---

## Task 4: Push e verificação em produção

- [ ] **Passo 1: Push**

```bash
git push origin main
```

- [ ] **Passo 2: Verificar no Vercel após deploy**

- Abrir o dashboard em produção
- Confirmar que imagens carregam (Next.js `Image` requer domínios configurados no `next.config`)
- Se imagens não carregarem, verificar `next.config.js` e adicionar o domínio do Supabase Storage:

```js
// next.config.js ou next.config.ts
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.supabase.co',
      },
    ],
  },
}
```

Após ajuste, commitar e fazer novo push.
