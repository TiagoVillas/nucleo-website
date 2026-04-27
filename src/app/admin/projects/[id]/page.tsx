'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { getProjectById, getCategories, updateProject } from '@/services/admin'
import { uploadImage } from '@/services/upload'
import { generateSlug } from '@/utils/slug'
import type { Project, Category } from '@/types'
import type { ProjectFormData } from '@/services/admin'

function TrashIcon({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#e53e3e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14H6L5 6" />
      <path d="M10 11v6" /><path d="M14 11v6" />
      <path d="M9 6V4h6v2" />
    </svg>
  )
}

const inputStyle: React.CSSProperties = {
  width: '100%', padding: '8px 12px', border: '1px solid #ddd',
  borderRadius: 6, fontSize: 14, boxSizing: 'border-box',
}
const labelStyle: React.CSSProperties = {
  display: 'block', fontSize: 13, color: '#555', marginBottom: 4, fontWeight: 500,
}
const STATUS_LABELS: Record<string, string> = {
  running: 'Em execução', completed: 'Concluída', planned: 'Planejada',
}

export default function EditProjectPage() {
  const router = useRouter()
  const params = useParams()
  const projectId = params.id as string

  const [project, setProject] = useState<Project | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [loadingPage, setLoadingPage] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [savingProject, setSavingProject] = useState(false)
  const [projectError, setProjectError] = useState('')
  const [projectSuccess, setProjectSuccess] = useState('')
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)

  const [form, setForm] = useState<
    Omit<ProjectFormData, 'cover_image' | 'cidades' | 'publico'> & {
      cover_image: string
      cidades: string
      publico: string
    }
  >({
    title: '', slug: '', description: '', category_id: '', cover_image: '',
    temporada: '', is_available: true, is_realized: false,
    cidades: '', publico: '',
  })

  useEffect(() => {
    async function load() {
      try {
        const [p, cats] = await Promise.all([
          getProjectById(projectId),
          getCategories(),
        ])
        if (p) {
          setProject(p)
          setForm({
            title: p.title,
            slug: p.slug,
            description: p.description ?? '',
            category_id: p.category_id ?? '',
            cover_image: p.cover_image ?? '',
            temporada: p.temporada ?? '',
            is_available: p.is_available,
            is_realized: p.is_realized,
            cidades: p.cidades?.toString() ?? '',
            publico: p.publico?.toString() ?? '',
          })
        }
        setCategories(cats)
      } catch (err) {
        setLoadError(err instanceof Error ? err.message : 'Erro ao carregar projeto.')
      } finally {
        setLoadingPage(false)
      }
    }
    load()
  }, [projectId])

  async function handleSaveProject(e: React.FormEvent) {
    e.preventDefault()
    setSavingProject(true)
    setProjectError('')
    setProjectSuccess('')
    try {
      let cover_image = form.cover_image
      if (imageFile) cover_image = await uploadImage(imageFile, 'projects')
      await updateProject(projectId, {
        title: form.title,
        slug: form.slug,
        description: form.description || null,
        category_id: form.category_id || null,
        cover_image: cover_image || null,
        temporada: form.temporada || null,
        is_available: form.is_available,
        is_realized: form.is_realized,
        cidades: form.cidades === '' ? null : Number(form.cidades),
        publico: form.publico === '' ? null : Number(form.publico),
      })
      setProjectSuccess('Projeto salvo com sucesso!')
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao salvar.'
      setProjectError(msg.includes('23505') ? 'Esse slug já existe.' : msg)
    } finally {
      setSavingProject(false)
    }
  }

  if (loadingPage) return <p style={{ color: '#555', padding: 16 }}>Carregando...</p>
  if (loadError) return <p style={{ color: '#e53e3e', padding: 16 }}>{loadError}</p>
  if (!project) return <p style={{ color: '#e53e3e', padding: 16 }}>Projeto não encontrado.</p>

  return (
    <div style={{ width: '100%' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <button
          onClick={() => router.push('/admin/projects')}
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#555', fontSize: 20, flexShrink: 0 }}
        >←</button>
        <h1 style={{ fontSize: 22, fontWeight: 700, color: '#1a1a1a', margin: 0 }}>Editar Projeto</h1>
      </div>

      {/* Formulário do projeto */}
      <form onSubmit={handleSaveProject} style={{ background: 'white', borderRadius: 8, border: '1px solid #e0e0e0', padding: 20, display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 24 }}>
        <h2 style={{ fontSize: 15, fontWeight: 700, color: '#1a1a1a', margin: 0 }}>Dados do Projeto</h2>

        <div>
          <label style={labelStyle}>Título *</label>
          <input style={inputStyle} value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value, slug: generateSlug(e.target.value) }))} required />
        </div>

        <div>
          <label style={labelStyle}>Slug</label>
          <input style={inputStyle} value={form.slug} onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))} />
        </div>

        <div>
          <label style={labelStyle}>Descrição</label>
          <textarea style={{ ...inputStyle, minHeight: 80, resize: 'vertical' }} value={form.description ?? ''} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} />
        </div>

        {/* Categoria + Temporada lado a lado quando possível */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
          <div>
            <label style={labelStyle}>Categoria</label>
            <select style={inputStyle} value={form.category_id ?? ''} onChange={(e) => setForm((p) => ({ ...p, category_id: e.target.value }))}>
              <option value="">Selecionar...</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label style={labelStyle}>Temporada</label>
            <input style={inputStyle} value={form.temporada ?? ''} onChange={(e) => setForm((p) => ({ ...p, temporada: e.target.value }))} />
          </div>
        </div>

        {/* Cidades + Pessoas Impactadas */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
          <div>
            <label style={labelStyle}>Cidades</label>
            <input
              type="number"
              min="0"
              style={inputStyle}
              value={form.cidades}
              onChange={(e) => setForm((p) => ({ ...p, cidades: e.target.value }))}
              placeholder="ex: 12"
            />
          </div>
          <div>
            <label style={labelStyle}>Pessoas Impactadas</label>
            <input
              type="number"
              min="0"
              style={inputStyle}
              value={form.publico}
              onChange={(e) => setForm((p) => ({ ...p, publico: e.target.value }))}
              placeholder="ex: 4500"
            />
          </div>
        </div>

        {/* Imagem de capa */}
        <div>
          <label style={labelStyle}>Imagem de Capa</label>
          {(imagePreview || form.cover_image) && (
            <div style={{ marginBottom: 10, position: 'relative', display: 'inline-block' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imagePreview ?? form.cover_image}
                alt="Capa"
                style={{ height: 140, maxWidth: '100%', borderRadius: 6, objectFit: 'cover', border: '1px solid #e0e0e0', display: 'block' }}
              />
              {imagePreview && (
                <span style={{ position: 'absolute', top: 6, left: 6, background: '#95c13d', color: 'white', fontSize: 10, fontWeight: 700, padding: '2px 6px', borderRadius: 4 }}>
                  NOVA
                </span>
              )}
            </div>
          )}
          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <label style={{ cursor: 'pointer', padding: '7px 14px', borderRadius: 6, border: '1px solid #ddd', fontSize: 13, background: '#f8f9fa', color: '#444', fontWeight: 500, whiteSpace: 'nowrap' }}>
              {imageFile ? imageFile.name : (form.cover_image ? 'Trocar imagem' : 'Selecionar imagem')}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null
                  setImageFile(file)
                  setImagePreview(file ? URL.createObjectURL(file) : null)
                }}
              />
            </label>
            {imageFile && (
              <button type="button" onClick={() => { setImageFile(null); setImagePreview(null) }} style={{ fontSize: 12, color: '#e53e3e', background: 'none', border: 'none', cursor: 'pointer' }}>
                ✕ Cancelar
              </button>
            )}
          </div>
          <p style={{ fontSize: 11, color: '#aaa', marginTop: 4 }}>JPG, PNG ou WebP · máx 5 MB</p>
        </div>

        {/* Status flags */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <label style={{ ...labelStyle, marginBottom: 0 }}>Disponível</label>
            <button
              type="button"
              onClick={() => setForm((p) => ({ ...p, is_available: !p.is_available }))}
              style={{ padding: '4px 14px', borderRadius: 10, border: 'none', cursor: 'pointer', background: form.is_available ? '#95c13d' : '#e0e0e0', color: form.is_available ? 'white' : '#555', fontWeight: 600, fontSize: 13 }}
            >
              {form.is_available ? 'Sim' : 'Não'}
            </button>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <label style={{ ...labelStyle, marginBottom: 0 }}>Realizado</label>
            <button
              type="button"
              onClick={() => setForm((p) => ({ ...p, is_realized: !p.is_realized }))}
              style={{ padding: '4px 14px', borderRadius: 10, border: 'none', cursor: 'pointer', background: form.is_realized ? '#3b82f6' : '#e0e0e0', color: form.is_realized ? 'white' : '#555', fontWeight: 600, fontSize: 13 }}
            >
              {form.is_realized ? 'Sim' : 'Não'}
            </button>
          </div>
        </div>

        {projectError && <p style={{ color: '#e53e3e', fontSize: 13, margin: 0 }}>{projectError}</p>}
        {projectSuccess && <p style={{ color: '#95c13d', fontSize: 13, margin: 0 }}>{projectSuccess}</p>}

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button
            type="submit"
            disabled={savingProject}
            style={{ padding: '9px 22px', borderRadius: 6, border: 'none', background: savingProject ? '#aaa' : '#95c13d', color: 'white', cursor: savingProject ? 'default' : 'pointer', fontWeight: 600, fontSize: 14 }}
          >
            {savingProject ? 'Salvando...' : 'Salvar Projeto'}
          </button>
        </div>
      </form>

    </div>
  )
}
