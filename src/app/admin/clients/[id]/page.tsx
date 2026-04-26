'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { getClientById, updateClient, deleteClient, getClientUsers } from '@/services/admin'
import { linkClientUser, getClientUserEmails, unlinkClientUser } from '@/app/actions/client-users'
import { useIsMobile } from '@/hooks/useIsMobile'
import AccessTokenSection from '@/components/admin/AccessTokenSection'
import type { Client, ClientUser } from '@/types'
import type { ClientFormData } from '@/services/admin'

export default function ClientDetailPage() {
  const params = useParams()
  const router = useRouter()
  const clientId = params.id as string
  const isMobile = useIsMobile()

  const [client, setClient] = useState<Client | null>(null)
  const [clientUsers, setClientUsers] = useState<ClientUser[]>([])
  const [userEmails, setUserEmails] = useState<Record<string, string>>({})
  const [loadingPage, setLoadingPage] = useState(true)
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
        const [c, users] = await Promise.all([
          getClientById(clientId),
          getClientUsers(clientId),
        ])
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
        setLoadingPage(false)
      }
    }
    load()
  }, [clientId])

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!form.name.trim()) { setSaveError('Nome é obrigatório.'); return }
    setSaving(true)
    setSaveError('')
    setSaveSuccess('')
    try {
      await updateClient(clientId, { name: form.name, company: form.company || null, email: form.email || null })
      setSaveSuccess('Cliente salvo com sucesso!')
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
      router.push('/admin/clients')
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Erro ao excluir cliente.')
    }
  }

  async function handleLink(e: React.FormEvent) {
    e.preventDefault()
    if (!linkEmail.trim()) return
    setLinking(true)
    setLinkError('')
    setLinkSuccess('')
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

  async function handleUnlink(clientUserId: string) {
    setLinkSuccess('')
    if (!confirm('Desvincular este usuário?')) return
    setUnlinkingId(clientUserId)
    const result = await unlinkClientUser(clientUserId)
    if ('error' in result) {
      setLinkError(result.error)
    } else {
      const removed = clientUsers.find((u) => u.id === clientUserId)
      setClientUsers((prev) => prev.filter((u) => u.id !== clientUserId))
      if (removed) {
        setUserEmails((prev) => {
          const next = { ...prev }
          delete next[removed.user_id]
          return next
        })
      }
    }
    setUnlinkingId(null)
  }

  const inputStyle: React.CSSProperties = {
    width: '100%', padding: '8px 12px', border: '1px solid #ddd',
    borderRadius: 6, fontSize: 14, boxSizing: 'border-box',
  }
  const labelStyle: React.CSSProperties = {
    display: 'block', fontSize: 13, color: '#555', marginBottom: 4, fontWeight: 500,
  }

  if (loadingPage) return <p style={{ color: '#555' }}>Carregando...</p>
  if (loadError) return <p style={{ color: '#e53e3e' }}>{loadError}</p>
  if (!client) return null

  return (
    <div style={{ maxWidth: 640 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <button
          onClick={() => router.push('/admin/clients')}
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#555', fontSize: 20 }}
        >
          ←
        </button>
        <h1 style={{ fontSize: 24, fontWeight: 700, color: '#1a1a1a' }}>{client.name}</h1>
      </div>

      {/* Seção 1: Editar dados */}
      <form
        onSubmit={handleSave}
        style={{ background: 'white', borderRadius: 8, border: '1px solid #e0e0e0', padding: 24, marginBottom: 24, display: 'flex', flexDirection: 'column', gap: 16 }}
      >
        <h2 style={{ fontSize: 16, fontWeight: 700, color: '#1a1a1a', margin: 0 }}>Dados do Cliente</h2>
        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: 16 }}>
          <div>
            <label style={labelStyle}>Nome *</label>
            <input style={inputStyle} value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} required />
          </div>
          <div>
            <label style={labelStyle}>Empresa</label>
            <input style={inputStyle} value={form.company ?? ''} onChange={(e) => setForm((p) => ({ ...p, company: e.target.value || null }))} />
          </div>
          <div style={isMobile ? {} : { gridColumn: '1 / -1' }}>
            <label style={labelStyle}>Email</label>
            <input type="email" style={inputStyle} value={form.email ?? ''} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value || null }))} />
          </div>
        </div>
        {saveError && <p style={{ color: '#e53e3e', fontSize: 13 }}>{saveError}</p>}
        {saveSuccess && <p style={{ color: '#95c13d', fontSize: 13 }}>{saveSuccess}</p>}
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button
            type="submit"
            disabled={saving}
            style={{ padding: '8px 20px', borderRadius: 6, border: 'none', background: saving ? '#aaa' : '#95c13d', color: 'white', cursor: saving ? 'default' : 'pointer', fontWeight: 600, fontSize: 14 }}
          >
            {saving ? 'Salvando...' : 'Salvar'}
          </button>
        </div>
      </form>

      {/* Seção: Link de acompanhamento */}
      <div style={{ background: 'white', borderRadius: 8, border: '1px solid #e0e0e0', padding: 24, marginBottom: 24 }}>
        <AccessTokenSection
          clientId={clientId}
          initialToken={client.access_token}
          onTokenChanged={(t) => setClient((prev) => (prev ? { ...prev, access_token: t } : prev))}
        />
      </div>

      {/* Seção 2: Usuários vinculados */}
      <div style={{ background: 'white', borderRadius: 8, border: '1px solid #e0e0e0', padding: 24, marginBottom: 24 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, color: '#1a1a1a', marginBottom: 16 }}>Usuários com Acesso (opcional)</h2>

        {clientUsers.length === 0 ? (
          <p style={{ color: '#888', fontSize: 14, marginBottom: 16 }}>Nenhum usuário vinculado.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
            {clientUsers.map((cu) => (
              <div
                key={cu.id}
                style={{ background: '#f8f9fa', borderRadius: 6, padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
              >
                <div>
                  <div style={{ fontWeight: 500, fontSize: 14, color: '#1a1a1a' }}>
                    {userEmails[cu.user_id] ?? cu.user_id}
                  </div>
                  <div style={{ fontSize: 12, color: '#888', marginTop: 2 }}>role: {cu.role}</div>
                </div>
                <button
                  onClick={() => handleUnlink(cu.id)}
                  disabled={unlinkingId === cu.id}
                  style={{ background: 'none', border: '1px solid #e0e0e0', borderRadius: 6, padding: '4px 10px', cursor: unlinkingId === cu.id ? 'default' : 'pointer', color: '#e53e3e', fontSize: 12, opacity: unlinkingId === cu.id ? 0.4 : 1 }}
                >
                  Desvincular
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Vincular novo usuário */}
        <form onSubmit={handleLink} style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <input
            type="email"
            placeholder="email@exemplo.com"
            value={linkEmail}
            onChange={(e) => setLinkEmail(e.target.value)}
            style={{ ...inputStyle, flex: 1, minWidth: 200 }}
          />
          <button
            type="submit"
            disabled={linking}
            style={{ padding: '8px 16px', borderRadius: 6, border: 'none', background: linking ? '#aaa' : '#1a1a1a', color: 'white', cursor: linking ? 'default' : 'pointer', fontWeight: 600, fontSize: 14, whiteSpace: 'nowrap' }}
          >
            {linking ? 'Vinculando...' : 'Vincular usuário'}
          </button>
        </form>
        {linkError && <p style={{ color: '#e53e3e', fontSize: 13, marginTop: 8 }}>{linkError}</p>}
        {linkSuccess && <p style={{ color: '#95c13d', fontSize: 13, marginTop: 8 }}>{linkSuccess}</p>}
      </div>

      {/* Seção 3: Zona de perigo */}
      <div style={{ background: 'white', borderRadius: 8, border: '1px solid #fecaca', padding: 24 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, color: '#c53030', marginBottom: 8 }}>Zona de Perigo</h2>
        <p style={{ fontSize: 13, color: '#888', marginBottom: 16 }}>Excluir o cliente remove todos os dados associados permanentemente.</p>
        <button
          onClick={handleDelete}
          style={{ padding: '8px 20px', borderRadius: 6, border: 'none', background: '#e53e3e', color: 'white', cursor: 'pointer', fontWeight: 600, fontSize: 14 }}
        >
          Excluir Cliente
        </button>
      </div>
    </div>
  )
}
