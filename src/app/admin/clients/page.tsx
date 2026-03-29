'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getClients, createClient } from '@/services/admin'
import { useIsMobile } from '@/hooks/useIsMobile'
import type { Client } from '@/types'
import type { ClientFormData } from '@/services/admin'

export default function AdminClientsPage() {
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState<ClientFormData>({ name: '', company: null, email: null })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const isMobile = useIsMobile()
  const router = useRouter()

  useEffect(() => {
    getClients()
      .then((data) => setClients(data))
      .catch((err) => setError(err instanceof Error ? err.message : 'Erro ao carregar clientes.'))
      .finally(() => setLoading(false))
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.name.trim()) { setError('Nome é obrigatório.'); return }
    setSaving(true)
    setError('')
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

  const inputStyle: React.CSSProperties = { width: '100%', padding: '8px 12px', border: '1px solid #ddd', borderRadius: 6, fontSize: 14, boxSizing: 'border-box' }
  const labelStyle: React.CSSProperties = { display: 'block', fontSize: 13, color: '#555', marginBottom: 4, fontWeight: 500 }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, color: '#1a1a1a' }}>Clientes</h1>
        <button onClick={() => { setShowForm((v) => !v); setError('') }} style={{ background: '#95c13d', color: 'white', padding: '8px 16px', borderRadius: 6, border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: 14 }}>
          {showForm ? '✕ Cancelar' : '+ Novo Cliente'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} style={{ background: 'white', borderRadius: 8, border: '1px solid #e0e0e0', padding: 20, marginBottom: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h2 style={{ fontSize: 15, fontWeight: 700, color: '#1a1a1a', margin: 0 }}>Novo Cliente</h2>
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr 1fr', gap: 14 }}>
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
                <tr key={c.id} style={{ borderBottom: '1px solid #f0f0f0' }}>
                  <td style={{ padding: '12px 16px', fontWeight: 500, color: '#1a1a1a' }}>{c.name}</td>
                  <td style={{ padding: '12px 16px', color: '#555' }}>{c.company ?? '—'}</td>
                  <td style={{ padding: '12px 16px', color: '#555' }}>{c.email ?? '—'}</td>
                  <td style={{ padding: '12px 16px' }}>
                    <button
                      onClick={() => router.push(`/admin/clients/${c.id}`)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#555', fontSize: 16 }}
                      title="Editar cliente"
                    >
                      ✏️
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
