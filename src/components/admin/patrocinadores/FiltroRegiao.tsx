'use client'

import { useEffect, useState } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'
import { getRouanetFilterOptions } from '@/app/actions/rouanet'
import type { RouanetFilterOptions } from '@/types'

const campo: React.CSSProperties = { width: '100%', padding: '8px 10px', border: '1px solid #ddd', borderRadius: 6, fontSize: 14, boxSizing: 'border-box', background: 'white', color: '#1a1a1a' }
const rotulo: React.CSSProperties = { display: 'block', fontSize: 12, color: '#666', marginBottom: 4, fontWeight: 500 }

/** Filtro de UF e macro-segmento das abas Panorama e Oportunidades, guardado na URL. */
export function useRegiao() {
  const sp = useSearchParams()
  const pathname = usePathname()
  const uf = sp.get('uf') ?? ''
  const macro = sp.get('macro') ?? ''
  const mudar = (parcial: Record<string, string>) => {
    const novo = new URLSearchParams(window.location.search)
    for (const [k, v] of Object.entries(parcial)) { if (v) novo.set(k, v); else novo.delete(k) }
    window.history.replaceState(null, '', `${pathname}?${novo.toString()}`)
  }
  return { uf, macro, mudar, sp }
}

export default function FiltroRegiao({ uf, macro, mudar, children }: {
  uf: string; macro: string; mudar: (p: Record<string, string>) => void; children?: React.ReactNode
}) {
  const [opcoes, setOpcoes] = useState<RouanetFilterOptions | null>(null)
  useEffect(() => { getRouanetFilterOptions().then((r) => { if (!('error' in r)) setOpcoes(r) }) }, [])

  return (
    <div style={{ background: 'white', border: '1px solid #e0e0e0', borderRadius: 8, padding: 16, marginBottom: 16, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
      {children}
      <div style={{ minWidth: 160, flex: '1 1 160px', maxWidth: 260 }}>
        <label style={rotulo} htmlFor="reg-uf">UF</label>
        <select id="reg-uf" style={campo} value={uf} onChange={(e) => mudar({ uf: e.target.value })}>
          <option value="">Todas</option>
          {(opcoes?.ufs ?? (uf ? [{ uf, cidades: [] }] : [])).map((u) => <option key={u.uf} value={u.uf}>{u.uf}</option>)}
        </select>
      </div>
      <div style={{ minWidth: 200, flex: '1 1 200px', maxWidth: 320 }}>
        <label style={rotulo} htmlFor="reg-macro">Macro-segmento</label>
        <select id="reg-macro" style={campo} value={macro} onChange={(e) => mudar({ macro: e.target.value })}>
          <option value="">Todos</option>
          {(opcoes?.macros ?? (macro ? [{ macro, segmentos: [] }] : [])).map((m) => <option key={m.macro} value={m.macro}>{m.macro}</option>)}
        </select>
      </div>
    </div>
  )
}
