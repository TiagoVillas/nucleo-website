'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getClients, createClient, getClientById, updateClient, deleteClient, getClientUsers, getAllInstancesWithDetails, getProjects, createInstance, updateInstance, deleteInstance } from '@/services/admin'
import { linkClientUser, getClientUserEmails, unlinkClientUser } from '@/app/actions/client-users'
import type { Client, ClientUser, ProjectInstance } from '@/types'
import type { ClientFormData, InstanceFormData } from '@/services/admin'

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

// ─── Modal de edição de cliente ───────────────────────────────────────────────
function ClientEditModal({ clientId, onClose, onDeleted }: {
  clientId: string
  onClose: (updated?: Client) => void
  onDeleted: (id: string) => void
}) {
  const [client, setClient] = useState<Client | null>(null)
  const [clientUsers, setClientUsers] = useState<ClientUser[]>([])
  const [userEmails, setUserEmails] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const [form, setForm] = useState<ClientFormData>({ name: '', company: null, email: null })
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [saveSuccess, setSaveSuccess] = useState('')

  const [linkEmail, setLinkEmail] = useState('')
  const [linking, setLinking] = useState(false)
  const [linkError, setLinkError] = useState('')
  const [linkSuccess, setLinkSuccess] = useState('')
  const [unlinkingId, setUnlinkingId] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      try {
        const [c, users] = await Promise.all([getClientById(clientId), getClientUsers(clientId)])
        if (!c) { setLoadError('Cliente não encontrado.'); return }
        setClient(c)
        setForm({ name: c.name, company: c.company, email: c.email })
        setClientUsers(users)
        if (users.length > 0) {
          const emails = await getClientUserEmails(users.map((u) => u.user_id))
          setUserEmails(emails)
        }
      } catch (err) {
        setLoadError(err instanceof Error ? err.message : 'Erro ao carregar cliente.')
      } finally {
        setLoading(false)
      }
    }
    load()

    // Fecha com Escape
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [clientId, onClose])

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!form.name.trim()) { setSaveError('Nome é obrigatório.'); return }
    setSaving(true); setSaveError(''); setSaveSuccess('')
    try {
      await updateClient(clientId, { name: form.name, company: form.company || null, email: form.email || null })
      const updated = { ...client!, name: form.name, company: form.company || null, email: form.email || null }
      setClient(updated)
      setSaveSuccess('Salvo com sucesso!')
      onClose(updated)
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Erro ao salvar.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!confirm(`Excluir o cliente "${client?.name}"? Esta ação não pode ser desfeita.`)) return
    try {
      await deleteClient(clientId)
      onDeleted(clientId)
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Erro ao excluir cliente.')
    }
  }

  async function handleLink(e: React.FormEvent) {
    e.preventDefault()
    if (!linkEmail.trim()) return
    setLinking(true); setLinkError(''); setLinkSuccess('')
    try {
      const result = await linkClientUser(clientId, linkEmail.trim())
      if ('error' in result) {
        setLinkError(result.error)
      } else {
        setLinkSuccess('Usuário vinculado com sucesso!')
        setLinkEmail('')
        const users = await getClientUsers(clientId)
        setClientUsers(users)
        if (users.length > 0) {
          const emails = await getClientUserEmails(users.map((u) => u.user_id))
          setUserEmails(emails)
        }
      }
    } catch (err) {
      setLinkError(err instanceof Error ? err.message : 'Erro ao vincular.')
    } finally {
      setLinking(false)
    }
  }

  async function handleUnlink(cuId: string) {
    setLinkSuccess('')
    if (!confirm('Desvincular este usuário?')) return
    setUnlinkingId(cuId)
    const result = await unlinkClientUser(cuId)
    if ('error' in result) {
      setLinkError(result.error)
    } else {
      const removed = clientUsers.find((u) => u.id === cuId)
      setClientUsers((prev) => prev.filter((u) => u.id !== cuId))
      if (removed) setUserEmails((prev) => { const n = { ...prev }; delete n[removed.user_id]; return n })
    }
    setUnlinkingId(null)
  }

  return (
    <div
      style={{ position: 'fixed', inset: 0, zIndex: 50, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
      onClick={() => onClose()}
    >
      <div
        style={{ background: 'white', borderRadius: 10, width: '100%', maxWidth: 560, maxHeight: '90vh', overflowY: 'auto', position: 'relative' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ padding: '20px 24px 16px', borderBottom: '1px solid #f0f0f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, background: 'white', zIndex: 1 }}>
          <h2 style={{ fontSize: 17, fontWeight: 700, color: '#1a1a1a', margin: 0 }}>
            {loading ? 'Carregando...' : (client?.name ?? '—')}
          </h2>
          <button onClick={() => onClose()} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20, color: '#888', lineHeight: 1, padding: '0 4px' }}>✕</button>
        </div>

        <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 20 }}>
          {loadError && <p style={{ color: '#e53e3e', fontSize: 13 }}>{loadError}</p>}

          {!loading && client && (
            <>
              {/* Dados */}
              <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <h3 style={{ fontSize: 14, fontWeight: 700, color: '#555', textTransform: 'uppercase', letterSpacing: 1, margin: 0 }}>Dados do Cliente</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
                  <div>
                    <label style={labelStyle}>Nome *</label>
                    <input style={inputStyle} value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} required />
                  </div>
                  <div>
                    <label style={labelStyle}>Empresa</label>
                    <input style={inputStyle} value={form.company ?? ''} onChange={(e) => setForm((p) => ({ ...p, company: e.target.value || null }))} />
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={labelStyle}>Email</label>
                    <input type="email" style={inputStyle} value={form.email ?? ''} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value || null }))} />
                  </div>
                </div>
                {saveError && <p style={{ color: '#e53e3e', fontSize: 13, margin: 0 }}>{saveError}</p>}
                {saveSuccess && <p style={{ color: '#7aa832', fontSize: 13, margin: 0 }}>{saveSuccess}</p>}
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="submit" disabled={saving} style={{ padding: '8px 20px', borderRadius: 6, border: 'none', background: saving ? '#aaa' : '#95c13d', color: 'white', cursor: saving ? 'default' : 'pointer', fontWeight: 600, fontSize: 14 }}>
                    {saving ? 'Salvando...' : 'Salvar'}
                  </button>
                </div>
              </form>

              <hr style={{ border: 'none', borderTop: '1px solid #f0f0f0', margin: 0 }} />

              {/* Usuários */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <h3 style={{ fontSize: 14, fontWeight: 700, color: '#555', textTransform: 'uppercase', letterSpacing: 1, margin: 0 }}>Usuários com Acesso</h3>
                {clientUsers.length === 0 ? (
                  <p style={{ color: '#888', fontSize: 13 }}>Nenhum usuário vinculado.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {clientUsers.map((cu) => (
                      <div key={cu.id} style={{ background: '#f8f9fa', borderRadius: 6, padding: '8px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: 13, color: '#1a1a1a', wordBreak: 'break-all' }}>{userEmails[cu.user_id] ?? cu.user_id}</span>
                        <button
                          onClick={() => handleUnlink(cu.id)}
                          disabled={unlinkingId === cu.id}
                          style={{ flexShrink: 0, border: '1px solid #e0e0e0', borderRadius: 5, padding: '3px 8px', background: 'white', cursor: unlinkingId === cu.id ? 'default' : 'pointer', color: '#e53e3e', fontSize: 12, opacity: unlinkingId === cu.id ? 0.4 : 1 }}
                        >
                          Desvincular
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <form onSubmit={handleLink} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <input type="email" placeholder="email@exemplo.com" value={linkEmail} onChange={(e) => setLinkEmail(e.target.value)} style={{ ...inputStyle, flex: '1 1 180px' }} />
                  <button type="submit" disabled={linking} style={{ padding: '8px 14px', borderRadius: 6, border: 'none', background: linking ? '#aaa' : '#1a1a1a', color: 'white', cursor: linking ? 'default' : 'pointer', fontWeight: 600, fontSize: 13, whiteSpace: 'nowrap' }}>
                    {linking ? '...' : 'Vincular'}
                  </button>
                </form>
                {linkError && <p style={{ color: '#e53e3e', fontSize: 12, margin: 0 }}>{linkError}</p>}
                {linkSuccess && <p style={{ color: '#7aa832', fontSize: 12, margin: 0 }}>{linkSuccess}</p>}
              </div>

              <hr style={{ border: 'none', borderTop: '1px solid #fecaca', margin: 0 }} />

              {/* Excluir */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                <p style={{ fontSize: 13, color: '#888', margin: 0 }}>Excluir remove todos os dados associados.</p>
                <button onClick={handleDelete} style={{ padding: '7px 16px', borderRadius: 6, border: 'none', background: '#e53e3e', color: 'white', cursor: 'pointer', fontWeight: 600, fontSize: 13 }}>
                  Excluir cliente
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

const STATUS_LABEL: Record<string, string> = {
  running: 'Em andamento',
  completed: 'Concluído',
  planned: 'Planejado',
}
const STATUS_COLOR: Record<string, { bg: string; color: string }> = {
  running:   { bg: '#dbeafe', color: '#1e40af' },
  completed: { bg: '#dcfce7', color: '#166534' },
  planned:   { bg: '#f3f4f6', color: '#6b7280' },
}

// ─── Modal de edição de instância ─────────────────────────────────────────────
function InstanceEditModal({ instance, onClose, onDeleted }: {
  instance: ProjectInstance
  onClose: (updated?: ProjectInstance) => void
  onDeleted: (id: string) => void
}) {
  const emptyForm = (): Omit<InstanceFormData, 'project_id' | 'client_id'> => ({
    sponsor_name: instance.sponsor_name,
    sponsor_logo: instance.sponsor_logo,
    start_date: instance.start_date,
    end_date: instance.end_date,
    status: instance.status,
  })
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = '' }
  }, [onClose])

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true); setError(''); setSuccess('')
    try {
      const updated = await updateInstance(instance.id, { ...form, client_id: instance.client_id })
      setSuccess('Salvo!')
      onClose({ ...instance, ...updated })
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
    <div style={{ position: 'fixed', inset: 0, zIndex: 50, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }} onClick={() => onClose()}>
      <div style={{ background: 'white', borderRadius: 10, width: '100%', maxWidth: 500, maxHeight: '90vh', overflowY: 'auto' }} onClick={(e) => e.stopPropagation()}>
        <div style={{ padding: '18px 24px 14px', borderBottom: '1px solid #f0f0f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, background: 'white', zIndex: 1 }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: 16, color: '#1a1a1a' }}>{instance.project?.title ?? 'Instância'}</div>
            <div style={{ fontSize: 12, color: '#888', marginTop: 2 }}>{instance.client?.name ?? ''}</div>
          </div>
          <button onClick={() => onClose()} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20, color: '#888', padding: '0 4px' }}>✕</button>
        </div>
        <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 20 }}>
          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h3 style={{ fontSize: 13, fontWeight: 700, color: '#555', textTransform: 'uppercase', letterSpacing: 1, margin: 0 }}>Dados da Instância</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label style={labelStyle}>Patrocinador</label>
                <input style={inputStyle} value={form.sponsor_name ?? ''} onChange={(e) => setForm((p) => ({ ...p, sponsor_name: e.target.value || null }))} />
              </div>
              <div>
                <label style={labelStyle}>Status</label>
                <select style={inputStyle} value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value as InstanceFormData['status'] }))}>
                  <option value="planned">Planejado</option>
                  <option value="running">Em andamento</option>
                  <option value="completed">Concluído</option>
                </select>
              </div>
              <div>
                <label style={labelStyle}>Data início</label>
                <input type="date" style={inputStyle} value={form.start_date ?? ''} onChange={(e) => setForm((p) => ({ ...p, start_date: e.target.value || null }))} />
              </div>
              <div>
                <label style={labelStyle}>Data fim</label>
                <input type="date" style={inputStyle} value={form.end_date ?? ''} onChange={(e) => setForm((p) => ({ ...p, end_date: e.target.value || null }))} />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>URL logo do patrocinador</label>
                <input style={inputStyle} value={form.sponsor_logo ?? ''} onChange={(e) => setForm((p) => ({ ...p, sponsor_logo: e.target.value || null }))} placeholder="https://..." />
              </div>
            </div>
            {error && <p style={{ color: '#e53e3e', fontSize: 13, margin: 0 }}>{error}</p>}
            {success && <p style={{ color: '#7aa832', fontSize: 13, margin: 0 }}>{success}</p>}
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="submit" disabled={saving} style={{ padding: '8px 20px', borderRadius: 6, border: 'none', background: saving ? '#aaa' : '#95c13d', color: 'white', cursor: saving ? 'default' : 'pointer', fontWeight: 600, fontSize: 14 }}>
                {saving ? 'Salvando...' : 'Salvar'}
              </button>
            </div>
          </form>

          <hr style={{ border: 'none', borderTop: '1px solid #fecaca', margin: 0 }} />
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
            <p style={{ fontSize: 13, color: '#888', margin: 0 }}>Excluir remove apresentações e métricas associadas.</p>
            <button onClick={handleDelete} style={{ padding: '7px 16px', borderRadius: 6, border: 'none', background: '#e53e3e', color: 'white', cursor: 'pointer', fontWeight: 600, fontSize: 13 }}>
              Excluir instância
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Página principal ─────────────────────────────────────────────────────────
const emptyInstanceForm = (): InstanceFormData => ({
  project_id: '', client_id: '', sponsor_name: null, sponsor_logo: null,
  start_date: null, end_date: null, status: 'planned',
})

export default function AdminClientsPage() {
  const router = useRouter()
  const [clients, setClients] = useState<Client[]>([])
  const [instances, setInstances] = useState<ProjectInstance[]>([])
  const [projects, setProjects] = useState<{ id: string; title: string }[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState<ClientFormData>({ name: '', company: null, email: null })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [editingClientId, setEditingClientId] = useState<string | null>(null)

  // Instâncias
  const [showInstanceForm, setShowInstanceForm] = useState(false)
  const [instanceForm, setInstanceForm] = useState<InstanceFormData>(emptyInstanceForm)
  const [savingInstance, setSavingInstance] = useState(false)
  const [instanceError, setInstanceError] = useState('')
  const [editingInstance, setEditingInstance] = useState<ProjectInstance | null>(null)
  const [deletingInstanceId, setDeletingInstanceId] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([getClients(), getAllInstancesWithDetails(), getProjects()])
      .then(([clientsData, instancesData, projectsData]) => {
        setClients(clientsData)
        setInstances(instancesData)
        setProjects(projectsData)
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Erro ao carregar dados.'))
      .finally(() => setLoading(false))
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.name.trim()) { setError('Nome é obrigatório.'); return }
    setSaving(true); setError('')
    try {
      const client = await createClient({ name: form.name, company: form.company || null, email: form.email || null })
      setClients((prev) => [client, ...prev])
      setForm({ name: '', company: null, email: null })
      setShowForm(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar cliente.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(e: React.MouseEvent, id: string, name: string) {
    e.stopPropagation()
    if (!confirm(`Excluir o cliente "${name}"? Esta ação não pode ser desfeita.`)) return
    setDeletingId(id)
    try {
      await deleteClient(id)
      setClients((prev) => prev.filter((c) => c.id !== id))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir cliente.')
    } finally {
      setDeletingId(null)
    }
  }

  function handleModalClose(updated?: Client) {
    if (updated) {
      setClients((prev) => prev.map((c) => c.id === updated.id ? updated : c))
    }
    setEditingClientId(null)
  }

  function handleDeleted(id: string) {
    setClients((prev) => prev.filter((c) => c.id !== id))
    setEditingClientId(null)
  }

  async function handleInstanceSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!instanceForm.project_id || !instanceForm.client_id) { setInstanceError('Projeto e cliente são obrigatórios.'); return }
    setSavingInstance(true); setInstanceError('')
    try {
      const created = await createInstance(instanceForm)
      // Refetch para ter os dados completos com joins
      const updated = await getAllInstancesWithDetails()
      setInstances(updated)
      setInstanceForm(emptyInstanceForm())
      setShowInstanceForm(false)
    } catch (err) {
      setInstanceError(err instanceof Error ? err.message : 'Erro ao criar instância.')
    } finally {
      setSavingInstance(false)
    }
  }

  function handleInstanceModalClose(updated?: ProjectInstance) {
    if (updated) setInstances((prev) => prev.map((i) => i.id === updated.id ? updated : i))
    setEditingInstance(null)
  }

  function handleInstanceDeleted(id: string) {
    setInstances((prev) => prev.filter((i) => i.id !== id))
    setEditingInstance(null)
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, color: '#1a1a1a' }}>Clientes</h1>
        <button
          onClick={() => { setShowForm((v) => !v); setError('') }}
          style={{ background: '#95c13d', color: 'white', padding: '8px 16px', borderRadius: 6, border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: 14 }}
        >
          {showForm ? '✕ Cancelar' : '+ Novo Cliente'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} style={{ background: 'white', borderRadius: 8, border: '1px solid #e0e0e0', padding: 20, marginBottom: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h2 style={{ fontSize: 15, fontWeight: 700, color: '#1a1a1a', margin: 0 }}>Novo Cliente</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14 }}>
            <div>
              <label style={labelStyle}>Nome *</label>
              <input style={inputStyle} value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} required />
            </div>
            <div>
              <label style={labelStyle}>Empresa</label>
              <input style={inputStyle} value={form.company ?? ''} onChange={(e) => setForm((p) => ({ ...p, company: e.target.value || null }))} />
            </div>
            <div>
              <label style={labelStyle}>Email</label>
              <input type="email" style={inputStyle} value={form.email ?? ''} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value || null }))} />
            </div>
          </div>
          {error && <p style={{ color: '#e53e3e', fontSize: 13 }}>{error}</p>}
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" disabled={saving} style={{ padding: '8px 20px', borderRadius: 6, border: 'none', background: saving ? '#aaa' : '#95c13d', color: 'white', cursor: saving ? 'default' : 'pointer', fontWeight: 600, fontSize: 14 }}>
              {saving ? 'Criando...' : 'Criar Cliente'}
            </button>
          </div>
        </form>
      )}

      {error && !showForm && <p style={{ color: '#e53e3e', marginBottom: 16 }}>{error}</p>}

      {loading ? (
        <p style={{ color: '#555' }}>Carregando...</p>
      ) : (
        <div style={{ background: 'white', borderRadius: 8, border: '1px solid #e0e0e0', overflow: 'hidden', overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead>
              <tr style={{ background: '#f8f9fa', borderBottom: '1px solid #e0e0e0' }}>
                <th style={{ padding: '10px 16px', textAlign: 'left', color: '#555', fontWeight: 600 }}>Nome</th>
                <th style={{ padding: '10px 16px', textAlign: 'left', color: '#555', fontWeight: 600 }}>Empresa</th>
                <th style={{ padding: '10px 16px', textAlign: 'left', color: '#555', fontWeight: 600 }}>Email</th>
                <th style={{ padding: '10px 16px', textAlign: 'left', color: '#555', fontWeight: 600 }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {clients.length === 0 && (
                <tr>
                  <td colSpan={4} style={{ padding: '20px 16px', color: '#888', textAlign: 'center' }}>Nenhum cliente cadastrado.</td>
                </tr>
              )}
              {clients.map((c) => (
                <tr
                  key={c.id}
                  onClick={() => setEditingClientId(c.id)}
                  style={{ borderBottom: '1px solid #f0f0f0', cursor: 'pointer' }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = '#fafafa')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                >
                  <td style={{ padding: '12px 16px', fontWeight: 500, color: '#1a1a1a' }}>{c.name}</td>
                  <td style={{ padding: '12px 16px', color: '#555' }}>{c.company ?? '—'}</td>
                  <td style={{ padding: '12px 16px', color: '#555' }}>{c.email ?? '—'}</td>
                  <td style={{ padding: '12px 16px' }}>
                    <button
                      onClick={(e) => handleDelete(e, c.id, c.name)}
                      disabled={deletingId === c.id}
                      style={{ background: 'none', border: 'none', cursor: deletingId === c.id ? 'default' : 'pointer', opacity: deletingId === c.id ? 0.4 : 1, padding: 4, display: 'flex', alignItems: 'center' }}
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

      {/* ─── Instâncias de projetos ─────────────────────────────────────── */}
      <div style={{ marginTop: 40 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2 style={{ fontSize: 18, fontWeight: 700, color: '#1a1a1a', margin: 0 }}>Projetos em Acompanhamento</h2>
          {!loading && (
            <button
              onClick={() => { setShowInstanceForm((v) => !v); setInstanceError('') }}
              style={{ background: '#95c13d', color: 'white', padding: '8px 16px', borderRadius: 6, border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: 14 }}
            >
              {showInstanceForm ? '✕ Cancelar' : '+ Nova Instância'}
            </button>
          )}
        </div>

        {showInstanceForm && (
          <form onSubmit={handleInstanceSubmit} style={{ background: 'white', borderRadius: 8, border: '1px solid #e0e0e0', padding: 20, marginBottom: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h3 style={{ fontSize: 14, fontWeight: 700, color: '#1a1a1a', margin: 0 }}>Nova Instância</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
              <div>
                <label style={labelStyle}>Projeto *</label>
                <select style={inputStyle} value={instanceForm.project_id} onChange={(e) => setInstanceForm((p) => ({ ...p, project_id: e.target.value }))}>
                  <option value="">Selecionar...</option>
                  {projects.map((proj) => <option key={proj.id} value={proj.id}>{proj.title}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Cliente *</label>
                <select style={inputStyle} value={instanceForm.client_id} onChange={(e) => setInstanceForm((p) => ({ ...p, client_id: e.target.value }))}>
                  <option value="">Selecionar...</option>
                  {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Patrocinador</label>
                <input style={inputStyle} value={instanceForm.sponsor_name ?? ''} onChange={(e) => setInstanceForm((p) => ({ ...p, sponsor_name: e.target.value || null }))} />
              </div>
              <div>
                <label style={labelStyle}>Status</label>
                <select style={inputStyle} value={instanceForm.status} onChange={(e) => setInstanceForm((p) => ({ ...p, status: e.target.value as InstanceFormData['status'] }))}>
                  <option value="planned">Planejado</option>
                  <option value="running">Em andamento</option>
                  <option value="completed">Concluído</option>
                </select>
              </div>
              <div>
                <label style={labelStyle}>Data início</label>
                <input type="date" style={inputStyle} value={instanceForm.start_date ?? ''} onChange={(e) => setInstanceForm((p) => ({ ...p, start_date: e.target.value || null }))} />
              </div>
              <div>
                <label style={labelStyle}>Data fim</label>
                <input type="date" style={inputStyle} value={instanceForm.end_date ?? ''} onChange={(e) => setInstanceForm((p) => ({ ...p, end_date: e.target.value || null }))} />
              </div>
            </div>
            {instanceError && <p style={{ color: '#e53e3e', fontSize: 13, margin: 0 }}>{instanceError}</p>}
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="submit" disabled={savingInstance} style={{ padding: '8px 20px', borderRadius: 6, border: 'none', background: savingInstance ? '#aaa' : '#95c13d', color: 'white', cursor: savingInstance ? 'default' : 'pointer', fontWeight: 600, fontSize: 14 }}>
                {savingInstance ? 'Criando...' : 'Criar Instância'}
              </button>
            </div>
          </form>
        )}

        {loading ? null : instances.length === 0 ? (
          <p style={{ color: '#888', fontSize: 14 }}>Nenhuma instância de projeto cadastrada.</p>
        ) : (
          <div style={{ background: 'white', borderRadius: 8, border: '1px solid #e0e0e0', overflow: 'hidden', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
              <thead>
                <tr style={{ background: '#f8f9fa', borderBottom: '1px solid #e0e0e0' }}>
                  <th style={{ padding: '10px 16px', textAlign: 'left', color: '#555', fontWeight: 600 }}>Projeto</th>
                  <th style={{ padding: '10px 16px', textAlign: 'left', color: '#555', fontWeight: 600 }}>Cliente</th>
                  <th style={{ padding: '10px 16px', textAlign: 'left', color: '#555', fontWeight: 600 }}>Patrocinador</th>
                  <th style={{ padding: '10px 16px', textAlign: 'left', color: '#555', fontWeight: 600 }}>Status</th>
                  <th style={{ padding: '10px 16px', textAlign: 'left', color: '#555', fontWeight: 600 }}>Início</th>
                  <th style={{ padding: '10px 16px', textAlign: 'left', color: '#555', fontWeight: 600 }}>Fim</th>
                  <th style={{ padding: '10px 16px', textAlign: 'left', color: '#555', fontWeight: 600 }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {instances.map((inst) => {
                  const st = STATUS_COLOR[inst.status] ?? STATUS_COLOR.planned
                  return (
                    <tr key={inst.id} style={{ borderBottom: '1px solid #f0f0f0' }}>
                      <td style={{ padding: '12px 16px', fontWeight: 500, color: '#1a1a1a' }}>{inst.project?.title ?? '—'}</td>
                      <td style={{ padding: '12px 16px', color: '#555' }}>{inst.client?.name ?? '—'}</td>
                      <td style={{ padding: '12px 16px', color: '#555' }}>{inst.sponsor_name ?? '—'}</td>
                      <td style={{ padding: '12px 16px' }}>
                        <span style={{ fontSize: 12, fontWeight: 600, padding: '2px 8px', borderRadius: 99, backgroundColor: st.bg, color: st.color }}>
                          {STATUS_LABEL[inst.status] ?? inst.status}
                        </span>
                      </td>
                      <td style={{ padding: '12px 16px', color: '#555' }}>
                        {inst.start_date ? new Date(inst.start_date).toLocaleDateString('pt-BR') : '—'}
                      </td>
                      <td style={{ padding: '12px 16px', color: '#555' }}>
                        {inst.end_date ? new Date(inst.end_date).toLocaleDateString('pt-BR') : '—'}
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                          <button
                            onClick={() => setEditingInstance(inst)}
                            title="Editar"
                            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, fontSize: 15 }}
                          >✏️</button>
                          <button
                            onClick={() => router.push(`/admin/projects/${inst.project_id}/presentations?instance=${inst.id}`)}
                            title="Gerenciar apresentações"
                            style={{ padding: '3px 10px', borderRadius: 5, border: '1px solid #e0e0e0', background: 'white', cursor: 'pointer', fontSize: 12, fontWeight: 600, color: '#555', whiteSpace: 'nowrap' }}
                          >Apresentações →</button>
                          <button
                            onClick={async (e) => {
                              e.stopPropagation()
                              if (!confirm('Excluir esta instância?')) return
                              setDeletingInstanceId(inst.id)
                              try { await deleteInstance(inst.id); setInstances((prev) => prev.filter((i) => i.id !== inst.id)) }
                              catch { /* silently fail */ }
                              finally { setDeletingInstanceId(null) }
                            }}
                            disabled={deletingInstanceId === inst.id}
                            title="Excluir"
                            style={{ background: 'none', border: 'none', cursor: deletingInstanceId === inst.id ? 'default' : 'pointer', opacity: deletingInstanceId === inst.id ? 0.4 : 1, padding: 4, display: 'flex', alignItems: 'center' }}
                          ><TrashIcon /></button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editingClientId && (
        <ClientEditModal
          clientId={editingClientId}
          onClose={handleModalClose}
          onDeleted={handleDeleted}
        />
      )}

      {editingInstance && (
        <InstanceEditModal
          instance={editingInstance}
          onClose={handleInstanceModalClose}
          onDeleted={handleInstanceDeleted}
        />
      )}
    </div>
  )
}
