'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { getProjects } from '@/services/projects'
import { deleteProject, getCategories } from '@/services/admin'
import type { Project, Category } from '@/types'

const TABS = [
  { key: 'available', label: 'Disponíveis' },
  { key: 'realized', label: 'Realizados' },
  { key: 'all', label: 'Todos' },
] as const

type Tab = typeof TABS[number]['key']

const SORT_OPTIONS = [
  { key: 'az', label: 'A-Z' },
  { key: 'za', label: 'Z-A' },
  { key: 'newest', label: 'Mais recentes' },
  { key: 'oldest', label: 'Mais antigos' },
] as const

type Sort = typeof SORT_OPTIONS[number]['key']

function TrashIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#e53e3e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14H6L5 6" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
      <path d="M9 6V4h6v2" />
    </svg>
  )
}

export default function AdminProjectsPage() {
  const router = useRouter()
  const [projects, setProjects] = useState<Project[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const [tab, setTab] = useState<Tab>('available')
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState<string>('')
  const [sort, setSort] = useState<Sort>('az')

  useEffect(() => {
    Promise.all([getProjects(), getCategories()])
      .then(([p, c]) => {
        setProjects(p)
        setCategories(c)
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Erro ao carregar projetos.'))
      .finally(() => setLoading(false))
  }, [])

  async function handleDelete(e: React.MouseEvent, id: string, title: string) {
    e.stopPropagation()
    if (!confirm(`Excluir o projeto "${title}"? Esta ação não pode ser desfeita.`)) return
    setDeletingId(id)
    try {
      await deleteProject(id)
      setProjects((prev) => prev.filter((p) => p.id !== id))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir projeto.')
    } finally {
      setDeletingId(null)
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = projects.filter((p) => {
      const matchesTab =
        tab === 'all' ||
        (tab === 'available' ? p.is_available : p.is_realized)
      const matchesSearch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        (p.category?.name ?? '').toLowerCase().includes(q)
      const matchesCategory = !categoryId || p.category_id === categoryId
      return matchesTab && matchesSearch && matchesCategory
    })

    const sorters: Record<Sort, (a: Project, b: Project) => number> = {
      az: (a, b) => a.title.localeCompare(b.title, 'pt-BR'),
      za: (a, b) => b.title.localeCompare(a.title, 'pt-BR'),
      newest: (a, b) => b.created_at.localeCompare(a.created_at),
      oldest: (a, b) => a.created_at.localeCompare(b.created_at),
    }

    return [...list].sort(sorters[sort])
  }, [projects, tab, search, categoryId, sort])

  const tabBtnStyle = (active: boolean): React.CSSProperties => ({
    padding: '10px 18px',
    background: 'none',
    border: 'none',
    borderBottom: `2px solid ${active ? '#95c13d' : 'transparent'}`,
    color: active ? '#1a1a1a' : '#888',
    fontWeight: active ? 700 : 500,
    fontSize: 14,
    cursor: 'pointer',
    transition: 'all 0.15s',
  })

  const filterInputStyle: React.CSSProperties = {
    padding: '9px 12px',
    border: '1px solid #e0e0e0',
    borderRadius: 6,
    fontSize: 14,
    background: 'white',
    outline: 'none',
    boxSizing: 'border-box',
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, color: '#1a1a1a' }}>Projetos</h1>
        <Link href="/admin/projects/new" style={{ background: '#95c13d', color: 'white', padding: '8px 16px', borderRadius: 6, textDecoration: 'none', fontWeight: 600, fontSize: 14 }}>
          + Novo Projeto
        </Link>
      </div>

      {/* Abas */}
      <div style={{ display: 'flex', gap: 4, borderBottom: '1px solid #e0e0e0', marginBottom: 16 }}>
        {TABS.map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)} style={tabBtnStyle(tab === t.key)}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Filtros */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 20, alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 220px' }}>
          <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#aaa', fontSize: 15, pointerEvents: 'none' }}>🔍</span>
          <input
            type="text"
            placeholder="Buscar por título ou categoria..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ ...filterInputStyle, width: '100%', padding: '9px 12px 9px 36px' }}
          />
        </div>
        <select
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          style={{ ...filterInputStyle, minWidth: 180 }}
        >
          <option value="">Todas as categorias</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as Sort)}
          style={{ ...filterInputStyle, minWidth: 160 }}
        >
          {SORT_OPTIONS.map((o) => (
            <option key={o.key} value={o.key}>{o.label}</option>
          ))}
        </select>
      </div>

      {error && <p style={{ color: '#e53e3e', marginBottom: 16 }}>{error}</p>}

      {loading ? (
        <p style={{ color: '#555' }}>Carregando...</p>
      ) : (
        <div style={{ background: 'white', borderRadius: 8, border: '1px solid #e0e0e0', overflow: 'hidden', overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead>
              <tr style={{ background: '#f8f9fa', borderBottom: '1px solid #e0e0e0' }}>
                <th style={{ padding: '10px 16px', textAlign: 'left', color: '#555', fontWeight: 600 }}>Título</th>
                <th style={{ padding: '10px 16px', textAlign: 'left', color: '#555', fontWeight: 600 }}>Categoria</th>
                <th style={{ padding: '10px 16px', textAlign: 'left', color: '#555', fontWeight: 600 }}>Status</th>
                <th style={{ padding: '10px 16px', textAlign: 'left', color: '#555', fontWeight: 600 }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ padding: '20px 16px', color: '#888', textAlign: 'center' }}>
                    {search || categoryId ? 'Nenhum projeto encontrado para os filtros selecionados.' : 'Nenhum projeto nesta aba.'}
                  </td>
                </tr>
              ) : filtered.map((project) => (
                <tr
                  key={project.id}
                  onClick={() => router.push(`/admin/projects/${project.id}`)}
                  style={{ borderBottom: '1px solid #f0f0f0', cursor: 'pointer' }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = '#fafafa')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                >
                  <td style={{ padding: '12px 16px', fontWeight: 500, color: '#1a1a1a' }}>{project.title}</td>
                  <td style={{ padding: '12px 16px', color: '#555' }}>{project.category?.name ?? '—'}</td>
                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                      {project.is_available && (
                        <span style={{ background: '#eef4e1', color: '#7aa832', padding: '2px 10px', borderRadius: 10, fontSize: 12 }}>
                          Disponível
                        </span>
                      )}
                      {project.is_realized && (
                        <span style={{ background: '#dbeafe', color: '#1e40af', padding: '2px 10px', borderRadius: 10, fontSize: 12 }}>
                          Realizado
                        </span>
                      )}
                    </div>
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <button
                      onClick={(e) => handleDelete(e, project.id, project.title)}
                      disabled={deletingId === project.id}
                      style={{
                        background: 'none', border: 'none',
                        cursor: deletingId === project.id ? 'default' : 'pointer',
                        opacity: deletingId === project.id ? 0.4 : 1,
                        padding: 4,
                        borderRadius: 4,
                        display: 'flex', alignItems: 'center',
                      }}
                      title="Excluir"
                    >
                      <TrashIcon />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
