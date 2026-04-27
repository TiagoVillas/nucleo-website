'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createProject, getCategories } from '@/services/admin'
import { uploadImage } from '@/services/upload'
import { generateSlug } from '@/utils/slug'
import type { Category } from '@/types'

export default function NewProjectPage() {
  const router = useRouter()
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    title: '',
    slug: '',
    description: '',
    category_id: '',
    cover_image: '',
    temporada: '',
    is_available: true,
    is_realized: false,
    cidades: '',
    publico: '',
  })
  const [imageFile, setImageFile] = useState<File | null>(null)

  useEffect(() => {
    getCategories()
      .then(setCategories)
      .catch((err) => setError(err instanceof Error ? err.message : 'Erro ao carregar categorias.'))
  }, [])

  function handleTitleChange(title: string) {
    setForm((prev) => ({ ...prev, title, slug: generateSlug(title) }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.title.trim()) { setError('Título é obrigatório.'); return }
    setLoading(true)
    setError('')
    try {
      let cover_image = form.cover_image
      if (imageFile) {
        cover_image = await uploadImage(imageFile, 'projects')
      }
      await createProject({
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
      router.push('/admin/projects')
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao criar projeto.'
      if (msg.includes('23505')) {
        setError('Esse slug já existe. Escolha outro título ou edite o slug manualmente.')
      } else {
        setError(msg)
      }
    } finally {
      setLoading(false)
    }
  }

  const inputStyle: React.CSSProperties = { width: '100%', padding: '8px 12px', border: '1px solid #ddd', borderRadius: 6, fontSize: 14, boxSizing: 'border-box' }
  const labelStyle: React.CSSProperties = { display: 'block', fontSize: 13, color: '#555', marginBottom: 4, fontWeight: 500 }

  return (
    <div style={{ maxWidth: 640 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <button onClick={() => router.push('/admin/projects')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#555', fontSize: 20 }}>←</button>
        <h1 style={{ fontSize: 24, fontWeight: 700, color: '#1a1a1a' }}>Novo Projeto</h1>
      </div>

      <form onSubmit={handleSubmit} style={{ background: 'white', borderRadius: 8, border: '1px solid #e0e0e0', padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <label style={labelStyle}>Título *</label>
          <input style={inputStyle} value={form.title} onChange={(e) => handleTitleChange(e.target.value)} required />
        </div>

        <div>
          <label style={labelStyle}>Slug</label>
          <input style={inputStyle} value={form.slug} onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))} />
        </div>

        <div>
          <label style={labelStyle}>Descrição</label>
          <textarea style={{ ...inputStyle, minHeight: 80, resize: 'vertical' }} value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div>
            <label style={labelStyle}>Categoria</label>
            <select style={inputStyle} value={form.category_id} onChange={(e) => setForm((p) => ({ ...p, category_id: e.target.value }))}>
              <option value="">Selecionar...</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label style={labelStyle}>Temporada</label>
            <input style={inputStyle} placeholder="ex: 2024" value={form.temporada} onChange={(e) => setForm((p) => ({ ...p, temporada: e.target.value }))} />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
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

        <div>
          <label style={labelStyle}>Imagem de Capa</label>
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setImageFile(e.target.files?.[0] ?? null)} style={{ fontSize: 14 }} />
        </div>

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

        {error && <p style={{ color: '#e53e3e', fontSize: 13 }}>{error}</p>}

        <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
          <button type="button" onClick={() => router.push('/admin/projects')} style={{ padding: '8px 20px', borderRadius: 6, border: '1px solid #ddd', background: 'white', cursor: 'pointer', fontSize: 14 }}>Cancelar</button>
          <button type="submit" disabled={loading} style={{ padding: '8px 20px', borderRadius: 6, border: 'none', background: loading ? '#aaa' : '#95c13d', color: 'white', cursor: loading ? 'default' : 'pointer', fontWeight: 600, fontSize: 14 }}>
            {loading ? 'Salvando...' : 'Criar Projeto'}
          </button>
        </div>
      </form>
    </div>
  )
}
