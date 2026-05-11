'use client'

import { useEffect, useState, useMemo } from 'react'
import Image from 'next/image'
import {
  getAllInstancesWithDetails,
  getProjects,
  getClients,
  createInstance,
  updateInstance,
  deleteInstance,
} from '@/services/admin'
import {
  getAllPresentationsWithDetails,
  getPresentationsByInstance,
  getMetricsSummaryForInstances,
  createPresentation,
  updatePresentation,
  upsertMetrics,
} from '@/services/presentations'
import { uploadImage } from '@/services/upload'
import type { ProjectInstance, Client, Presentation } from '@/types'
import type { InstanceFormData } from '@/services/admin'
import type { PresentationFormData, PresentationWithDetails, InstanceMetricsSummary } from '@/services/presentations'

// ─── Constantes ───────────────────────────────────────────────────────────────
const inputStyle: React.CSSProperties = {
  width: '100%', padding: '8px 12px', border: '1px solid #ddd',
  borderRadius: 6, fontSize: 14, boxSizing: 'border-box',
}
const labelStyle: React.CSSProperties = {
  display: 'block', fontSize: 13, color: '#555', marginBottom: 4, fontWeight: 500,
}

const INST_STATUS_LABEL: Record<string, string> = {
  running: 'Em andamento', completed: 'Concluído', planned: 'Planejado',
}
const INST_STATUS_COLOR: Record<string, { bg: string; color: string }> = {
  running:   { bg: '#dbeafe', color: '#1e40af' },
  completed: { bg: '#dcfce7', color: '#166534' },
  planned:   { bg: '#f3f4f6', color: '#6b7280' },
}

const PRES_STATUS_LABEL: Record<string, string> = {
  scheduled: 'Agendada', completed: 'Realizada', rescheduled: 'Remarcada', cancelled: 'Cancelada',
}
const PRES_STATUS_COLOR: Record<string, { bg: string; color: string }> = {
  completed:   { bg: '#dcfce7', color: '#166534' },
  scheduled:   { bg: '#dbeafe', color: '#1e40af' },
  rescheduled: { bg: '#fef9c3', color: '#854d0e' },
  cancelled:   { bg: '#fee2e2', color: '#991b1b' },
}

const emptyInstanceForm = (): InstanceFormData => ({
  project_id: '', client_id: '', sponsor_name: null, sponsor_logo: null,
  start_date: null, end_date: null, status: 'planned',
})

const emptyPresentationForm = (instanceId = ''): PresentationFormData => ({
  project_instance_id: instanceId,
  title: null, location_name: null, address: null, city: null,
  presentation_date: null, audience: null, status: 'scheduled', image: null,
})

