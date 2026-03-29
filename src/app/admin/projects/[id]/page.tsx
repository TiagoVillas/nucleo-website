'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'
import { getProjectById, getCategories, updateProject, getInstancesByProject, createInstance, getClients, updateInstance, deleteInstance } from '@/services/admin'
import { uploadImage } from '@/services/upload'
import { generateSlug } from '@/utils/slug'
import type { Project, Category, ProjectInstance, Client } from '@/types'
import type { ProjectFormData, InstanceFormData } from '@/services/admin'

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
  const [instances, setInstances] = useState<ProjectInstance[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [loadingPage, setLoadingPage] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [savingProject, setSavingProject] = useState(false)
  const [savingInstance, setSavingInstance] = useState(false)
  const [projectError, setProjectError] = useState('')
  const [projectSuccess, setProjectSuccess] = useState('')
  const [instanceError, setInstanceError] = useState('')
  const [showInstanceForm, setShowInstanceForm] = useState(false)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)

  const [form, setForm] = useState<Omit<ProjectFormData, 'cover_image'> & { cover_image: string }>({
    title: '', slug: '', description: '', category_id: '', cover_image: '', temporada: '', is_available: true,
  })
  const [instanceForm, setInstanceForm] = useState<Omit<InstanceFormData, 'project_id'>>({
    client_id: '', sponsor_name: '', sponsor_logo: null, start_date: '', end_date: '', status: 'planned',
  })
  const [sponsorLogoFile, setSponsorLogoFile] = useState<File | null>(null)
  const [editingInstanceId, setEditingInstanceId] = useState<string | null>(null)
  const [editInstanceForm, setEditInstanceForm] = useState<Omit<InstanceFormData, 'project_id'>>({
    client_id: '', sponsor_name: '', sponsor_logo: null, start_date: '', end_date: '', status: 'planned',
  })
  const [editSponsorLogoFile, setEditSponsorLogoFile] = useState<File | null>(null)
  const [savingEditInstance, setSavingEditInstance] = useState(false)
  const [editInstanceError, setEditInstanceError] = useState('')
  const [deletingInstanceId, setDeletingInstanceId] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      try {
        const [p, cats, insts, cls] = await Promise.all([
          getProjectById(projectId),
          getCategories(),
          getInstancesByProject(projectId),
          getClients(),
        ])
        if (p) {
          setProject(p)
          setForm({ title: p.title, slug: p.slug, description: p.description ?? '', category_id: p.category_id ?? '', cover_image: p.cover_image ?? '', temporada: p.temporada ?? '', is_available: p.is_available })
        }
        setCategories(cats)
        setInstances(insts)
        setClients(cls)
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
      await updateProject(projectId, { ...form, cover_image: cover_image || null, description: form.description || null, category_id: form.category_id || null, temporada: form.temporada || null })
      setProjectSuccess('Projeto salvo com sucesso!')
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao salvar.'
      setProjectError(msg.includes('23505') ? 'Esse slug já existe.' : msg)
    } finally {
      setSavingProject(false)
    }
  }

  async function handleCreateInstance(e: React.FormEvent) {
    e.preventDefault()
    if (!instanceForm.client_id) { setInstanceError('Selecione um cliente.'); return }
    setSavingInstance(true)
    setInstanceError('')
    try {
      let sponsor_logo = instanceForm.sponsor_logo
      if (sponsorLogoFile) sponsor_logo = await uploadImage(sponsorLogoFile, 'sponsors')
      const inst = await createInstance({ project_id: projectId, ...instanceForm, sponsor_logo, start_date: instanceForm.start_date || null, end_date: instanceForm.end_date || null, sponsor_name: instanceForm.sponsor_name || null })
      setInstances((prev) => [inst, ...prev])
      setShowInstanceForm(false)
      setInstanceForm({ client_id: '', sponsor_name: '', sponsor_logo: null, start_date: '', end_date: '', status: 'planned' })
      setSponsorLogoFile(null)
    } catch (err) {
      setInstanceError(err instanceof Error ? err.message : 'Erro ao criar instância.')
    } finally {
      setSavingInstance(false)
    }
  }

  function handleStartEditInstance(inst: ProjectInstance) {
    setEditingInstanceId(inst.id)
    setEditInstanceForm({
      client_id: inst.client_id,
      sponsor_name: inst.sponsor_name,
      sponsor_logo: inst.sponsor_logo,
      start_date: inst.start_date ?? '',
      end_date: inst.end_date ?? '',
      status: inst.status,
    })
    setEditSponsorLogoFile(null)
    setEditInstanceError('')
  }

  async function handleSaveEditInstance(e: React.FormEvent) {
    e.preventDefault()
    if (!editingInstanceId) return
    if (!editInstanceForm.client_id) { setEditInstanceError('Selecione um cliente.'); return }
    setSavingEditInstance(true)
    setEditInstanceError('')
    try {
      let sponsor_logo = editInstanceForm.sponsor_logo
      if (editSponsorLogoFile) sponsor_logo = await uploadImage(editSponsorLogoFile, 'sponsors')
      const updated = await updateInstance(editingInstanceId, {
        ...editInstanceForm, sponsor_logo,
        start_date: editInstanceForm.start_date || null,
        end_date: editInstanceForm.end_date || null,
        sponsor_name: editInstanceForm.sponsor_name || null,
      })
      setInstances((prev) => prev.map((i) => i.id === editingInstanceId ? updated : i))
      setEditingInstanceId(null)
      setEditSponsorLogoFile(null)
    } catch (err) {
      setEditInstanceError(err instanceof Error ? err.message : 'Erro ao salvar instância.')
    } finally {
      setSavingEditInstance(false)
    }
  }

  async function handleDeleteInstance(id: string) {
    if (!confirm('Excluir esta instância? Apresentações e métricas vinculadas também serão excluídas.')) return
    setDeletingInstanceId(id)
    try {
      await deleteInstance(id)
      setInstances((prev) => prev.filter((i) => i.id !== id))
    } catch (err) {
      setInstanceError(err instanceof Error ? err.message : 'Erro ao excluir instância.')
    } finally {
      setDeletingInstanceId(null)
    }
  }

  if (loadingPage) return <p style={{ color: '#555', padding: 16 }}>Carregando...</p>
  if (loadError) return <p style={{ color: '#e53e3e', padding: 16 }}>{loadError}</p>
  if (!project) return <p style={{ color: '#e53e3e', padding: 16 }}>Projeto não encontrado.</p>

  return (
    <div style={{ maxWidth: 760, width: '100%' }}>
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

        {/* Imagem de capa */}
        <div>
          <label style={labelStyle}>Imagem de Capa</label>
          {(imagePreview || form.cover_image) && (
            <div style={{ marginBottom: 10, position: 'relative', display: 'inline-block' }}>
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

        {/* Disponível */}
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

      {/* Instâncias */}
      <div style={{ background: 'white', borderRadius: 8, border: '1px solid #e0e0e0', padding: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, gap: 12 }}>
          <h2 style={{ fontSize: 15, fontWeight: 700, color: '#1a1a1a', margin: 0 }}>Instâncias</h2>
          <button
            onClick={() => setShowInstanceForm((v) => !v)}
            style={{ padding: '6px 14px', borderRadius: 6, border: 'none', background: '#1a1a1a', color: 'white', cursor: 'pointer', fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap' }}
          >
            {showInstanceForm ? '✕ Cancelar' : '+ Nova Instância'}
          </button>
        </div>

        {/* Formulário nova instância */}
        {showInstanceForm && (
          <form onSubmit={handleCreateInstance} style={{ background: '#f8f9fa', borderRadius: 6, padding: 16, marginBottom: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <InstanceFields
              values={instanceForm}
              clients={clients}
              onChangeForm={(v) => setInstanceForm(v)}
              onChangeFile={(f) => setSponsorLogoFile(f)}
            />
            {instanceError && <p style={{ color: '#e53e3e', fontSize: 13, margin: 0 }}>{instanceError}</p>}
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="submit" disabled={savingInstance} style={{ padding: '8px 20px', borderRadius: 6, border: 'none', background: savingInstance ? '#aaa' : '#95c13d', color: 'white', cursor: savingInstance ? 'default' : 'pointer', fontWeight: 600, fontSize: 14 }}>
                {savingInstance ? 'Criando...' : 'Criar Instância'}
              </button>
            </div>
          </form>
        )}

        {/* Lista de instâncias */}
        {instances.length === 0 ? (
          <p style={{ color: '#888', fontSize: 14 }}>Nenhuma instância criada.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {instances.map((inst) => (
              <div key={inst.id}>
                {editingInstanceId === inst.id ? (
                  <form
                    onSubmit={handleSaveEditInstance}
                    style={{ background: '#f0f4e8', borderRadius: 6, padding: 16, display: 'flex', flexDirection: 'column', gap: 12, border: '1px solid #c5d89a' }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 600, fontSize: 14, color: '#1a1a1a' }}>Editando instância</span>
                      <button type="button" onClick={() => setEditingInstanceId(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#888', fontSize: 13 }}>
                        ✕ Cancelar
                      </button>
                    </div>
                    <InstanceFields
                      values={editInstanceForm}
                      clients={clients}
                      onChangeForm={(v) => setEditInstanceForm(v)}
                      onChangeFile={(f) => setEditSponsorLogoFile(f)}
                    />
                    {editInstanceError && <p style={{ color: '#e53e3e', fontSize: 13, margin: 0 }}>{editInstanceError}</p>}
                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <button type="submit" disabled={savingEditInstance} style={{ padding: '8px 20px', borderRadius: 6, border: 'none', background: savingEditInstance ? '#aaa' : '#95c13d', color: 'white', cursor: savingEditInstance ? 'default' : 'pointer', fontWeight: 600, fontSize: 14 }}>
                        {savingEditInstance ? 'Salvando...' : 'Salvar'}
                      </button>
                    </div>
                  </form>
                ) : (
                  <div style={{ background: '#f8f9fa', borderRadius: 6, padding: '12px 14px', border: '1px solid #efefef' }}>
                    {/* Info */}
                    <div style={{ marginBottom: 8 }}>
                      <div style={{ fontWeight: 600, fontSize: 14, color: '#1a1a1a' }}>
                        {inst.client?.name ?? '—'}
                        {inst.sponsor_name && <span style={{ fontWeight: 400, color: '#888', fontSize: 13 }}> · {inst.sponsor_name}</span>}
                      </div>
                      <div style={{ color: '#888', fontSize: 12, marginTop: 2 }}>
                        {STATUS_LABELS[inst.status]} · {inst.start_date ?? '?'} → {inst.end_date ?? '?'}
                      </div>
                    </div>
                    {/* Ações */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                      <button
                        onClick={() => handleStartEditInstance(inst)}
                        style={{ padding: '4px 12px', borderRadius: 5, border: '1px solid #ddd', background: 'white', cursor: 'pointer', fontSize: 13, color: '#555', fontWeight: 500 }}
                        title="Editar instância"
                      >
                        Editar
                      </button>
                      <button
                        onClick={() => handleDeleteInstance(inst.id)}
                        disabled={deletingInstanceId === inst.id}
                        style={{ padding: '4px 8px', borderRadius: 5, border: '1px solid #fde', background: 'white', cursor: deletingInstanceId === inst.id ? 'default' : 'pointer', opacity: deletingInstanceId === inst.id ? 0.4 : 1, display: 'flex', alignItems: 'center' }}
                        title="Excluir instância"
                      >
                        <TrashIcon />
                      </button>
                      <Link
                        href={`/admin/projects/${projectId}/presentations?instance=${inst.id}`}
                        style={{ padding: '4px 12px', borderRadius: 5, border: '1px solid #c5d89a', background: '#f0f4e8', color: '#7aa832', fontWeight: 600, fontSize: 13, textDecoration: 'none' }}
                      >
                        Ver apresentações →
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// Campos reutilizáveis do formulário de instância
function InstanceFields({
  values,
  clients,
  onChangeForm,
  onChangeFile,
}: {
  values: Omit<InstanceFormData, 'project_id'>
  clients: Client[]
  onChangeForm: (v: Omit<InstanceFormData, 'project_id'>) => void
  onChangeFile: (f: File | null) => void
}) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
      <div>
        <label style={labelStyle}>Cliente *</label>
        <select style={inputStyle} value={values.client_id} onChange={(e) => onChangeForm({ ...values, client_id: e.target.value })} required>
          <option value="">Selecionar...</option>
          {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <div>
        <label style={labelStyle}>Status</label>
        <select style={inputStyle} value={values.status} onChange={(e) => onChangeForm({ ...values, status: e.target.value as InstanceFormData['status'] })}>
          <option value="planned">Planejada</option>
          <option value="running">Em execução</option>
          <option value="completed">Concluída</option>
        </select>
      </div>
      <div>
        <label style={labelStyle}>Patrocinador</label>
        <input style={inputStyle} value={values.sponsor_name ?? ''} onChange={(e) => onChangeForm({ ...values, sponsor_name: e.target.value })} />
      </div>
      <div>
        <label style={labelStyle}>Logo do Patrocinador</label>
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => onChangeFile(e.target.files?.[0] ?? null)} style={{ fontSize: 13, width: '100%' }} />
      </div>
      <div>
        <label style={labelStyle}>Data Início</label>
        <input type="date" style={inputStyle} value={values.start_date ?? ''} onChange={(e) => onChangeForm({ ...values, start_date: e.target.value })} />
      </div>
      <div>
        <label style={labelStyle}>Data Fim</label>
        <input type="date" style={inputStyle} value={values.end_date ?? ''} onChange={(e) => onChangeForm({ ...values, end_date: e.target.value })} />
      </div>
    </div>
  )
}
