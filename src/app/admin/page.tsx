'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import Link from 'next/link'

export default function AdminPage() {
  const [counts, setCounts] = useState({ projects: 0, instances: 0, clients: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchCounts() {
      try {
        const [p, i, c] = await Promise.all([
          supabase.from('projects').select('id', { count: 'exact', head: true }),
          supabase.from('project_instances').select('id', { count: 'exact', head: true }),
          supabase.from('clients').select('id', { count: 'exact', head: true }),
        ])
        setCounts({
          projects: p.count ?? 0,
          instances: i.count ?? 0,
          clients: c.count ?? 0,
        })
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
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
        {card(counts.projects, 'Projetos', '/admin/projects')}
        {card(counts.instances, 'Instâncias', '/admin/projects')}
        {card(counts.clients, 'Clientes', '/admin/clients')}
      </div>
    </div>
  )
}
