'use client'

import { useEffect, useState } from 'react'
import { getAdminCounts } from '@/services/admin'
import Link from 'next/link'
import { useIsMobile } from '@/hooks/useIsMobile'

export default function AdminPage() {
  const [counts, setCounts] = useState({ projects: 0, instances: 0, clients: 0 })
  const [loading, setLoading] = useState(true)
  const isMobile = useIsMobile()

  useEffect(() => {
    async function fetchCounts() {
      try {
        const counts = await getAdminCounts()
        setCounts(counts)
      } finally {
        setLoading(false)
      }
    }
    fetchCounts()
  }, [])

  const card = (value: number, label: string, href: string) => (
    <Link href={href} style={{ textDecoration: 'none' }}>
      <div style={{ background: 'white', borderRadius: 8, padding: 24, border: '1px solid #e0e0e0', cursor: 'pointer' }}>
        <div style={{ fontSize: 36, fontWeight: 700, color: '#95c13d' }}>{loading ? '—' : value}</div>
        <div style={{ color: '#555', marginTop: 4, fontSize: 14 }}>{label}</div>
      </div>
    </Link>
  )

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, color: '#1a1a1a', marginBottom: 24 }}>Dashboard</h1>
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, 1fr)', gap: 16 }}>
        {card(counts.projects, 'Projetos', '/admin/projects')}
        {card(counts.instances, 'Instâncias', '/admin/instances')}
        {card(counts.clients, 'Clientes', '/admin/clients')}
      </div>
    </div>
  )
}
