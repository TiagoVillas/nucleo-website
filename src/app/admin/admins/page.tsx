'use client'

import { useEffect, useState, useTransition } from 'react'
import { getAdmins, addAdmin } from '@/app/actions/client-users'

type AdminInfo = { id: string; userId: string; email: string }

export default function AdminAdminsPage() {
  const [admins, setAdmins] = useState<AdminInfo[]>([])
  const [loading, setLoading] = useState(true)
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [isPending, startTransition] = useTransition()

  useEffect(() => {
    getAdmins().then((data) => {
      setAdmins(data)
      setLoading(false)
    })
  }, [])

  function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    if (!email.trim()) { setError('Informe um e-mail.'); return }
    setError('')
    setSuccess('')
    startTransition(async () => {
      const result = await addAdmin(email.trim())
      if ('error' in result) {
        setError(result.error)
      } else {
        setSuccess(`${email.trim()} agora é admin.`)
        setEmail('')
        const updated = await getAdmins()
        setAdmins(updated)
      }
    })
  }

  const inputStyle: React.CSSProperties = {
    padding: '8px 12px', border: '1px solid #ddd', borderRadius: 6,
    fontSize: 14, outline: 'none', background: 'white',
  }

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, color: '#1a1a1a', marginBottom: 4 }}>Admins</h1>
        <p style={{ fontSize: 13, color: '#888' }}>Gerencie quem tem acesso ao painel administrativo.</p>
      </div>

      {/* Formulário para adicionar admin */}
      <div style={{ background: 'white', borderRadius: 8, border: '1px solid #e0e0e0', padding: 20, marginBottom: 24 }}>
        <h2 style={{ fontSize: 15, fontWeight: 700, color: '#1a1a1a', marginBottom: 14 }}>Adicionar admin</h2>
        <form onSubmit={handleAdd} style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <input
            type="email"
            placeholder="email@exemplo.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={{ ...inputStyle, flex: '1 1 240px' }}
          />
          <button
            type="submit"
            disabled={isPending}
            style={{
              padding: '8px 20px', borderRadius: 6, border: 'none',
              background: isPending ? '#aaa' : '#95c13d', color: 'white',
              cursor: isPending ? 'default' : 'pointer', fontWeight: 600, fontSize: 14,
            }}
          >
            {isPending ? 'Adicionando...' : 'Adicionar'}
          </button>
        </form>
        {error && <p style={{ color: '#e53e3e', fontSize: 13, marginTop: 10 }}>{error}</p>}
        {success && <p style={{ color: '#7aa832', fontSize: 13, marginTop: 10 }}>{success}</p>}
        <p style={{ fontSize: 12, color: '#aaa', marginTop: 10 }}>
          O usuário precisa ter uma conta criada em <strong>/login</strong> antes de ser promovido a admin.
        </p>
      </div>

      {/* Lista de admins */}
      <div style={{ background: 'white', borderRadius: 8, border: '1px solid #e0e0e0', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
          <thead>
            <tr style={{ background: '#f8f9fa', borderBottom: '1px solid #e0e0e0' }}>
              <th style={{ padding: '10px 16px', textAlign: 'left', color: '#555', fontWeight: 600 }}>#</th>
              <th style={{ padding: '10px 16px', textAlign: 'left', color: '#555', fontWeight: 600 }}>E-mail</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={2} style={{ padding: '20px 16px', color: '#888', textAlign: 'center' }}>Carregando...</td>
              </tr>
            )}
            {!loading && admins.length === 0 && (
              <tr>
                <td colSpan={2} style={{ padding: '20px 16px', color: '#888', textAlign: 'center' }}>Nenhum admin cadastrado.</td>
              </tr>
            )}
            {admins.map((admin, idx) => (
              <tr key={admin.id} style={{ borderBottom: '1px solid #f0f0f0' }}>
                <td style={{ padding: '12px 16px', color: '#aaa', fontSize: 13 }}>{idx + 1}</td>
                <td style={{ padding: '12px 16px', color: '#1a1a1a', fontWeight: 500 }}>{admin.email}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
