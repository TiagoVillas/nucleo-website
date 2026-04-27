# Modal de projeto disponível: esconder métricas + botão de contato

**Data:** 2026-04-27
**Escopo:** Pequena adição em `ProjectModal.tsx` + repassar prop em `AvailableProjectsGrid.tsx`. Quando o modal abre via `/disponiveis`, não exibe métricas e mostra botão de "Solicitar mais informações" via mailto.

## Contexto

`ProjectModal` é compartilhado entre `/projetos` (realizados) e `/disponiveis`. Hoje mostra métricas (`cidades` + `publico`) em ambos. Para `/disponiveis`, o usuário não quer expor números (mesmo se preenchidos) e quer um CTA pra contato.

## Mudanças

### 1. `src/components/projetos/ProjectModal.tsx`

**Aceita uma nova prop `variant`:**

```tsx
type Variant = 'realized' | 'available'

export default function ProjectModal({
  project,
  variant = 'realized',
  onClose,
}: {
  project: Project
  variant?: Variant
  onClose: () => void
}) {
  ...
}
```

`variant = 'realized'` (default) preserva o comportamento atual.
`variant = 'available'` muda 2 coisas:

**A. Esconder bloco de métricas:**

Hoje:

```tsx
{(project.cidades || project.publico) && (
  <div className="flex gap-8 pt-5 border-t" style={{ borderColor: "#e5e7eb" }}>
    ...
  </div>
)}
```

Vira:

```tsx
{variant === 'realized' && (project.cidades || project.publico) && (
  <div className="flex gap-8 pt-5 border-t" style={{ borderColor: "#e5e7eb" }}>
    ...
  </div>
)}
```

**B. Inserir botão "Solicitar mais informações" no `variant === 'available'`:**

Imediatamente APÓS o bloco condicional de métricas (ou seja, ainda dentro do `<div className="p-6 md:p-8">`), adicionar:

```tsx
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
```

Estilo: botão pill grande, fundo primário, texto branco, ocupa largura total (`w-full`). Hover via transição CSS herdada.

### 2. `src/components/projetos/AvailableProjectsGrid.tsx`

Hoje renderiza:

```tsx
{selectedProject && (
  <ProjectModal project={selectedProject} onClose={() => setSelectedProject(null)} />
)}
```

Vira:

```tsx
{selectedProject && (
  <ProjectModal
    project={selectedProject}
    variant="available"
    onClose={() => setSelectedProject(null)}
  />
)}
```

`ProjectsGrid.tsx` (em `/projetos`) NÃO muda — usa o default `'realized'`.

## Resultado visual

**`/projetos` (realizados):** modal igual a hoje (com métricas).

**`/disponiveis`:** modal sem métricas, com botão grande verde "Solicitar mais informações" no fim.

## Mailto

`mailto:contato@nucleocultural.com?subject=Interesse%20no%20projeto%3A%20Foo%20Bar` abre o cliente de email do usuário (Gmail, Outlook, Apple Mail) com email destinatário e assunto preenchidos. `encodeURIComponent` escapa espaços e caracteres especiais do título.

## Fora de escopo

- Formulário web em vez de mailto (defer)
- Body pré-preenchido (nome do usuário, organização) — defer
- Tracking / analytics do clique do CTA
- Cópia diferente do botão por categoria
