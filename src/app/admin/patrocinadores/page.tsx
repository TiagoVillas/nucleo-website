import { Suspense } from 'react'
import { ROUANET_PARCIAL } from '@/utils/rouanet-anos'
import PatrocinadoresAbas from '@/components/admin/patrocinadores/PatrocinadoresAbas'

export default function PatrocinadoresPage() {
  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 700, color: '#1a1a1a', marginBottom: 4 }}>
        Patrocinadores da Lei Rouanet
      </h1>
      <p style={{ fontSize: 13, color: '#777', marginBottom: 16 }}>
        {ROUANET_PARCIAL ? `Base de 2024 a 2026 (2026 parcial até ${ROUANET_PARCIAL.ate})` : 'Base de 2024 a 2026'} · fonte: MinC/Salic e Receita Federal
      </p>
      {/* useSearchParams exige Suspense no App Router */}
      <Suspense fallback={<p style={{ color: '#777', fontSize: 14 }}>Carregando…</p>}>
        <PatrocinadoresAbas />
      </Suspense>
    </div>
  )
}
