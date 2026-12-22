'use client'

import { useEffect, useState } from 'react'
import { getRouanetOutraLei } from '@/app/actions/rouanet'
import { useIsMobile } from '@/hooks/useIsMobile'
import type { RouanetOutraLei, RouanetOutraLeiRow } from '@/types'
import { ECF_LEIS } from '@/utils/rouanet-ecf'
import { formatarCnpj, formatarReais } from '@/utils/rouanet-format'
import FiltroRegiao, { useRegiao } from './FiltroRegiao'

const cartao: React.CSSProperties = { background: 'white', border: '1px solid #e0e0e0', borderRadius: 8, padding: 16, marginBottom: 16 }
const campo: React.CSSProperties = { width: '100%', padding: '8px 10px', border: '1px solid #ddd', borderRadius: 6, fontSize: 14, boxSizing: 'border-box', background: 'white', color: '#1a1a1a' }
const rotulo: React.CSSProperties = { display: 'block', fontSize: 12, color: '#666', marginBottom: 4, fontWeight: 500 }

function Leis({ r }: { r: RouanetOutraLeiRow }) {
  const usadas = ECF_LEIS.filter((l) => r[l.campo] > 0).sort((a, b) => r[b.campo] - r[a.campo])
  return (
    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
      {usadas.map((l) => (
        <span key={l.campo} style={{ background: '#f3f4f6', borderRadius: 999, padding: '2px 10px', fontSize: 12, color: '#333', whiteSpace: 'nowrap' }}>
          {l.nome} · {formatarReais(r[l.campo])}
        </span>
      ))}
    </div>
  )
}

const local = (r: RouanetOutraLeiRow) => [r.cidade, r.uf].filter(Boolean).join(' – ')
const inativa = (r: RouanetOutraLeiRow) => !!r.situacao && r.situacao !== 'Ativa'

