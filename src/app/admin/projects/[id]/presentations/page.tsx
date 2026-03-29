'use client'

import { useEffect, useState } from 'react'
import { useParams, useSearchParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { getInstancesByProject } from '@/services/admin'
import { getPresentationsByInstance, getMetricsByInstance, createPresentation, updatePresentation, deletePresentation, upsertMetrics } from '@/services/presentations'
import { uploadImage } from '@/services/upload'
import { useIsMobile } from '@/hooks/useIsMobile'
import type { ProjectInstance, Presentation } from '@/types'
import type { PresentationFormData, MetricsFormData } from '@/services/presentations'

const STATUS_LABELS: Record<string, string> = {
  scheduled: 'Agendada', completed: 'Realizada', rescheduled: 'Remarcada', cancelled: 'Cancelada',
}

const emptyForm = (): Omit<PresentationFormData, 'project_instance_id'> => ({
  title: null, location_name: null, address: null, city: null,
  presentation_date: null, audience: null, status: 'scheduled', image: null,
})

export default function PresentationsPage() {
  const params = useParams()
  const searchParams = useSearchParams()
  const router = useRouter()
  const projectId = params.id as string
  const preselectedInstance = searchParams.get('instance')

  const [instances, setInstances] = useState<ProjectInstance[]>([])
  const [selectedInstanceId, setSelectedInstanceId] = useState(preselectedInstance ?? '')
  const [presentations, setPresentations] = useState<Presentation[]>([])
  const [loadingPage, setLoadingPage] = useState(true)
  const [loadingPresentations, setLoadingPresentations] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState(emptyForm())
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [metrics, setMetrics] = useState<MetricsFormData>({ people_impacted: 0, cities_count: 0, presentations_count: 0 })
  const [savingMetrics, setSavingMetrics] = useState(false)
  const [loadingMetrics, setLoadingMetrics] = useState(false)
  const [metricsError, setMetricsError] = useState('')
  const [metricsSuccess, setMetricsSuccess] = useState('')
  const [deleteError, setDeleteError] = useState('')
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const isMobile = useIsMobile()

  useEffect(() => {
    getInstancesByProject(projectId)
      .then((data) => setInstances(data))
      .catch(() => {})
      .finally(() => setLoadingPage(false))
  }, [projectId])

  useEffect(() => {
    if (!selectedInstanceId) { setPresentations([]); return }
    setLoadingPresentations(true)
    getPresentationsByInstance(selectedInstanceId)
      .then((data) => setPresentations(data))
      .catch(() => setPresentations([]))
      .finally(() => setLoadingPresentations(false))
    setMetricsSuccess('')
    setMetricsError('')
    setLoadingMetrics(true)
    getMetricsByInstance(selectedInstanceId)
      .then((data) => {
        if (data) setMetrics(data)
        else setMetrics({ people_impacted: 0, cities_count: 0, presentations_count: 0 })
      })
      .catch(() => setMetricsError('Erro ao carregar métricas.'))
      .finally(() => setLoadingMetrics(false))
  }, [selectedInstanceId])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setFormError('')
    try {
      let image = form.image
      if (imageFile) image = await uploadImage(imageFile, 'presentations')
      const data: PresentationFormData = { project_instance_id: selectedInstanceId, ...form, image }
      if (editingId) {
        await updatePresentation(editingId, data)
        const refreshed = await getPresentationsByInstance(selectedInstanceId)
        setPresentations(refreshed)
      } else {
        const created = await createPresentation(data)
        setPresentations((prev) => [created, ...prev])
      }
      setShowForm(false)
      setEditingId(null)
      setForm(emptyForm())
      setImageFile(null)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Erro ao salvar.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Excluir esta apresentação?')) return
    setDeleteError('')
    setDeletingId(id)
    try {
      await deletePresentation(id)
      setPresentations((prev) => prev.filter((p) => p.id !== id))
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Erro ao excluir.')
    } finally {
      setDeletingId(null)
    }
  }

  function handleEdit(p: Presentation) {
    setFormError('')
    setForm({ title: p.title, location_name: p.location_name, address: p.address, city: p.city, presentation_date: p.presentation_date, audience: p.audience, status: p.status, image: p.image })
    setEditingId(p.id)
    setShowForm(true)
    setImageFile(null)
  }

  async function handleSaveMetrics(e: React.FormEvent) {
    e.preventDefault()
    setSavingMetrics(true)
    setMetricsError('')
    try {
      await upsertMetrics(selectedInstanceId, metrics)
      setMetricsSuccess('Métricas salvas!')
    } catch (err) {
      setMetricsError(err instanceof Error ? err.message : 'Erro ao salvar métricas.')
    } finally {
      setSavingMetrics(false)
    }
  }

  if (loadingPage) return <p style={{ color: '#555' }}>Carregando...</p>

  const inputStyle: React.CSSProperties = { width: '100%', padding: '8px 12px', border: '1px solid #ddd', borderRadius: 6, fontSize: 14, boxSizing: 'border-box' }
  const labelStyle: React.CSSProperties = { display: 'block', fontSize: 13, color: '#555', marginBottom: 4, fontWeight: 500 }

  return (
    <div style={{ maxWidth: 760 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <button onClick={() => router.push(`/admin/projects/${projectId}`)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#555', fontSize: 20 }}>←</button>
        <h1 style={{ fontSize: 24, fontWeight: 700, color: '#1a1a1a' }}>Apresentações</h1>
      </div>

      {/* Seletor de instância */}
      <div style={{ background: 'white', borderRadius: 8, border: '1px solid #e0e0e0', padding: 16, marginBottom: 24 }}>
        <label style={labelStyle}>Instância</label>
        <select style={inputStyle} value={selectedInstanceId} onChange={(e) => setSelectedInstanceId(e.target.value)}>
          <option value="">Selecionar instância...</option>
          {instances.map((inst) => (
            <option key={inst.id} value={inst.id}>
              {inst.sponsor_name ?? 'Sem patrocinador'} — {inst.client?.name ?? ''}
            </option>
          ))}
        </select>
      </div>

      {selectedInstanceId && (
        <>
          {/* Lista de apresentações */}
          <div style={{ background: 'white', borderRadius: 8, border: '1px solid #e0e0e0', padding: 24, marginBottom: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h2 style={{ fontSize: 16, fontWeight: 700, color: '#1a1a1a', margin: 0 }}>Apresentações</h2>
              <button onClick={() => { setShowForm((v) => !v); setEditingId(null); setForm(emptyForm()); setFormError('') }} style={{ padding: '6px 14px', borderRadius: 6, border: 'none', background: '#95c13d', color: 'white', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
                {showForm ? '✕ Cancelar' : '+ Nova Apresentação'}
              </button>
            </div>
            {deleteError && <p style={{ color: '#e53e3e', fontSize: 13, marginBottom: 12 }}>{deleteError}</p>}

            {showForm && (
              <form key={editingId ?? 'new'} onSubmit={handleSubmit} style={{ background: '#f8f9fa', borderRadius: 6, padding: 16, marginBottom: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: 12 }}>
                  <div>
                    <label style={labelStyle}>Título</label>
                    <input style={inputStyle} value={form.title ?? ''} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value || null }))} />
                  </div>
                  <div>
                    <label style={labelStyle}>Status</label>
                    <select style={inputStyle} value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value as PresentationFormData['status'] }))}>
                      <option value="scheduled">Agendada</option>
                      <option value="completed">Realizada</option>
                      <option value="rescheduled">Remarcada</option>
                      <option value="cancelled">Cancelada</option>
                    </select>
                  </div>
                  <div>
                    <label style={labelStyle}>Local</label>
                    <input style={inputStyle} value={form.location_name ?? ''} onChange={(e) => setForm((p) => ({ ...p, location_name: e.target.value || null }))} />
                  </div>
                  <div>
                    <label style={labelStyle}>Cidade</label>
                    <input style={inputStyle} value={form.city ?? ''} onChange={(e) => setForm((p) => ({ ...p, city: e.target.value || null }))} />
                  </div>
                  <div>
                    <label style={labelStyle}>Endereço</label>
                    <input style={inputStyle} value={form.address ?? ''} onChange={(e) => setForm((p) => ({ ...p, address: e.target.value || null }))} />
                  </div>
                  <div>
                    <label style={labelStyle}>Data</label>
                    <input type="date" style={inputStyle} value={form.presentation_date ?? ''} onChange={(e) => setForm((p) => ({ ...p, presentation_date: e.target.value || null }))} />
                  </div>
                  <div>
                    <label style={labelStyle}>Público</label>
                    <input type="number" style={inputStyle} value={form.audience ?? ''} onChange={(e) => setForm((p) => ({ ...p, audience: e.target.value ? Number(e.target.value) : null }))} />
                  </div>
                  <div>
                    <label style={labelStyle}>Imagem</label>
                    {form.image && <img src={form.image} alt="" style={{ height: 40, borderRadius: 4, marginBottom: 4, display: 'block' }} />}
                    <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setImageFile(e.target.files?.[0] ?? null)} style={{ fontSize: 13 }} />
                  </div>
                </div>
                {formError && <p style={{ color: '#e53e3e', fontSize: 13 }}>{formError}</p>}
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="submit" disabled={saving} style={{ padding: '8px 20px', borderRadius: 6, border: 'none', background: saving ? '#aaa' : '#95c13d', color: 'white', cursor: saving ? 'default' : 'pointer', fontWeight: 600, fontSize: 14 }}>
                    {saving ? 'Salvando...' : editingId ? 'Atualizar' : 'Criar Apresentação'}
                  </button>
                </div>
              </form>
            )}

            {loadingPresentations ? (
              <p style={{ color: '#555', fontSize: 14 }}>Carregando...</p>
            ) : presentations.length === 0 ? (
              <p style={{ color: '#888', fontSize: 14 }}>Nenhuma apresentação cadastrada.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {presentations.map((p) => (
                  <div key={p.id} style={{ background: '#f8f9fa', borderRadius: 6, padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14, color: '#1a1a1a' }}>{p.title ?? 'Sem título'}</div>
                      <div style={{ color: '#888', fontSize: 12, marginTop: 2 }}>
                        {p.city} · {p.presentation_date ?? '?'} · {STATUS_LABELS[p.status]}
                        {p.audience ? ` · ${p.audience} pessoas` : ''}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 12 }}>
                      <button onClick={() => handleEdit(p)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 16 }}>✏️</button>
                      <button onClick={() => handleDelete(p.id)} disabled={deletingId === p.id} style={{ background: 'none', border: 'none', cursor: deletingId === p.id ? 'default' : 'pointer', fontSize: 16, color: '#e53e3e', opacity: deletingId === p.id ? 0.5 : 1 }}>🗑️</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Métricas */}
          <form onSubmit={handleSaveMetrics} style={{ background: 'white', borderRadius: 8, border: '1px solid #e0e0e0', padding: 24, opacity: loadingMetrics ? 0.6 : 1 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: '#1a1a1a', marginBottom: 16 }}>Métricas da Instância</h2>
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, 1fr)', gap: 16 }}>
              <div>
                <label style={labelStyle}>Pessoas impactadas</label>
                <input type="number" style={inputStyle} value={metrics.people_impacted} onChange={(e) => setMetrics((p) => ({ ...p, people_impacted: Number(e.target.value) }))} min={0} disabled={loadingMetrics} />
              </div>
              <div>
                <label style={labelStyle}>Cidades</label>
                <input type="number" style={inputStyle} value={metrics.cities_count} onChange={(e) => setMetrics((p) => ({ ...p, cities_count: Number(e.target.value) }))} min={0} disabled={loadingMetrics} />
              </div>
              <div>
                <label style={labelStyle}>Apresentações</label>
                <input type="number" style={inputStyle} value={metrics.presentations_count} onChange={(e) => setMetrics((p) => ({ ...p, presentations_count: Number(e.target.value) }))} min={0} disabled={loadingMetrics} />
              </div>
            </div>
            {metricsError && <p style={{ color: '#e53e3e', fontSize: 13, marginTop: 8 }}>{metricsError}</p>}
            {metricsSuccess && <p style={{ color: '#95c13d', fontSize: 13, marginTop: 8 }}>{metricsSuccess}</p>}
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
              <button type="submit" disabled={savingMetrics || loadingMetrics} style={{ padding: '8px 20px', borderRadius: 6, border: 'none', background: savingMetrics || loadingMetrics ? '#aaa' : '#1a1a1a', color: 'white', cursor: savingMetrics || loadingMetrics ? 'default' : 'pointer', fontWeight: 600, fontSize: 14 }}>
                {savingMetrics ? 'Salvando...' : 'Salvar Métricas'}
              </button>
            </div>
          </form>
        </>
      )}
    </div>
  )
}
