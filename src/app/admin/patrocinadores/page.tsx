import { Suspense } from 'react'
import EmpresasTab from '@/components/admin/patrocinadores/EmpresasTab'

const aba = (ativa: boolean): React.CSSProperties => ({
  padding: '10px 16px',
  fontSize: 14,
  fontWeight: 600,
  color: ativa ? '#1a1a1a' : '#aaa',
  borderBottom: ativa ? '3px solid #95c13d' : '3px solid transparent',
  whiteSpace: 'nowrap',
})

export default function PatrocinadoresPage() {
  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, color: '#1a1a1a', marginBottom: 4 }}>
        Patrocinadores da Lei Rouanet
      </h1>
      <p style={{ fontSize: 13, color: '#777', marginBottom: 16 }}>
        Base de 2025 · fonte: MinC/Salic e Receita Federal
      </p>

      <div style={{ display: 'flex', gap: 4, borderBottom: '1px solid #e0e0e0', marginBottom: 20, overflowX: 'auto' }}>
        <span style={aba(true)}>Empresas</span>
        <span style={aba(false)} title="Em breve">Panorama · em breve</span>
        <span style={aba(false)} title="Em breve">Oportunidades · em breve</span>
      </div>

      {/* useSearchParams exige Suspense no App Router */}
      <Suspense fallback={<p style={{ color: '#777', fontSize: 14 }}>Carregando…</p>}>
        <EmpresasTab />
      </Suspense>
    </div>
  )
}
