import { anoEhParcial, ROUANET_ANOS, ROUANET_PARCIAL, type RouanetAno } from '@/utils/rouanet-anos'

/** Escolha do ano da planilha (2025 ou 2026) nas abas Empresas e Panorama. */
export default function SeletorAno({ ano, mudar }: { ano: RouanetAno; mudar: (ano: RouanetAno) => void }) {
  return (
    <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 12 }}>
      <div role="group" aria-label="Ano" style={{ display: 'flex', gap: 6 }}>
        {ROUANET_ANOS.map((a) => (
          <button
            key={a}
            type="button"
            aria-pressed={a === ano}
            onClick={() => mudar(a)}
            style={{
              padding: '6px 14px', borderRadius: 999, fontSize: 14, cursor: 'pointer',
              border: `1px solid ${a === ano ? '#95c13d' : '#ddd'}`,
              background: a === ano ? '#95c13d' : 'white',
              color: a === ano ? '#1a1a1a' : '#444', fontWeight: a === ano ? 700 : 400,
            }}
          >
            {a}{anoEhParcial(a) ? ' (parcial)' : ''}
          </button>
        ))}
      </div>
      {anoEhParcial(ano) && ROUANET_PARCIAL && (
        <span style={{ fontSize: 13, color: '#92600a' }}>
          Ano em aberto: aportes registrados até {ROUANET_PARCIAL.ate}. Dezembro concentra os pagamentos, então os valores ainda sobem.
        </span>
      )}
    </div>
  )
}
