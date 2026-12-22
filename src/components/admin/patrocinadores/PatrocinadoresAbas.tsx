'use client'

import Link from 'next/link'
import { useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import { CHAVE_FILTROS_LISTA } from '@/utils/rouanet-url'
import EmpresasTab from './EmpresasTab'
import PanoramaTab from './PanoramaTab'
import OportunidadesTab from './OportunidadesTab'

const ABAS = [
  { id: '', rotulo: 'Empresas' },
  { id: 'panorama', rotulo: 'Panorama' },
  { id: 'oportunidades', rotulo: 'Oportunidades' },
] as const

export default function PatrocinadoresAbas() {
  const sp = useSearchParams()
  const pedida = sp.get('aba') ?? ''
  const ativa = ABAS.some((a) => a.id === pedida) ? pedida : ''

  // o "voltar" da ficha devolve para a aba e os filtros de onde a pessoa saiu
  useEffect(() => { window.sessionStorage.setItem(CHAVE_FILTROS_LISTA, sp.toString()) }, [sp])

  return (
    <>
      <nav aria-label="Seções" style={{ display: 'flex', gap: 4, borderBottom: '1px solid #e0e0e0', marginBottom: 20, overflowX: 'auto' }}>
        {ABAS.map((a) => (
          <Link
            key={a.id}
            href={a.id ? `/admin/patrocinadores?aba=${a.id}` : '/admin/patrocinadores'}
            aria-current={ativa === a.id ? 'page' : undefined}
            style={{
              padding: '10px 16px', fontSize: 14, fontWeight: 600, textDecoration: 'none', whiteSpace: 'nowrap',
              color: ativa === a.id ? '#1a1a1a' : '#777',
              borderBottom: ativa === a.id ? '3px solid #95c13d' : '3px solid transparent',
            }}
          >
            {a.rotulo}
          </Link>
        ))}
      </nav>
      {ativa === '' && <EmpresasTab />}
      {ativa === 'panorama' && <PanoramaTab />}
      {ativa === 'oportunidades' && <OportunidadesTab />}
    </>
  )
}
