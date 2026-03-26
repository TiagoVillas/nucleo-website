'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

export default function AdminSidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const [email, setEmail] = useState('')

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user?.email) setEmail(user.email)
    })
  }, [])

  async function handleLogout() {
    try {
      await supabase.auth.signOut()
    } catch {
      // signOut failed — proceed to redirect anyway to clear client state
    }
    router.push('/login')
  }

  const linkStyle = (path: string): React.CSSProperties => ({
    padding: '6px 10px',
    borderRadius: 4,
    background: pathname === path || pathname.startsWith(path + '/') ? '#333' : 'transparent',
    color: pathname === path || pathname.startsWith(path + '/') ? 'white' : '#ccc',
    textDecoration: 'none',
    display: 'flex',
    gap: 6,
    fontSize: 14,
  })

  return (
    <aside aria-label="Navegação administrativa" style={{
      width: 180,
      background: '#1a1a1a',
      color: '#ccc',
      padding: '16px 12px',
      display: 'flex',
      flexDirection: 'column',
      gap: 4,
      minHeight: '100vh',
      flexShrink: 0,
    }}>
      <div style={{ color: '#95c13d', fontWeight: 700, fontSize: 14, marginBottom: 16, letterSpacing: 0.5 }}>
        ⬡ Núcleo Admin
      </div>

      <nav>
        <Link href="/admin/projects" style={linkStyle('/admin/projects')}>
          📁 Projetos
        </Link>
        <Link href="/admin/clients" style={linkStyle('/admin/clients')}>
          👥 Clientes
        </Link>
      </nav>

      <div style={{ marginTop: 'auto', borderTop: '1px solid #333', paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 4 }}>
        <span style={{ color: '#888', fontSize: 11, padding: '4px 10px', wordBreak: 'break-all' }}>
          {email}
        </span>
        <button
          type="button"
          onClick={handleLogout}
          style={{ padding: '6px 10px', color: '#888', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', fontSize: 14 }}
        >
          ← Sair
        </button>
      </div>
    </aside>
  )
}
