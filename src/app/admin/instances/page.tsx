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

// ─── Upload de logo igual ao da capa do projeto ───────────────────────────────
function LogoUploadField({
  currentUrl,
  file,
  onFileChange,
}: {
  currentUrl: string | null
  file: File | null
  onFileChange: (f: File | null) => void
}) {
  const preview = file ? URL.createObjectURL(file) : null
  const displayed = preview ?? currentUrl

  return (
    <div>
      <label style={labelStyle}>Logo do patrocinador</label>
      {displayed && (
        <div style={{ marginBottom: 10, position: 'relative', display: 'inline-block' }}>
          <img
            src={displayed}
            alt="Logo"
            style={{ height: 80, maxWidth: '100%', borderRadius: 6, objectFit: 'contain', border: '1px solid #e0e0e0', display: 'block', background: '#f8f9fa' }}
          />
          {preview && (
            <span style={{ position: 'absolute', top: 4, left: 4, background: '#95c13d', color: 'white', fontSize: 10, fontWeight: 700, padding: '2px 6px', borderRadius: 4 }}>
              NOVA
            </span>
          )}
        </div>
      )}
      <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <label style={{ cursor: 'pointer', padding: '7px 14px', borderRadius: 6, border: '1px solid #ddd', fontSize: 13, background: '#f8f9fa', color: '#444', fontWeight: 500, whiteSpace: 'nowrap' }}>
          {file ? file.name : (currentUrl ? 'Trocar logo' : 'Selecionar logo')}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            style={{ display: 'none' }}
            onChange={(e) => onFileChange(e.target.files?.[0] ?? null)}
          />
        </label>
        {file && (
          <button type="button" onClick={() => onFileChange(null)} style={{ fontSize: 12, color: '#e53e3e', background: 'none', border: 'none', cursor: 'pointer' }}>
            ✕ Cancelar
          </button>
        )}
      </div>
      <p style={{ fontSize: 11, color: '#aaa', marginTop: 4 }}>JPG, PNG ou WebP · máx 5 MB</p>
    </div>
  )
}

// ─── Campos comuns do formulário ──────────────────────────────────────────────
function InstanceFormFields({
  values,
  projects,
  clients,
  logoFile,
  onChange,
  onLogoFileChange,
  showProjectField = true,
}: {
  values: InstanceFormData
  projects: { id: string; title: string }[]
  clients: Client[]
  logoFile: File | null
  onChange: (v: InstanceFormData) => void
  onLogoFileChange: (f: File | null) => void
  showProjectField?: boolean
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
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
          <label style={labelStyle}>Data início</label>
          <input type="date" style={inputStyle} value={values.start_date ?? ''} onChange={(e) => onChange({ ...values, start_date: e.target.value || null })} />
        </div>
        <div>
          <label style={labelStyle}>Data fim</label>
          <input type="date" style={inputStyle} value={values.end_date ?? ''} onChange={(e) => onChange({ ...values, end_date: e.target.value || null })} />
        </div>
      </div>
      <LogoUploadField
        currentUrl={values.sponsor_logo}
        file={logoFile}
        onFileChange={onLogoFileChange}
      />
    </div>
  )
}

