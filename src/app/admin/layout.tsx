'use client'

import { useState } from 'react'
import AdminSidebar from '@/components/admin/AdminSidebar'
import { useIsMobile } from '@/hooks/useIsMobile'

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const isMobile = useIsMobile()

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      {/* Overlay escuro ao abrir drawer no mobile */}
      {isMobile && sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            zIndex: 40,
          }}
        />
      )}

      {/* Sidebar: drawer fixo no mobile, estático no desktop */}
      <div
        style={
          isMobile
            ? {
                position: 'fixed',
                top: 0,
                left: 0,
                bottom: 0,
                zIndex: 50,
                transform: sidebarOpen ? 'translateX(0)' : 'translateX(-100%)',
                transition: 'transform 0.25s ease',
              }
            : {
                position: 'sticky',
                top: 0,
                height: '100vh',
                flexShrink: 0,
                overflowY: 'auto',
              }
        }
      >
        <AdminSidebar onClose={() => setSidebarOpen(false)} isMobile={isMobile} />
      </div>

      {/* Área principal */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        {/* Topbar apenas no mobile */}
        {isMobile && (
          <div
            style={{
              height: 52,
              background: '#111',
              borderBottom: '1px solid #222',
              display: 'flex',
              alignItems: 'center',
              padding: '0 16px',
              position: 'sticky',
              top: 0,
              zIndex: 30,
              flexShrink: 0,
            }}
          >
            <button
              onClick={() => setSidebarOpen(true)}
              style={{
                background: 'none',
                border: 'none',
                color: 'white',
                fontSize: 22,
                cursor: 'pointer',
                padding: '4px 8px 4px 0',
                lineHeight: 1,
              }}
              aria-label="Abrir menu"
            >
              ☰
            </button>
            <span style={{ color: '#fff', fontWeight: 600, fontSize: 14 }}>Painel Admin</span>
          </div>
        )}

        <main
          style={{
            flex: 1,
            background: '#f8f9fa',
            padding: isMobile ? 16 : 24,
            overflowY: 'auto',
          }}
        >
          {children}
        </main>
      </div>
    </div>
  )
}
