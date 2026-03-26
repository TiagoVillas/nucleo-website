'use client'

import Link from 'next/link'
import Image from 'next/image'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase-browser'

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
      // signOut failed — proceed to redirect anyway
    }
    router.push('/login')
  }

  const isActive = (path: string) =>
    pathname === path || pathname.startsWith(path + '/')

  return (
    <aside
      aria-label="Navegação administrativa"
      style={{
        width: 240,
        background: '#111111',
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100vh',
        flexShrink: 0,
        borderRight: '1px solid #222',
      }}
    >
      {/* Logo */}
      <div style={{ padding: '28px 24px 20px', borderBottom: '1px solid #222' }}>
        <Image
          src="/nucleo_logo.png"
          alt="Núcleo Cultural"
          width={110}
          height={36}
          style={{ objectFit: 'contain', filter: 'brightness(0) invert(1)' }}
        />
        <div style={{ marginTop: 6, fontSize: 11, color: '#555', letterSpacing: 1, textTransform: 'uppercase' }}>
          Painel Admin
        </div>
      </div>

      {/* Nav */}
      <nav style={{ padding: '16px 12px', display: 'flex', flexDirection: 'column', gap: 4, flex: 1 }}>
        <NavItem href="/admin" active={pathname === '/admin'} icon="▤">
          Dashboard
        </NavItem>
        <NavItem href="/admin/projects" active={isActive('/admin/projects')} icon="📁">
          Projetos
        </NavItem>
        <NavItem href="/admin/clients" active={isActive('/admin/clients')} icon="👥">
          Clientes
        </NavItem>
      </nav>

      {/* Footer */}
      <div style={{ padding: '16px 12px', borderTop: '1px solid #222' }}>
        <div style={{ padding: '8px 12px', marginBottom: 4, overflow: 'hidden' }}>
          <div style={{ fontSize: 11, color: '#555', marginBottom: 2 }}>Logado como</div>
          <div style={{ fontSize: 12, color: '#888', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {email}
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          style={{
            width: '100%',
            padding: '8px 12px',
            color: '#888',
            background: 'none',
            border: '1px solid #222',
            borderRadius: 6,
            cursor: 'pointer',
            textAlign: 'left',
            fontSize: 13,
            transition: 'background 0.15s',
          }}
          onMouseEnter={e => (e.currentTarget.style.background = '#1a1a1a')}
          onMouseLeave={e => (e.currentTarget.style.background = 'none')}
        >
          ← Sair
        </button>
      </div>
    </aside>
  )
}

function NavItem({
  href,
  active,
  icon,
  children,
}: {
  href: string
  active: boolean
  icon: string
  children: React.ReactNode
}) {
  return (
    <Link
      href={href}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '9px 12px',
        borderRadius: 6,
        background: active ? '#1e1e1e' : 'transparent',
        color: active ? '#ffffff' : '#999',
        textDecoration: 'none',
        fontSize: 14,
        fontWeight: active ? 600 : 400,
        borderLeft: active ? '2px solid #95c13d' : '2px solid transparent',
        transition: 'background 0.15s, color 0.15s',
      }}
    >
      <span style={{ fontSize: 15 }}>{icon}</span>
      {children}
    </Link>
  )
}