// ─── Modal de edição de instância ─────────────────────────────────────────────
function InstanceEditModal({
  instance,
  projects,
  clients,
  onClose,
  onSaved,
  onDeleted,
}: {
  instance: ProjectInstance
  projects: { id: string; title: string }[]
  clients: Client[]
  onClose: () => void
  onSaved: (updated: ProjectInstance) => void
  onDeleted: (id: string) => void
}) {
  const router = useRouter()
  const [form, setForm] = useState<InstanceFormData>({
    project_id: instance.project_id,
    client_id: instance.client_id,
    sponsor_name: instance.sponsor_name,
    sponsor_logo: instance.sponsor_logo,
    start_date: instance.start_date,
    end_date: instance.end_date,
    status: instance.status,
  })
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = '' }
  }, [onClose])

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true); setError('')
    try {
      let sponsor_logo = form.sponsor_logo
      if (logoFile) sponsor_logo = await uploadImage(logoFile, 'sponsors')
      const updated = await updateInstance(instance.id, { ...form, sponsor_logo })
      onSaved({ ...instance, ...updated, sponsor_logo })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!confirm('Excluir esta instância? Apresentações e métricas associadas também serão removidas.')) return
    try {
      await deleteInstance(instance.id)
      onDeleted(instance.id)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir.')
    }
  }

  return (
    <div
      style={{ position: 'fixed', inset: 0, zIndex: 50, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
      onClick={onClose}
    >
      <div
        style={{ background: 'white', borderRadius: 10, width: '100%', maxWidth: 600, maxHeight: '90vh', overflowY: 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ padding: '18px 24px 14px', borderBottom: '1px solid #f0f0f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, background: 'white', zIndex: 1 }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: 16, color: '#1a1a1a' }}>{instance.project?.title ?? 'Instância'}</div>
            <div style={{ fontSize: 12, color: '#888', marginTop: 2 }}>{instance.client?.name ?? ''}</div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20, color: '#888', padding: '0 4px' }}>✕</button>
        </div>

        <form onSubmit={handleSave} style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 20 }}>
          <InstanceFormFields
            values={form}
            projects={projects}
            clients={clients}
            logoFile={logoFile}
            onChange={setForm}
            onLogoFileChange={setLogoFile}
            showProjectField={false}
          />

          {error && <p style={{ color: '#e53e3e', fontSize: 13, margin: 0 }}>{error}</p>}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <button
              type="button"
              onClick={() => { onClose(); router.push(`/admin/projects/${instance.project_id}/presentations?instance=${instance.id}`) }}
              style={{ padding: '8px 16px', borderRadius: 6, border: '1px solid #c5d89a', background: '#f0f4e8', cursor: 'pointer', fontSize: 13, color: '#7aa832', fontWeight: 600 }}
            >
              Apresentações →
            </button>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                onClick={handleDelete}
                style={{ padding: '8px 16px', borderRadius: 6, border: 'none', background: '#fee2e2', color: '#e53e3e', cursor: 'pointer', fontWeight: 600, fontSize: 13 }}
              >
                Excluir
              </button>
              <button
                type="submit"
                disabled={saving}
                style={{ padding: '8px 20px', borderRadius: 6, border: 'none', background: saving ? '#aaa' : '#95c13d', color: 'white', cursor: saving ? 'default' : 'pointer', fontWeight: 600, fontSize: 14 }}
              >
                {saving ? 'Salvando...' : 'Salvar'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}

// ─── Página principal ─────────────────────────────────────────────────────────
export default function AdminInstancesPage() {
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

  // Modal de edição
  const [editingInstance, setEditingInstance] = useState<ProjectInstance | null>(null)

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
            logoFile={logoFile}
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
            return (
              <div
                key={inst.id}
                onClick={() => setEditingInstance(inst)}
                style={{ background: 'white', borderRadius: 8, border: '1px solid #e0e0e0', padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', cursor: 'pointer', transition: 'box-shadow 0.15s' }}
                onMouseEnter={(e) => (e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.08)')}
                onMouseLeave={(e) => (e.currentTarget.style.boxShadow = 'none')}
              >
                {/* Logo do patrocinador */}
                {inst.sponsor_logo && (
                  <img
                    src={inst.sponsor_logo}
                    alt={inst.sponsor_name ?? ''}
                    style={{ height: 36, width: 60, objectFit: 'contain', borderRadius: 4, background: '#f8f9fa', border: '1px solid #eee', flexShrink: 0 }}
                    onClick={(e) => e.stopPropagation()}
                  />
                )}

                {/* Info */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <span style={{ fontWeight: 600, fontSize: 15, color: '#1a1a1a' }}>{inst.project?.title ?? '—'}</span>
                    <span style={{ fontSize: 12, color: '#ccc' }}>·</span>
                    <span style={{ fontSize: 13, color: '#555' }}>{inst.client?.name ?? '—'}</span>
                    {inst.sponsor_name && (
                      <>
                        <span style={{ fontSize: 12, color: '#ccc' }}>·</span>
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

                {/* Chevron */}
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ccc" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </div>
            )
          })}
        </div>
      )}

      {/* Modal */}
      {editingInstance && (
        <InstanceEditModal
          instance={editingInstance}
          projects={projects}
          clients={clients}
          onClose={() => setEditingInstance(null)}
          onSaved={(updated) => {
            setInstances((prev) => prev.map((i) => i.id === updated.id ? updated : i))
            setEditingInstance(null)
          }}
          onDeleted={(id) => {
            setInstances((prev) => prev.filter((i) => i.id !== id))
            setEditingInstance(null)
          }}
        />
      )}
    </div>
  )
}
