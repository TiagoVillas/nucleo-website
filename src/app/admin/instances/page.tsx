'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  getAllInstancesWithDetails,
  getProjects,
  getClients,
  createInstance,
  updateInstance,
  deleteInstance,
} from '@/services/admin'
import { uploadImage } from '@/services/upload'
import type { ProjectInstance, Client } from '@/types'
import type { InstanceFormData } from '@/services/admin'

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

const STATUS_LABEL: Record<string, string> = {
  running: 'Em andamento', completed: 'Concluído', planned: 'Planejado',
}
const STATUS_COLOR: Record<string, { bg: string; color: string }> = {
  running:   { bg: '#dbeafe', color: '#1e40af' },
  completed: { bg: '#dcfce7', color: '#166534' },
  planned:   { bg: '#f3f4f6', color: '#6b7280' },
}

const emptyForm = (): InstanceFormData => ({
  project_id: '', client_id: '', sponsor_name: null, sponsor_logo: null,
  start_date: null, end_date: null, status: 'planned',
})

// Campos do formulário de instância
function InstanceFormFields({
  values,
  projects,
  clients,
  onChange,
  onLogoFileChange,
  showProjectField = true,
}: {
  values: InstanceFormData
  projects: { id: string; title: string }[]
  clients: Client[]
  onChange: (v: InstanceFormData) => void
  onLogoFileChange: (f: File | null) => void
  showProjectField?: boolean
}) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
      {showProjectField && (
        <div>
          <label style={labelStyle}>Projeto *</label>
          <select style={inputStyle} value={values.project_id} onChange={(e) => onChange({ ...values, project_id: e.target.value })} required>
            <option value="">Selecionar...</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
        </div>
      )}
      <div>
        <label style={labelStyle}>Cliente *</label>
        <select style={inputStyle} value={values.client_id} onChange={(e) => onChange({ ...values, client_id: e.target.value })} required>
          <option value="">Selecionar...</option>
          {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <div>
        <label style={labelStyle}>Status</label>
        <select style={inputStyle} value={values.status} onChange={(e) => onChange({ ...values, status: e.target.value as InstanceFormData['status'] })}>
          <option value="planned">Planejado</option>
          <option value="running">Em andamento</option>
          <option value="completed">Concluído</option>
        </select>
      </div>
      <div>
        <label style={labelStyle}>Patrocinador</label>
        <input style={inputStyle} value={values.sponsor_name ?? ''} onChange={(e) => onChange({ ...values, sponsor_name: e.target.value || null })} />
      </div>
      <div>
        <label style={labelStyle}>Logo do patrocinador</label>
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => onLogoFileChange(e.target.files?.[0] ?? null)} style={{ fontSize: 13, width: '100%' }} />
      </div>
      <div>
        <label style={labelStyle}>Data início</label>
        <input type="date" style={inputStyle} value={values.start_date ?? ''} onChange={(e) => onChange({ ...values, start_date: e.target.value || null })} />
      </div>
      <div>
        <label style={labelStyle}>Data fim</label>
        <input type="date" style={inputStyle} value={values.end_date ?? ''} onChange={(e) => onChange({ ...values, end_date: e.target.value || null })} />
      </div>
    </div>
  )
}

