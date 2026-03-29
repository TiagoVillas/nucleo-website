'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { getProjects } from '@/services/projects'
import { deleteProject } from '@/services/admin'
import type { Project } from '@/types'

export default function AdminProjectsPage() {
  const router = useRouter()
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [search, setSearch] = useState('')

  useEffect(() => {
    getProjects()
      .then((data) => setProjects(data))
      .catch((err) => setError(err instanceof Error ? err.message : 'Erro ao carregar projetos.'))
      .finally(() => setLoading(false))
  }, [])

  async function handleDelete(id: string, title: string) {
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

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, color: '#1a1a1a' }}>Projetos</h1>
        <Link href="/admin/projects/new" style={{ background: '#95c13d', color: 'white', padding: '8px 16px', borderRadius: 6, textDecoration: 'none', fontWeight: 600, fontSize: 14 }}>
          + Novo Projeto
        </Link>
      </div>

      <div style={{ position: 'relative', marginBottom: 20 }}>
        <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#aaa', fontSize: 15, pointerEvents: 'none' }}>🔍</span>
        <input
          type="text"
          placeholder="Buscar por título ou categoria..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ width: '100%', padding: '9px 12px 9px 36px', border: '1px solid #e0e0e0', borderRadius: 6, fontSize: 14, boxSizing: 'border-box', outline: 'none', background: 'white' }}
        />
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
              {(() => {
                const filtered = projects.filter((p) => {
                  const q = search.toLowerCase()
                  return p.title.toLowerCase().includes(q) || (p.category?.name ?? '').toLowerCase().includes(q)
                })
                if (filtered.length === 0) return (
                  <tr>
                    <td colSpan={4} style={{ padding: '20px 16px', color: '#888', textAlign: 'center' }}>
                      {search ? `Nenhum projeto encontrado para "${search}".` : 'Nenhum projeto cadastrado.'}
                    </td>
                  </tr>
                )
                return filtered.map((project) => (
                <tr key={project.id} style={{ borderBottom: '1px solid #f0f0f0' }}>
                  <td style={{ padding: '12px 16px', fontWeight: 500, color: '#1a1a1a' }}>{project.title}</td>
                  <td style={{ padding: '12px 16px', color: '#555' }}>{project.category?.name ?? '—'}</td>
                  <td style={{ padding: '12px 16px' }}>
                    <span style={{
                      background: project.is_available ? '#eef4e1' : '#f0f0f0',
                      color: project.is_available ? '#7aa832' : '#888',
                      padding: '2px 10px',
                      borderRadius: 10,
                      fontSize: 12,
                    }}>
                      {project.is_available ? 'Disponível' : 'Esgotado'}
                    </span>
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ display: 'flex', gap: 12 }}>
                      <button
                        onClick={() => router.push(`/admin/projects/${project.id}`)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#555', fontSize: 16 }}
                        title="Editar"
                      >✏️</button>
                      <button
                        onClick={() => handleDelete(project.id, project.title)}
                        disabled={deletingId === project.id}
                        style={{ background: 'none', border: 'none', cursor: deletingId === project.id ? 'default' : 'pointer', color: '#e53e3e', fontSize: 16, opacity: deletingId === project.id ? 0.4 : 1 }}
                        title="Excluir"
                      >🗑️</button>
                    </div>
                  </td>
                </tr>
              ))
              })()}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