export default function OutraLeiLista() {
  const isMobile = useIsMobile()
  const { uf, macro, mudar, sp } = useRegiao()
  const lei = ECF_LEIS.find((l) => l.campo === sp.get('lei'))?.campo ?? ''
  // a resposta guarda o pedido que a gerou: só é mostrada enquanto o pedido atual for o mesmo
  const [resposta, setResposta] = useState<{ pedido: string; dados: RouanetOutraLei | null; erro: string | null } | null>(null)
  const [tentativa, setTentativa] = useState(0)

  const pedido = `${uf}|${macro}|${lei}|${tentativa}`
  const carregando = resposta?.pedido !== pedido
  const dados = carregando ? null : resposta.dados
  const erro = carregando ? null : resposta.erro

  useEffect(() => {
    let vivo = true
    getRouanetOutraLei({ uf, macro, lei })
      .then((r) => {
        if (!vivo) return
        setResposta('error' in r ? { pedido, dados: null, erro: r.error } : { pedido, dados: r, erro: null })
      })
      .catch(() => {
        if (vivo) setResposta({ pedido, dados: null, erro: 'Não foi possível carregar. Confira a conexão e tente de novo.' })
      })
    return () => { vivo = false }
  }, [uf, macro, lei, tentativa, pedido])

  return (
    <div>
      <FiltroRegiao uf={uf} macro={macro} mudar={mudar}>
        <div style={{ minWidth: 200, flex: '1 1 200px', maxWidth: 280 }}>
          <label style={rotulo} htmlFor="ecf-lei">Lei que usam</label>
          <select id="ecf-lei" style={campo} value={lei} onChange={(e) => mudar({ lei: e.target.value })}>
            <option value="">Qualquer uma</option>
            {ECF_LEIS.map((l) => <option key={l.campo} value={l.campo}>{l.nome}</option>)}
          </select>
        </div>
      </FiltroRegiao>

      <p style={{ fontSize: 14, color: '#444', margin: '0 0 6px' }}>
        Empresas que já descontam imposto por outras leis de incentivo e não usaram a Lei Rouanet no mesmo ano. Já têm o hábito e o imposto a pagar; falta conhecerem um projeto de cultura.
      </p>
      <p style={{ fontSize: 12, color: '#777', margin: '0 0 12px' }}>
        Fonte: Receita Federal. Os valores são o imposto que a própria empresa declarou ter descontado{dados ? ` em ${dados.ano}` : ''}; não são o valor pago aos projetos e não se comparam com os números do MinC. Uma empresa de grupo que já patrocina por outro CNPJ pode aparecer aqui.
      </p>

      {erro && (
        <div role="alert" style={{ background: '#fde2e2', color: '#991b1b', border: '1px solid #f5b5b5', borderRadius: 8, padding: 12, margin: '12px 0', fontSize: 14 }}>
          {erro} <button type="button" onClick={() => setTentativa((t) => t + 1)} style={{ marginLeft: 8, padding: '4px 10px', border: '1px solid #ddd', borderRadius: 6, background: 'white', cursor: 'pointer' }}>Tentar de novo</button>
        </div>
      )}
      {carregando && <p style={{ color: '#777', fontSize: 14 }}>Carregando lista…</p>}

      {dados && (
        <div>
          <p style={{ fontSize: 13, color: '#777', margin: '0 0 12px' }} aria-live="polite">
            <strong style={{ color: '#1a1a1a' }}>{dados.total.toLocaleString('pt-BR')}</strong> {dados.total === 1 ? 'empresa' : 'empresas'}
            {' · '}<strong style={{ color: '#1a1a1a' }}>{formatarReais(dados.somaDeclarada)}</strong> declarados à Receita{dados.lei ? ` em ${ECF_LEIS.find((l) => l.campo === dados.lei)?.nome}` : ''}
            {dados.total > dados.rows.length && <> (mostrando as {dados.rows.length} maiores)</>}
          </p>

          {dados.rows.length === 0 ? (
            <div style={{ ...cartao, textAlign: 'center', color: '#666', fontSize: 14, padding: 32 }}>Nenhuma empresa com esse recorte.</div>
          ) : isMobile ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {dados.rows.map((r) => (
                <div key={r.cnpj} style={{ ...cartao, padding: 12, marginBottom: 0 }}>
                  <div style={{ fontWeight: 600, color: '#1a1a1a', fontSize: 14 }}>{r.nome}</div>
                  <div style={{ fontSize: 12, color: '#888', margin: '2px 0 6px' }}>
                    {formatarCnpj(r.cnpj)} · {[r.macro_segmento, r.segmento].filter(Boolean).join(' · ') || 'Sem segmento'} · {local(r) || 'sem local'}
                    {inativa(r) && <> · <span style={{ color: '#b45309' }}>{r.situacao}</span></>}
                  </div>
                  <Leis r={r} />
                  <div style={{ fontSize: 13, color: '#444', marginTop: 6 }}>Total declarado: <strong style={{ color: '#1a1a1a' }}>{formatarReais(r.total)}</strong></div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ background: 'white', border: '1px solid #e0e0e0', borderRadius: 8, overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                <thead>
                  <tr style={{ textAlign: 'left', color: '#666', fontSize: 12, borderBottom: '1px solid #e0e0e0' }}>
                    <th style={{ padding: '10px 14px', fontWeight: 600 }}>Empresa</th>
                    <th style={{ padding: '10px 14px', fontWeight: 600 }}>Segmento</th>
                    <th style={{ padding: '10px 14px', fontWeight: 600 }}>Cidade / UF</th>
                    <th style={{ padding: '10px 14px', fontWeight: 600 }}>Leis que usou (declarado à Receita)</th>
                    <th style={{ padding: '10px 14px', fontWeight: 600, textAlign: 'right' }}>Total declarado</th>
                  </tr>
                </thead>
                <tbody>
                  {dados.rows.map((r) => (
                    <tr key={r.cnpj} style={{ borderBottom: '1px solid #f0f0f0', verticalAlign: 'top' }}>
                      <td style={{ padding: '10px 14px' }}>
                        <div style={{ fontWeight: 600, color: '#1a1a1a' }}>{r.nome}</div>
                        <div style={{ fontSize: 12, color: '#888' }}>
                          {formatarCnpj(r.cnpj)}{inativa(r) && <> · <span style={{ color: '#b45309' }}>{r.situacao}</span></>}
                        </div>
                      </td>
                      <td style={{ padding: '10px 14px', color: '#444' }}>
                        <div style={{ fontSize: 12, color: '#888' }}>{r.macro_segmento ?? '—'}</div>{r.segmento ?? ''}
                      </td>
                      <td style={{ padding: '10px 14px', color: '#444' }}>{local(r) || '—'}</td>
                      <td style={{ padding: '10px 14px' }}><Leis r={r} /></td>
                      <td style={{ padding: '10px 14px', textAlign: 'right', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', color: '#1a1a1a' }}>{formatarReais(r.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
