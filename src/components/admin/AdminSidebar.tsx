'use client'

import Link from 'next/link'
import Image from 'next/image'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase-browser'

type Props = {
  onClose: () => void
  isMobile: boolean
}

export default function AdminSidebar({ onClose, isMobile }: Props) {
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
        height: '100%',
        minHeight: '100vh',
        flexShrink: 0,
        borderRight: '1px solid #222',
      }}
    >
      {/* Logo + botão fechar no mobile */}
      <div style={{ padding: '28px 24px 20px', borderBottom: '1px solid #222', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <Link href="/" style={{ display: 'inline-block' }}>
            <Image
              src="/nucleo_logo.webp"
              alt="Núcleo Cultural"
              width={110}
              height={36}
              style={{ objectFit: 'contain', filter: 'brightness(0) invert(1)' }}
            />
          </Link>
          <div style={{ marginTop: 6, fontSize: 11, color: '#555', letterSpacing: 1, textTransform: 'uppercase' }}>
            Painel Admin
          </div>
        </div>
        {isMobile && (
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', color: '#888', fontSize: 20, cursor: 'pointer', padding: 4, lineHeight: 1 }}
            aria-label="Fechar menu"
          >
            ✕
          </button>
        )}
      </div>

      {/* Nav */}
      <nav style={{ padding: '16px 12px', display: 'flex', flexDirection: 'column', gap: 4, flex: 1 }}>
        <NavItem href="/admin" active={pathname === '/admin'} icon="▤" onClick={isMobile ? onClose : () => {}}>
          Dashboard
        </NavItem>
        <NavItem href="/admin/projects" active={isActive('/admin/projects')} icon="📁" onClick={isMobile ? onClose : () => {}}>
          Projetos
        </NavItem>
        <NavItem href="/admin/categories" active={isActive('/admin/categories')} icon="🏷️" onClick={isMobile ? onClose : () => {}}>
          Categorias
        </NavItem>
        <NavItem href="/admin/clients" active={isActive('/admin/clients')} icon="👥" onClick={isMobile ? onClose : () => {}}>
          Clientes
        </NavItem>
        <NavItem href="/admin/instances" active={isActive('/admin/instances')} icon="🔗" onClick={isMobile ? onClose : () => {}}>
          Instâncias
        </NavItem>
        <NavItem href="/admin/patrocinadores" active={isActive('/admin/patrocinadores')} icon="🎯" onClick={isMobile ? onClose : () => {}}>
          Patrocinadores
        </NavItem>
        <NavItem href="/admin/editais" active={isActive('/admin/editais')} icon="📋" onClick={isMobile ? onClose : () => {}}>
          Editais
        </NavItem>
        <NavItem href="/admin/admins" active={isActive('/admin/admins')} icon="🔑" onClick={isMobile ? onClose : () => {}}>
          Admins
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
  onClick,
  children,
}: {
  href: string
  active: boolean
  icon: string
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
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