// ─── Upload de imagem ─────────────────────────────────────────────────────────
function ImageUploadField({
  label,
  currentUrl,
  file,
  onFileChange,
}: {
  label: string
  currentUrl: string | null
  file: File | null
  onFileChange: (f: File | null) => void
}) {
  const preview = file ? URL.createObjectURL(file) : null
  const displayed = preview ?? currentUrl
  return (
    <div>
      <label style={labelStyle}>{label}</label>
      {displayed && (
        <div style={{ marginBottom: 10, position: 'relative', display: 'inline-block' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={displayed} alt="" style={{ height: 80, maxWidth: '100%', borderRadius: 6, objectFit: 'contain', border: '1px solid #e0e0e0', display: 'block', background: '#f8f9fa' }} />
          {preview && (
            <span style={{ position: 'absolute', top: 4, left: 4, background: '#95c13d', color: 'white', fontSize: 10, fontWeight: 700, padding: '2px 6px', borderRadius: 4 }}>NOVA</span>
          )}
        </div>
      )}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <label style={{ cursor: 'pointer', padding: '7px 14px', borderRadius: 6, border: '1px solid #ddd', fontSize: 13, background: '#f8f9fa', color: '#444', fontWeight: 500, whiteSpace: 'nowrap' }}>
          {file ? file.name : (currentUrl ? 'Trocar imagem' : 'Selecionar imagem')}
          <input type="file" accept="image/jpeg,image/png,image/webp" style={{ display: 'none' }} onChange={(e) => onFileChange(e.target.files?.[0] ?? null)} />
        </label>
        {file && (
          <button type="button" onClick={() => onFileChange(null)} style={{ fontSize: 12, color: '#e53e3e', background: 'none', border: 'none', cursor: 'pointer' }}>✕ Cancelar</button>
        )}
      </div>
      <p style={{ fontSize: 11, color: '#aaa', marginTop: 4 }}>JPG, PNG ou WebP · máx 5 MB</p>
    </div>
  )
}

// ─── Campos do formulário de instância ───────────────────────────────────────
function InstanceFormFields({
  values, projects, clients, logoFile, onChange, onLogoFileChange, showProjectField = true,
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
      </div>
      <ImageUploadField label="Logo do patrocinador" currentUrl={values.sponsor_logo} file={logoFile} onFileChange={onLogoFileChange} />
    </div>
  )
}

// ─── Modal de edição de instância (com métricas automáticas) ─────────────────
function InstanceEditModal({
  instance, projects, clients, onClose, onSaved, onDeleted,
}: {
  instance: ProjectInstance
  projects: { id: string; title: string }[]
  clients: Client[]
  onClose: () => void
  onSaved: (updated: ProjectInstance) => void
  onDeleted: (id: string) => void
}) {
  const [form, setForm] = useState<InstanceFormData>({
    project_id: instance.project_id, client_id: instance.client_id,
    sponsor_name: instance.sponsor_name, sponsor_logo: instance.sponsor_logo,
    start_date: instance.start_date, end_date: instance.end_date, status: instance.status,
  })
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [presentations, setPresentations] = useState<Presentation[]>([])
  const [loadingMetrics, setLoadingMetrics] = useState(true)

  const totalPeople = presentations.reduce((sum, p) => sum + (p.audience ?? 0), 0)
  const totalCities = new Set(presentations.map(p => p.city).filter(Boolean)).size
  const totalPresentations = presentations.length

  useEffect(() => {
    getPresentationsByInstance(instance.id)
      .then((pres) => {
        setPresentations(pres)
        const people = pres.reduce((sum, p) => sum + (p.audience ?? 0), 0)
        const cities = new Set(pres.map(p => p.city).filter(Boolean)).size
        upsertMetrics(instance.id, { people_impacted: people, cities_count: cities, presentations_count: pres.length }).catch(() => {})
      })
      .catch(() => {})
      .finally(() => setLoadingMetrics(false))
  }, [instance.id])

  useEffect(() => {
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = '' }
  }, [onClose])

  async function handleSave(e: React.FormEvent) {
    e.preventDefault(); setSaving(true); setError('')
    try {
      let sponsor_logo = form.sponsor_logo
      if (logoFile) sponsor_logo = await uploadImage(logoFile, 'sponsors')
      const updated = await updateInstance(instance.id, { ...form, sponsor_logo })
      onSaved({ ...instance, ...updated, sponsor_logo })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar.')
    } finally { setSaving(false) }
  }

  async function handleDelete() {
    if (!confirm('Excluir esta instância? Apresentações e métricas associadas também serão removidas.')) return
    try { await deleteInstance(instance.id); onDeleted(instance.id) }
    catch (err) { setError(err instanceof Error ? err.message : 'Erro ao excluir.') }
  }

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 50, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }} onClick={onClose}>
      <div style={{ background: 'white', borderRadius: 10, width: '100%', maxWidth: 620, maxHeight: '90vh', overflowY: 'auto' }} onClick={(e) => e.stopPropagation()}>
        <div style={{ padding: '18px 24px 14px', borderBottom: '1px solid #f0f0f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, background: 'white', zIndex: 1 }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: 16, color: '#1a1a1a' }}>{instance.project?.title ?? 'Instância'}</div>
            <div style={{ fontSize: 12, color: '#888', marginTop: 2 }}>{instance.client?.name ?? ''}</div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20, color: '#888', padding: '0 4px' }}>✕</button>
        </div>
        <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div>
            <h3 style={{ fontSize: 12, fontWeight: 700, color: '#555', textTransform: 'uppercase', letterSpacing: 1, margin: '0 0 12px' }}>Métricas (calculadas automaticamente)</h3>
            {loadingMetrics ? (
              <p style={{ color: '#aaa', fontSize: 13 }}>Calculando...</p>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                {[
                  { label: 'Apresentações', value: totalPresentations },
                  { label: 'Pessoas impactadas', value: totalPeople.toLocaleString('pt-BR') },
                  { label: 'Cidades', value: totalCities },
                ].map(({ label, value }) => (
                  <div key={label} style={{ background: '#f8f9fa', borderRadius: 8, padding: '12px 14px', textAlign: 'center', border: '1px solid #efefef' }}>
                    <div style={{ fontSize: 22, fontWeight: 700, color: '#1a1a1a', lineHeight: 1 }}>{value}</div>
                    <div style={{ fontSize: 11, color: '#888', marginTop: 4, fontWeight: 500 }}>{label}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <hr style={{ border: 'none', borderTop: '1px solid #f0f0f0', margin: 0 }} />
          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <InstanceFormFields values={form} projects={projects} clients={clients} logoFile={logoFile} onChange={setForm} onLogoFileChange={setLogoFile} showProjectField={false} />
            {error && <p style={{ color: '#e53e3e', fontSize: 13, margin: 0 }}>{error}</p>}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" onClick={handleDelete} style={{ padding: '8px 16px', borderRadius: 6, border: 'none', background: '#fee2e2', color: '#e53e3e', cursor: 'pointer', fontWeight: 600, fontSize: 13 }}>Excluir</button>
              <button type="submit" disabled={saving} style={{ padding: '8px 20px', borderRadius: 6, border: 'none', background: saving ? '#aaa' : '#95c13d', color: 'white', cursor: saving ? 'default' : 'pointer', fontWeight: 600, fontSize: 14 }}>{saving ? 'Salvando...' : 'Salvar'}</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

// ─── Modal de criação/edição de apresentação ──────────────────────────────────
function PresentationModal({
  initial,
  instances,
  onClose,
  onSaved,
}: {
  initial: PresentationWithDetails | null   // null = criar nova
  instances: ProjectInstance[]
  onClose: () => void
  onSaved: (p: Presentation, isNew: boolean) => void
}) {
  const isNew = initial === null
  const [form, setForm] = useState<PresentationFormData>(
    isNew ? emptyPresentationForm() : {
      project_instance_id: initial.project_instance_id,
      title: initial.title,
      location_name: initial.location_name,
      address: initial.address,
      city: initial.city,
      presentation_date: initial.presentation_date ? initial.presentation_date.slice(0, 16) : null,
      audience: initial.audience,
      status: initial.status,
      image: initial.image,
    }
  )
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const isDone = form.status === 'completed'

  useEffect(() => {
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = '' }
  }, [onClose])

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!form.project_instance_id) { setError('Selecione uma instância.'); return }
    setSaving(true); setError('')
    try {
      let image = form.image
      if (imageFile) image = await uploadImage(imageFile, 'presentations')
      const data = { ...form, image }
      if (isNew) {
        const created = await createPresentation(data)
        onSaved(created, true)
      } else {
        await updatePresentation(initial!.id, data)
        onSaved({ ...initial!, ...data }, false)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar.')
    } finally { setSaving(false) }
  }

  const headerTitle = isNew
    ? 'Nova Apresentação'
    : (initial?.location_name ?? initial?.title ?? 'Apresentação')
  const headerSub = isNew
    ? ''
    : (initial?.instance?.project?.title ?? '')

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 50, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }} onClick={onClose}>
      <div style={{ background: 'white', borderRadius: 10, width: '100%', maxWidth: 580, maxHeight: '92vh', overflowY: 'auto' }} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div style={{ padding: '18px 24px 14px', borderBottom: '1px solid #f0f0f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, background: 'white', zIndex: 1 }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: 16, color: '#1a1a1a' }}>{headerTitle}</div>
            {headerSub && <div style={{ fontSize: 12, color: '#888', marginTop: 2 }}>{headerSub}</div>}
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20, color: '#888', padding: '0 4px' }}>✕</button>
        </div>

        <form onSubmit={handleSave} style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 20 }}>

          {/* ── Seção pós-apresentação (destaque) ── */}
          <div style={{
            borderRadius: 8,
            border: isDone ? '1.5px solid #86efac' : '1.5px dashed #d1d5db',
            background: isDone ? '#f0fdf4' : '#fafafa',
            padding: '16px 18px',
            display: 'flex', flexDirection: 'column', gap: 14,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: isDone ? '#166534' : '#6b7280', textTransform: 'uppercase', letterSpacing: 1 }}>
                {isDone ? '✓ Realizada' : 'Pós-apresentação'}
              </span>
              {!isDone && <span style={{ fontSize: 11, color: '#9ca3af' }}>— preencher após a apresentação</span>}
            </div>

            {/* Status */}
            <div>
              <label style={labelStyle}>Status</label>
              <select
                style={{ ...inputStyle, fontWeight: 600, fontSize: 15, borderColor: isDone ? '#86efac' : '#ddd' }}
                value={form.status}
                onChange={(e) => setForm((p) => ({ ...p, status: e.target.value as PresentationFormData['status'] }))}
              >
                <option value="scheduled">Agendada</option>
                <option value="completed">Realizada</option>
                <option value="rescheduled">Remarcada</option>
                <option value="cancelled">Cancelada</option>
              </select>
            </div>

            {/* Público + foto lado a lado quando realizada */}
            <div style={{ display: 'grid', gridTemplateColumns: isDone ? '1fr 1fr' : '1fr', gap: 12 }}>
              <div>
                <label style={labelStyle}>Público (nº de pessoas)</label>
                <input
                  type="number"
                  min={0}
                  placeholder="0"
                  style={{ ...inputStyle, fontSize: 18, fontWeight: 600, borderColor: isDone ? '#86efac' : '#ddd' }}
                  value={form.audience ?? ''}
                  onChange={(e) => setForm((p) => ({ ...p, audience: e.target.value ? Number(e.target.value) : null }))}
                />
              </div>
              {isDone && (
                <ImageUploadField label="Foto da apresentação" currentUrl={form.image} file={imageFile} onFileChange={setImageFile} />
              )}
            </div>

            {/* Foto quando não realizada mas já tem imagem */}
            {!isDone && (form.image || imageFile) && (
              <ImageUploadField label="Foto da apresentação" currentUrl={form.image} file={imageFile} onFileChange={setImageFile} />
            )}
            {!isDone && !form.image && !imageFile && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <ImageUploadField label="Foto da apresentação" currentUrl={null} file={imageFile} onFileChange={setImageFile} />
              </div>
            )}
          </div>

          {/* ── Dados básicos ── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: '#555', textTransform: 'uppercase', letterSpacing: 1 }}>Dados da apresentação</span>

            {/* Instância — só na criação */}
            {isNew && (
              <div>
                <label style={labelStyle}>Instância *</label>
                <select style={inputStyle} value={form.project_instance_id} onChange={(e) => setForm((p) => ({ ...p, project_instance_id: e.target.value }))}>
                  <option value="">Selecionar instância...</option>
                  {instances.map((inst) => (
                    <option key={inst.id} value={inst.id}>
                      {inst.project?.title ?? '?'} — {inst.client?.name ?? '?'}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
              <div>
                <label style={labelStyle}>Estado</label>
                <input style={inputStyle} value={form.location_name ?? ''} onChange={(e) => setForm((p) => ({ ...p, location_name: e.target.value || null }))} />
              </div>
              <div>
                <label style={labelStyle}>Título</label>
                <input style={inputStyle} value={form.title ?? ''} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value || null }))} />
              </div>
              <div>
                <label style={labelStyle}>Cidade</label>
                <input style={inputStyle} value={form.city ?? ''} onChange={(e) => setForm((p) => ({ ...p, city: e.target.value || null }))} />
              </div>
              <div>
                <label style={labelStyle}>Endereço</label>
                <input style={inputStyle} value={form.address ?? ''} onChange={(e) => setForm((p) => ({ ...p, address: e.target.value || null }))} />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>Data e hora</label>
                <input type="datetime-local" style={inputStyle} value={form.presentation_date ?? ''} onChange={(e) => setForm((p) => ({ ...p, presentation_date: e.target.value || null }))} />
              </div>
            </div>
          </div>

          {error && <p style={{ color: '#e53e3e', fontSize: 13, margin: 0 }}>{error}</p>}

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" disabled={saving} style={{ padding: '9px 24px', borderRadius: 6, border: 'none', background: saving ? '#aaa' : '#95c13d', color: 'white', cursor: saving ? 'default' : 'pointer', fontWeight: 600, fontSize: 14 }}>
              {saving ? 'Salvando...' : isNew ? 'Criar Apresentação' : 'Salvar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ─── Seção de apresentações com filtros ──────────────────────────────────────
function AllPresentationsSection({
  instances,
  instanceFilter,
  onClearInstanceFilter,
}: {
  instances: ProjectInstance[]
  instanceFilter: string | null
  onClearInstanceFilter: () => void
}) {
  const [presentations, setPresentations] = useState<PresentationWithDetails[]>([])
  const [loading, setLoading] = useState(true)
  const [modalTarget, setModalTarget] = useState<PresentationWithDetails | null | 'new'>(undefined as never)
  const showModal = modalTarget !== undefined && modalTarget !== (undefined as never)

  // Filtros
  const [search, setSearch] = useState('')
  const [projectFilter, setProjectFilter] = useState('')
  const [monthFilter, setMonthFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  useEffect(() => {
    getAllPresentationsWithDetails()
      .then(setPresentations)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const uniqueProjects = useMemo(() => {
    const map = new Map<string, string>()
    for (const p of presentations) {
      const proj = p.instance?.project
      if (proj) map.set(proj.id, proj.title)
    }
    return Array.from(map.entries()).sort((a, b) => a[1].localeCompare(b[1]))
  }, [presentations])

  const filtered = useMemo(() => {
    return presentations.filter((p) => {
      if (instanceFilter && p.project_instance_id !== instanceFilter) return false
      if (search) {
        const q = search.toLowerCase()
        if (!((p.title ?? '').toLowerCase().includes(q) || (p.location_name ?? '').toLowerCase().includes(q) || (p.city ?? '').toLowerCase().includes(q))) return false
      }
      if (projectFilter && p.instance?.project?.id !== projectFilter) return false
      if (monthFilter && !(p.presentation_date ?? '').startsWith(monthFilter)) return false
      if (statusFilter && p.status !== statusFilter) return false
      return true
    })
  }, [presentations, instanceFilter, search, projectFilter, monthFilter, statusFilter])

  const filterInstanceLabel = useMemo(() => {
    if (!instanceFilter) return null
    const inst = instances.find((i) => i.id === instanceFilter)
    if (!inst) return null
    return `${inst.project?.title ?? '—'} × ${inst.client?.name ?? '—'}`
  }, [instanceFilter, instances])

  function formatDate(dateStr: string | null) {
    if (!dateStr) return '—'
    return new Date(dateStr).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
  }

  return (
    <div style={{ marginTop: 48 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h2 style={{ fontSize: 20, fontWeight: 700, color: '#1a1a1a', margin: 0 }}>Apresentações</h2>
        <button
          onClick={() => setModalTarget(null)}
          style={{ background: '#95c13d', color: 'white', padding: '8px 16px', borderRadius: 6, border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: 14 }}
        >
          + Nova Apresentação
        </button>
      </div>

      {filterInstanceLabel && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', marginBottom: 12, background: '#f0fdf4', border: '1px solid #86efac', borderRadius: 8, fontSize: 13 }}>
          <span style={{ color: '#166534' }}>
            Filtrado por instância: <strong>{filterInstanceLabel}</strong>
          </span>
          <button
            onClick={onClearInstanceFilter}
            style={{ background: 'none', border: 'none', color: '#166534', textDecoration: 'underline', cursor: 'pointer', fontSize: 13, fontWeight: 600, padding: 0, marginLeft: 'auto' }}
          >
            Limpar filtro
          </button>
        </div>
      )}

      {/* Filtros */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
        <input type="search" placeholder="Buscar por nome, local ou cidade..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ ...inputStyle, flex: '1 1 220px', maxWidth: 320 }} />
        {!instanceFilter && (
          <select value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)} style={{ ...inputStyle, flex: '0 1 200px' }}>
            <option value="">Todos os projetos</option>
            {uniqueProjects.map(([id, title]) => <option key={id} value={id}>{title}</option>)}
          </select>
        )}
        <input type="month" value={monthFilter} onChange={(e) => setMonthFilter(e.target.value)} style={{ ...inputStyle, flex: '0 1 160px' }} />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ ...inputStyle, flex: '0 1 160px' }}>
          <option value="">Todos os status</option>
          <option value="scheduled">Agendada</option>
          <option value="completed">Realizada</option>
          <option value="rescheduled">Remarcada</option>
          <option value="cancelled">Cancelada</option>
        </select>
      </div>

      {loading ? (
        <p style={{ color: '#555', fontSize: 14 }}>Carregando...</p>
      ) : filtered.length === 0 ? (
        <p style={{ color: '#888', fontSize: 14 }}>Nenhuma apresentação encontrada.</p>
      ) : (
        <div style={{ background: 'white', borderRadius: 8, border: '1px solid #e0e0e0', overflow: 'hidden', overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead>
              <tr style={{ background: '#f8f9fa', borderBottom: '1px solid #e0e0e0' }}>
                <th style={{ padding: '10px 14px', textAlign: 'left', color: '#555', fontWeight: 600, whiteSpace: 'nowrap' }}>Projeto</th>
                <th style={{ padding: '10px 14px', textAlign: 'left', color: '#555', fontWeight: 600, whiteSpace: 'nowrap' }}>Nome / Local</th>
                <th style={{ padding: '10px 14px', textAlign: 'left', color: '#555', fontWeight: 600, whiteSpace: 'nowrap' }}>Cidade</th>
                <th style={{ padding: '10px 14px', textAlign: 'left', color: '#555', fontWeight: 600, whiteSpace: 'nowrap' }}>Data</th>
                <th style={{ padding: '10px 14px', textAlign: 'left', color: '#555', fontWeight: 600, whiteSpace: 'nowrap' }}>Público</th>
                <th style={{ padding: '10px 14px', textAlign: 'left', color: '#555', fontWeight: 600, whiteSpace: 'nowrap' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => {
                const st = PRES_STATUS_COLOR[p.status] ?? PRES_STATUS_COLOR.scheduled
                return (
                  <tr key={p.id} onClick={() => setModalTarget(p)} style={{ borderBottom: '1px solid #f0f0f0', cursor: 'pointer' }} onMouseEnter={(e) => (e.currentTarget.style.background = '#fafafa')} onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}>
                    <td style={{ padding: '11px 14px', color: '#555', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.instance?.project?.title ?? '—'}</td>
                    <td style={{ padding: '11px 14px', fontWeight: 500, color: '#1a1a1a' }}>{p.location_name ?? p.title ?? '—'}</td>
                    <td style={{ padding: '11px 14px', color: '#555' }}>{p.city ?? '—'}</td>
                    <td style={{ padding: '11px 14px', color: '#555', whiteSpace: 'nowrap' }}>{formatDate(p.presentation_date)}</td>
                    <td style={{ padding: '11px 14px', color: '#555' }}>{p.audience != null ? p.audience.toLocaleString('pt-BR') : '—'}</td>
                    <td style={{ padding: '11px 14px' }}>
                      <span style={{ fontSize: 12, fontWeight: 600, padding: '2px 8px', borderRadius: 99, backgroundColor: st.bg, color: st.color, whiteSpace: 'nowrap' }}>
                        {PRES_STATUS_LABEL[p.status] ?? p.status}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          <div style={{ padding: '8px 14px', fontSize: 12, color: '#aaa', borderTop: '1px solid #f0f0f0' }}>
            {filtered.length} de {presentations.length} apresentações
          </div>
        </div>
      )}

      {/* Modal criar/editar apresentação */}
      {showModal && (
        <PresentationModal
          initial={modalTarget === null ? null : modalTarget as PresentationWithDetails}
          instances={instances}
          onClose={() => setModalTarget(undefined as never)}
          onSaved={(saved, isNew) => {
            if (isNew) {
              // Refetch para ter os dados com joins
              getAllPresentationsWithDetails().then(setPresentations).catch(() => {})
            } else {
              setPresentations((prev) => prev.map((p) => p.id === saved.id ? { ...p, ...saved } : p))
            }
            setModalTarget(undefined as never)
          }}
        />
      )}
    </div>
  )
}

// ─── Página principal ─────────────────────────────────────────────────────────
export default function AdminInstancesPage() {
  const [instances, setInstances] = useState<ProjectInstance[]>([])
  const [metricsMap, setMetricsMap] = useState<Record<string, InstanceMetricsSummary>>({})
  const [projects, setProjects] = useState<{ id: string; title: string }[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState<InstanceFormData>(emptyInstanceForm())
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [editingInstance, setEditingInstance] = useState<ProjectInstance | null>(null)
  const [selectedInstanceId, setSelectedInstanceId] = useState<string | null>(null)

  async function loadAll() {
    const [inst, proj, cli] = await Promise.all([getAllInstancesWithDetails(), getProjects(), getClients()])
    setInstances(inst)
    setProjects(proj)
    setClients(cli)
    if (inst.length > 0) {
      const metrics = await getMetricsSummaryForInstances(inst.map(i => i.id))
      setMetricsMap(metrics)
    }
  }

  useEffect(() => {
    loadAll()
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
      await loadAll()
      setForm(emptyInstanceForm()); setLogoFile(null); setShowForm(false)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Erro ao criar instância.')
    } finally { setSaving(false) }
  }

  if (loading) return <p style={{ color: '#555' }}>Carregando...</p>

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, color: '#1a1a1a', margin: 0 }}>Instâncias</h1>
        <button onClick={() => { setShowForm((v) => !v); setFormError('') }} style={{ background: '#95c13d', color: 'white', padding: '8px 16px', borderRadius: 6, border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: 14 }}>
          {showForm ? '✕ Cancelar' : '+ Nova Instância'}
        </button>
      </div>

      {error && <p style={{ color: '#e53e3e', marginBottom: 16, fontSize: 14 }}>{error}</p>}

      {showForm && (
        <form onSubmit={handleCreate} style={{ background: 'white', borderRadius: 8, border: '1px solid #e0e0e0', padding: 20, marginBottom: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h2 style={{ fontSize: 15, fontWeight: 700, color: '#1a1a1a', margin: 0 }}>Nova Instância</h2>
          <InstanceFormFields values={form} projects={projects} clients={clients} logoFile={logoFile} onChange={setForm} onLogoFileChange={setLogoFile} />
          {formError && <p style={{ color: '#e53e3e', fontSize: 13, margin: 0 }}>{formError}</p>}
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" disabled={saving} style={{ padding: '8px 20px', borderRadius: 6, border: 'none', background: saving ? '#aaa' : '#95c13d', color: 'white', cursor: saving ? 'default' : 'pointer', fontWeight: 600, fontSize: 14 }}>
              {saving ? 'Criando...' : 'Criar Instância'}
            </button>
          </div>
        </form>
      )}

      {instances.length === 0 ? (
        <p style={{ color: '#888', fontSize: 14 }}>Nenhuma instância cadastrada.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {instances.map((inst) => {
            const st = INST_STATUS_COLOR[inst.status] ?? INST_STATUS_COLOR.planned
            return (
              <div key={inst.id} onClick={() => { setEditingInstance(inst); setSelectedInstanceId(inst.id) }} style={{ background: 'white', borderRadius: 8, border: selectedInstanceId === inst.id ? '2px solid #95c13d' : '1px solid #e0e0e0', padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', cursor: 'pointer', transition: 'box-shadow 0.15s' }} onMouseEnter={(e) => (e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.08)')} onMouseLeave={(e) => (e.currentTarget.style.boxShadow = 'none')}>
                {inst.sponsor_logo && <Image src={inst.sponsor_logo} alt={inst.sponsor_name ?? ''} width={60} height={36} style={{ height: 36, width: 60, objectFit: 'contain', borderRadius: 4, background: '#f8f9fa', border: '1px solid #eee', flexShrink: 0 }} />}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <span style={{ fontWeight: 600, fontSize: 15, color: '#1a1a1a' }}>{inst.project?.title ?? '—'}</span>
                    <span style={{ fontSize: 12, color: '#ccc' }}>·</span>
                    <span style={{ fontSize: 13, color: '#555' }}>{inst.client?.name ?? '—'}</span>
                    {inst.sponsor_name && <><span style={{ fontSize: 12, color: '#ccc' }}>·</span><span style={{ fontSize: 13, color: '#888' }}>{inst.sponsor_name}</span></>}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                    <span style={{ fontSize: 12, fontWeight: 600, padding: '2px 8px', borderRadius: 99, backgroundColor: st.bg, color: st.color }}>{INST_STATUS_LABEL[inst.status]}</span>
                    {(() => {
                      const m = metricsMap[inst.id]
                      if (!m || m.presentations_count === 0) return null
                      return (
                        <>
                          <span style={{ fontSize: 12, padding: '2px 8px', borderRadius: 99, background: '#f3f4f6', color: '#374151', fontWeight: 500 }}>
                            {m.presentations_count} apresent.
                          </span>
                          <span style={{ fontSize: 12, padding: '2px 8px', borderRadius: 99, background: '#f3f4f6', color: '#374151', fontWeight: 500 }}>
                            {m.people_impacted.toLocaleString('pt-BR')} pessoas
                          </span>
                        </>
                      )
                    })()}
                  </div>
                </div>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ccc" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}><polyline points="9 18 15 12 9 6" /></svg>
              </div>
            )
          })}
        </div>
      )}

      {editingInstance && (
        <InstanceEditModal
          instance={editingInstance}
          projects={projects}
          clients={clients}
          onClose={() => setEditingInstance(null)}
          onSaved={(updated) => { setInstances((prev) => prev.map((i) => i.id === updated.id ? updated : i)); setEditingInstance(null) }}
          onDeleted={(id) => { setInstances((prev) => prev.filter((i) => i.id !== id)); setEditingInstance(null); if (selectedInstanceId === id) setSelectedInstanceId(null) }}
        />
      )}

      <AllPresentationsSection
        instances={instances}
        instanceFilter={selectedInstanceId}
        onClearInstanceFilter={() => setSelectedInstanceId(null)}
      />
    </div>
  )
}