export default function AdminInstancesPage() {
  const router = useRouter()
  const [instances, setInstances] = useState<ProjectInstance[]>([])
  const [projects, setProjects] = useState<{ id: string; title: string }[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Nova instância
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState<InstanceFormData>(emptyForm())
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  // Edição inline
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editForm, setEditForm] = useState<InstanceFormData>(emptyForm())
  const [editLogoFile, setEditLogoFile] = useState<File | null>(null)
  const [savingEdit, setSavingEdit] = useState(false)
  const [editError, setEditError] = useState('')

  const [deletingId, setDeletingId] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([getAllInstancesWithDetails(), getProjects(), getClients()])
      .then(([inst, proj, cli]) => { setInstances(inst); setProjects(proj); setClients(cli) })
      .catch((err) => setError(err instanceof Error ? err.message : 'Erro ao carregar.'))
      .finally(() => setLoading(false))
  }, [])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!form.project_id || !form.client_id) { setFormError('Projeto e cliente são obrigatórios.'); return }
    setSaving(true); setFormError('')
    try {
      let sponsor_logo = form.sponsor_logo
      if (logoFile) sponsor_logo = await uploadImage(logoFile, 'sponsors')
      await createInstance({ ...form, sponsor_logo })
      const updated = await getAllInstancesWithDetails()
      setInstances(updated)
      setForm(emptyForm())
      setLogoFile(null)
      setShowForm(false)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Erro ao criar instância.')
    } finally {
      setSaving(false)
    }
  }

  function startEdit(inst: ProjectInstance) {
    setEditingId(inst.id)
    setEditForm({
      project_id: inst.project_id,
      client_id: inst.client_id,
      sponsor_name: inst.sponsor_name,
      sponsor_logo: inst.sponsor_logo,
      start_date: inst.start_date,
      end_date: inst.end_date,
      status: inst.status,
    })
    setEditLogoFile(null)
    setEditError('')
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault()
    if (!editingId) return
    setSavingEdit(true); setEditError('')
    try {
      let sponsor_logo = editForm.sponsor_logo
      if (editLogoFile) sponsor_logo = await uploadImage(editLogoFile, 'sponsors')
      await updateInstance(editingId, { ...editForm, sponsor_logo })
      const updated = await getAllInstancesWithDetails()
      setInstances(updated)
      setEditingId(null)
    } catch (err) {
      setEditError(err instanceof Error ? err.message : 'Erro ao salvar.')
    } finally {
      setSavingEdit(false)
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Excluir esta instância? Apresentações e métricas associadas também serão removidas.')) return
    setDeletingId(id)
    try {
      await deleteInstance(id)
      setInstances((prev) => prev.filter((i) => i.id !== id))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir.')
    } finally {
      setDeletingId(null)
    }
  }

  if (loading) return <p style={{ color: '#555' }}>Carregando...</p>

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, color: '#1a1a1a', margin: 0 }}>Instâncias</h1>
        <button
          onClick={() => { setShowForm((v) => !v); setFormError('') }}
          style={{ background: '#95c13d', color: 'white', padding: '8px 16px', borderRadius: 6, border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: 14 }}
        >
          {showForm ? '✕ Cancelar' : '+ Nova Instância'}
        </button>
      </div>

      {error && <p style={{ color: '#e53e3e', marginBottom: 16, fontSize: 14 }}>{error}</p>}

      {/* Formulário nova instância */}
      {showForm && (
        <form onSubmit={handleCreate} style={{ background: 'white', borderRadius: 8, border: '1px solid #e0e0e0', padding: 20, marginBottom: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h2 style={{ fontSize: 15, fontWeight: 700, color: '#1a1a1a', margin: 0 }}>Nova Instância</h2>
          <InstanceFormFields
            values={form}
            projects={projects}
            clients={clients}
            onChange={setForm}
            onLogoFileChange={setLogoFile}
          />
          {formError && <p style={{ color: '#e53e3e', fontSize: 13, margin: 0 }}>{formError}</p>}
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" disabled={saving} style={{ padding: '8px 20px', borderRadius: 6, border: 'none', background: saving ? '#aaa' : '#95c13d', color: 'white', cursor: saving ? 'default' : 'pointer', fontWeight: 600, fontSize: 14 }}>
              {saving ? 'Criando...' : 'Criar Instância'}
            </button>
          </div>
        </form>
      )}

      {/* Lista */}
      {instances.length === 0 ? (
        <p style={{ color: '#888', fontSize: 14 }}>Nenhuma instância cadastrada.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {instances.map((inst) => {
            const st = STATUS_COLOR[inst.status] ?? STATUS_COLOR.planned

            if (editingId === inst.id) {
              return (
                <form
                  key={inst.id}
                  onSubmit={handleSaveEdit}
                  style={{ background: '#f0f4e8', borderRadius: 8, border: '1px solid #c5d89a', padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 15, color: '#1a1a1a' }}>{inst.project?.title ?? '—'}</div>
                      <div style={{ fontSize: 12, color: '#888', marginTop: 2 }}>Editando instância</div>
                    </div>
                    <button type="button" onClick={() => setEditingId(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#888', fontSize: 13 }}>
                      ✕ Cancelar
                    </button>
                  </div>
                  <InstanceFormFields
                    values={editForm}
                    projects={projects}
                    clients={clients}
                    onChange={setEditForm}
                    onLogoFileChange={setEditLogoFile}
                    showProjectField={false}
                  />
                  {editError && <p style={{ color: '#e53e3e', fontSize: 13, margin: 0 }}>{editError}</p>}
                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <button type="submit" disabled={savingEdit} style={{ padding: '8px 20px', borderRadius: 6, border: 'none', background: savingEdit ? '#aaa' : '#95c13d', color: 'white', cursor: savingEdit ? 'default' : 'pointer', fontWeight: 600, fontSize: 14 }}>
                      {savingEdit ? 'Salvando...' : 'Salvar'}
                    </button>
                  </div>
                </form>
              )
            }

            return (
              <div
                key={inst.id}
                style={{ background: 'white', borderRadius: 8, border: '1px solid #e0e0e0', padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}
              >
                {/* Info */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <span style={{ fontWeight: 600, fontSize: 15, color: '#1a1a1a' }}>{inst.project?.title ?? '—'}</span>
                    <span style={{ fontSize: 12, color: '#888' }}>·</span>
                    <span style={{ fontSize: 13, color: '#555' }}>{inst.client?.name ?? '—'}</span>
                    {inst.sponsor_name && (
                      <>
                        <span style={{ fontSize: 12, color: '#888' }}>·</span>
                        <span style={{ fontSize: 13, color: '#888' }}>{inst.sponsor_name}</span>
                      </>
                    )}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                    <span style={{ fontSize: 12, fontWeight: 600, padding: '2px 8px', borderRadius: 99, backgroundColor: st.bg, color: st.color }}>
                      {STATUS_LABEL[inst.status]}
                    </span>
                    {(inst.start_date || inst.end_date) && (
                      <span style={{ fontSize: 12, color: '#aaa' }}>
                        {inst.start_date ? new Date(inst.start_date).toLocaleDateString('pt-BR') : '?'}
                        {' → '}
                        {inst.end_date ? new Date(inst.end_date).toLocaleDateString('pt-BR') : '?'}
                      </span>
                    )}
                  </div>
                </div>

                {/* Ações */}
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexShrink: 0 }}>
                  <button
                    onClick={() => startEdit(inst)}
                    style={{ padding: '5px 12px', borderRadius: 5, border: '1px solid #ddd', background: 'white', cursor: 'pointer', fontSize: 13, color: '#555', fontWeight: 500 }}
                  >
                    Editar
                  </button>
                  <button
                    onClick={() => router.push(`/admin/projects/${inst.project_id}/presentations?instance=${inst.id}`)}
                    style={{ padding: '5px 12px', borderRadius: 5, border: '1px solid #c5d89a', background: '#f0f4e8', cursor: 'pointer', fontSize: 13, color: '#7aa832', fontWeight: 600, whiteSpace: 'nowrap' }}
                  >
                    Apresentações →
                  </button>
                  <button
                    onClick={() => handleDelete(inst.id)}
                    disabled={deletingId === inst.id}
                    style={{ background: 'none', border: 'none', cursor: deletingId === inst.id ? 'default' : 'pointer', opacity: deletingId === inst.id ? 0.4 : 1, padding: 4, display: 'flex', alignItems: 'center' }}
                  >
                    <TrashIcon />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
