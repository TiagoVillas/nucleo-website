'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { getRouanetOportunidades } from '@/app/actions/rouanet'
import { useIsMobile } from '@/hooks/useIsMobile'
import { ROUANET_ANDAMENTO_LABEL } from '@/types'
import type { RouanetOportunidadeRow, RouanetOportunidades, RouanetOportunidadeTipo } from '@/types'
import { formatarReais } from '@/utils/rouanet-format'
import { RECORTE_DA_LISTA, ROUANET_PARCIAL, situacaoEm2026, type Recorte2025 } from '@/utils/rouanet-anos'
import FiltroRegiao, { useRegiao } from './FiltroRegiao'
import LocalEmpresa from './LocalEmpresa'
import OutraLeiLista from './OutraLeiLista'

const OUTRA_LEI = 'outra_lei'

const ATE = ROUANET_PARCIAL ? ` até ${ROUANET_PARCIAL.ate}` : ''
const AVISO_PARCIAL = ROUANET_PARCIAL ? ' O ano ainda está aberto e dezembro concentra os pagamentos: parte destas empresas ainda vai aportar.' : ''

const LISTAS: { tipo: RouanetOportunidadeTipo; rotulo: string; explica: string }[] = [
  { tipo: 'novas_2026', rotulo: 'Novas em 2026', explica: 'Aportaram em 2026 e não aparecem na planilha de 2025. Estão começando a usar a lei ou voltaram depois de um ano fora: quem aportou em 2024 tem o selo “voltou”. As que mais aportaram aparecem primeiro.' },
  { tipo: 'sem_2026', rotulo: ROUANET_PARCIAL ? 'Ainda não aportaram em 2026' : 'Saíram em 2026', explica: `Aportaram em 2025 e nada em 2026${ATE}.${AVISO_PARCIAL} As que mais deram em 2025 aparecem primeiro.` },
  { tipo: 'abaixo_2025', rotulo: 'Abaixo de 2025', explica: `Aportaram em 2026${ATE} menos do que no ano inteiro de 2025. Pode haver imposto ainda sem destino.${AVISO_PARCIAL}` },
  { tipo: 'acima_2025', rotulo: 'Acima de 2025', explica: `Já aportaram em 2026${ATE} mais do que no ano inteiro de 2025. Estão ampliando o investimento em cultura.` },
  { tipo: 'encolheram', rotulo: 'Encolheram em 2025', explica: 'Aportaram nos dois anos, menos em 2025 do que em 2024. Pode haver verba sobrando ou um projeto que saiu da carteira. As que mais davam em 2024 aparecem primeiro.' },
  { tipo: 'cresceram', rotulo: 'Cresceram em 2025', explica: 'Aportaram nos dois anos, mais em 2025 do que em 2024. Estão ampliando o investimento em cultura.' },
  { tipo: 'novas', rotulo: 'Entraram em 2025', explica: 'Aportaram em 2025 e não aparecem na planilha de 2024. Algumas já tinham usado a lei antes disso; a ficha mostra os anos anteriores.' },
  { tipo: 'fieis', rotulo: 'Fiéis', explica: 'Aportaram em pelo menos 3 dos 4 anos de 2022 a 2025. Usam a lei todo ano.' },
  { tipo: 'fora_dezembro', rotulo: 'Pagam fora de dezembro', explica: 'No máximo um quarto do valor de 2022 a 2025 foi pago em dezembro. Dá para abordar ao longo do ano, sem esperar o fechamento do imposto.' },
]

const cartao: React.CSSProperties = { background: 'white', border: '1px solid #e0e0e0', borderRadius: 8, padding: 16, marginBottom: 16 }
const pct = (v: number | null) => (v === null ? '—' : `${v > 0 ? '+' : ''}${Math.round(v * 100)}%`)

function colunas(tipo: RouanetOportunidadeTipo): { titulo: string; valor: (r: RouanetOportunidadeRow) => string; cor?: (r: RouanetOportunidadeRow) => string }[] {
  const apoio25 = { titulo: '2025', valor: (r: RouanetOportunidadeRow) => (r.apoio_2025 > 0 ? formatarReais(r.apoio_2025) : '—') }
  const apoio26 = { titulo: ROUANET_PARCIAL ? '2026 (parcial)' : '2026', valor: (r: RouanetOportunidadeRow) => (r.apoio_2026 > 0 ? formatarReais(r.apoio_2026) : '—') }
  const variacao26 = { titulo: 'Variação', valor: (r: RouanetOportunidadeRow) => pct(r.variacao_2026), cor: (r: RouanetOportunidadeRow) => ((r.variacao_2026 ?? 0) < 0 ? '#b91c1c' : '#3f6212') }
  if (tipo === 'novas_2026') return [apoio26]
  if (tipo === 'sem_2026') return [apoio25]
  if (tipo === 'abaixo_2025' || tipo === 'acima_2025') return [apoio25, apoio26, variacao26]
  if (tipo === 'novas') return [apoio25]
  if (tipo === 'encolheram' || tipo === 'cresceram') {
    return [
      { titulo: '2024', valor: (r) => formatarReais(r.apoio_2024) },
      apoio25,
      { titulo: 'Variação', valor: (r) => pct(r.variacao_2025_planilha), cor: (r) => ((r.variacao_2025_planilha ?? 0) < 0 ? '#b91c1c' : '#3f6212') },
    ]
  }
  // daqui para baixo, listas do histórico do Salic
  const total25 = { titulo: '2025', valor: (r: RouanetOportunidadeRow) => (r.total_2025 === null ? '—' : formatarReais(r.total_2025)) }
  if (tipo === 'fieis') return [total25, { titulo: 'Anos ativos (de 4)', valor: (r) => String(r.anos_ativos_4 ?? '—') }]
  return [total25, { titulo: 'Pago em dezembro', valor: (r) => (r.pct_dezembro === null ? '—' : `${Math.round(r.pct_dezembro * 100)}%`) }]
}

const selo: React.CSSProperties = { marginLeft: 8, padding: '2px 8px', borderRadius: 999, fontSize: 11, fontWeight: 600, whiteSpace: 'nowrap' }

/** Nas listas de quem chegou: quem voltou e quem tem outro CNPJ do grupo que já aportava. */
function SelosDeNova({ r, tipo }: { r: RouanetOportunidadeRow; tipo: RouanetOportunidadeTipo }) {
  if (tipo !== 'novas_2026' && tipo !== 'novas') return null
  const em2026 = tipo === 'novas_2026'
  return (
    <>
      {em2026 && situacaoEm2026(r) === 'voltou' && <span title={`Aportou ${formatarReais(r.apoio_2024)} em 2024 e nada em 2025`} style={{ ...selo, background: '#e6f0ff', color: '#1d4ed8' }}>voltou</span>}
      {(em2026 ? r.grupo_em_2025 : r.grupo_em_2024) && <span title={`Outro CNPJ do mesmo grupo aportou em ${em2026 ? 2025 : 2024}`} style={{ ...selo, background: '#fff4d6', color: '#92600a' }}>grupo já aportava</span>}
    </>
  )
}

const LISTAS_2026: RouanetOportunidadeTipo[] = ['novas_2026', 'sem_2026', 'abaixo_2025', 'acima_2025']
const RECORTE_2025: Partial<Record<RouanetOportunidadeTipo, Recorte2025>> = RECORTE_DA_LISTA

export default function OportunidadesTab() {
  const { mudar, sp } = useRegiao()
  const pedida = sp.get('lista')
  const tipo = LISTAS.find((l) => l.tipo === pedida)?.tipo ?? 'novas_2026'
  const outraLei = pedida === OUTRA_LEI

  return (
    <div>
      <div role="tablist" aria-label="Listas" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
        {LISTAS.map((l) => (
          <button
            key={l.tipo}
            type="button"
            role="tab"
            aria-selected={!outraLei && l.tipo === tipo}
            onClick={() => mudar({ lista: l.tipo })}
            style={{
              padding: '7px 14px', borderRadius: 999, fontSize: 13, cursor: 'pointer', fontWeight: 600,
              border: !outraLei && l.tipo === tipo ? '1px solid #95c13d' : '1px solid #ddd',
              background: !outraLei && l.tipo === tipo ? '#95c13d' : 'white', color: !outraLei && l.tipo === tipo ? '#1a1a1a' : '#444',
            }}
          >
            {l.rotulo}
          </button>
        ))}
        <button
          type="button"
          role="tab"
          aria-selected={outraLei}
          onClick={() => mudar({ lista: OUTRA_LEI })}
          style={{
            padding: '7px 14px', borderRadius: 999, fontSize: 13, cursor: 'pointer', fontWeight: 600,
            border: outraLei ? '1px solid #95c13d' : '1px solid #ddd',
            background: outraLei ? '#95c13d' : 'white', color: outraLei ? '#1a1a1a' : '#444',
          }}
        >
          Usam outra lei
        </button>
      </div>

      {outraLei ? <OutraLeiLista /> : <ListaDoSalic tipo={tipo} />}
    </div>
  )
}

function ListaDoSalic({ tipo }: { tipo: RouanetOportunidadeTipo }) {
  const isMobile = useIsMobile()
  const { uf, macro, mudar } = useRegiao()
  const info = LISTAS.find((l) => l.tipo === tipo)!
  // a resposta guarda o pedido que a gerou: só é mostrada enquanto o pedido atual for o mesmo
  const [resposta, setResposta] = useState<{ pedido: string; dados: RouanetOportunidades | null; erro: string | null } | null>(null)
  const [tentativa, setTentativa] = useState(0)

  const pedido = `${tipo}|${uf}|${macro}|${tentativa}`
  const carregando = resposta?.pedido !== pedido
  const dados = carregando ? null : resposta.dados
  const erro = carregando ? null : resposta.erro

  useEffect(() => {
    let vivo = true
    getRouanetOportunidades(tipo, { uf, macro })
      .then((r) => {
        if (!vivo) return
        setResposta('error' in r ? { pedido, dados: null, erro: r.error } : { pedido, dados: r, erro: null })
      })
      .catch(() => {
        if (vivo) setResposta({ pedido, dados: null, erro: 'Não foi possível carregar. Confira a conexão e tente de novo.' })
      })
    return () => { vivo = false }
  }, [tipo, uf, macro, tentativa, pedido])

  const cols = colunas(tipo)
  const recorte2025 = RECORTE_2025[tipo]
  const porPlanilha = LISTAS_2026.includes(tipo) || !!recorte2025
  // as listas mostram as 100 primeiras; a aba Empresas tem a lista inteira, com filtros e CSV
  const recorte = { ...(uf ? { uf } : {}), ...(macro ? { macro } : {}) }
  const verTodas = tipo === 'novas_2026' ? `/admin/patrocinadores?${new URLSearchParams({ ano: '2026', novas: '1', ...recorte })}`
    : tipo === 'sem_2026' ? `/admin/patrocinadores?${new URLSearchParams({ sem2026: '1', ...recorte })}`
    : recorte2025 ? `/admin/patrocinadores?${new URLSearchParams({ em2025: recorte2025, ...recorte })}`
    : null
  const atual = dados

  return (
    <div>
      <FiltroRegiao uf={uf} macro={macro} mudar={mudar} />

      <p style={{ fontSize: 14, color: '#444', margin: '0 0 6px' }}>{info.explica}</p>

      {erro && (
        <div role="alert" style={{ background: '#fde2e2', color: '#991b1b', border: '1px solid #f5b5b5', borderRadius: 8, padding: 12, margin: '12px 0', fontSize: 14 }}>
          {erro} <button type="button" onClick={() => setTentativa((t) => t + 1)} style={{ marginLeft: 8, padding: '4px 10px', border: '1px solid #ddd', borderRadius: 6, background: 'white', cursor: 'pointer' }}>Tentar de novo</button>
        </div>
      )}
      {carregando && <p style={{ color: '#777', fontSize: 14 }}>Carregando lista…</p>}

      {atual && (
        <div>
          <p style={{ fontSize: 13, color: '#777', margin: '0 0 12px' }} aria-live="polite">
            <strong style={{ color: '#1a1a1a' }}>{atual.total.toLocaleString('pt-BR')}</strong> {atual.total === 1 ? 'empresa' : 'empresas'}
            {atual.total > atual.rows.length && <> (mostrando as {atual.rows.length} primeiras)</>}
            {porPlanilha
              ? <> · comparação entre as planilhas {recorte2025 ? 'de 2024 e 2025' : `de 2025 e 2026${ROUANET_PARCIAL ? ` (parcial até ${ROUANET_PARCIAL.ate})` : ''}`}.{verTodas && <> <Link href={verTodas} style={{ color: '#3f6212', fontWeight: 600 }}>Ver todas e exportar</Link></>}</>
              : <> · entre as {atual.comHistorico.toLocaleString('pt-BR')} com histórico de aportes já carregado. Valores por ano: MinC/Salic.</>}
          </p>

          {atual.rows.length === 0 ? (
            <div style={{ ...cartao, textAlign: 'center', color: '#666', fontSize: 14, padding: 32 }}>
              Nenhuma empresa nesta lista{uf || macro ? ' com esse recorte' : ''}.
              {!porPlanilha && atual.comHistorico === 0 && ' O histórico de aportes ainda não foi carregado para as empresas deste recorte.'}
            </div>
          ) : isMobile ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {atual.rows.map((r) => (
                <div key={r.cnpj} style={{ ...cartao, padding: 12, marginBottom: 0 }}>
                  <Link href={`/admin/patrocinadores/${r.cnpj}`} style={{ fontWeight: 600, color: '#1a1a1a', textDecoration: 'none', fontSize: 14 }}>{r.nome}</Link><SelosDeNova r={r} tipo={tipo} />
                  <div style={{ fontSize: 12, color: '#888', marginTop: 2 }}>{[r.macro_efetivo, r.segmento_efetivo].filter(Boolean).join(' · ') || 'Sem segmento'} · <LocalEmpresa empresa={r} /></div>
                  <div style={{ fontSize: 13, color: '#444', marginTop: 6, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                    {cols.map((c) => <span key={c.titulo}>{c.titulo}: <strong style={{ color: c.cor?.(r) ?? '#1a1a1a' }}>{c.valor(r)}</strong></span>)}
                  </div>
                  <div style={{ fontSize: 12, color: '#777', marginTop: 4 }}>{ROUANET_ANDAMENTO_LABEL[r.andamento]}</div>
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
                    {cols.map((c) => <th key={c.titulo} style={{ padding: '10px 14px', fontWeight: 600, textAlign: 'right' }}>{c.titulo}</th>)}
                    <th style={{ padding: '10px 14px', fontWeight: 600 }}>Andamento</th>
                  </tr>
                </thead>
                <tbody>
                  {atual.rows.map((r) => (
                    <tr key={r.cnpj} style={{ borderBottom: '1px solid #f0f0f0' }}>
                      <td style={{ padding: '10px 14px' }}>
                        <Link href={`/admin/patrocinadores/${r.cnpj}`} style={{ fontWeight: 600, color: '#1a1a1a', textDecoration: 'none' }}>{r.nome}</Link><SelosDeNova r={r} tipo={tipo} />
                      </td>
                      <td style={{ padding: '10px 14px', color: '#444' }}>
                        <div style={{ fontSize: 12, color: '#888' }}>{r.macro_efetivo ?? '—'}</div>{r.segmento_efetivo ?? ''}
                      </td>
                      <td style={{ padding: '10px 14px', color: '#444' }}><LocalEmpresa empresa={r} formato="bloco" vazio="—" /></td>
                      {cols.map((c) => (
                        <td key={c.titulo} style={{ padding: '10px 14px', textAlign: 'right', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', color: c.cor?.(r) ?? '#1a1a1a', fontWeight: c.cor ? 600 : 400 }}>{c.valor(r)}</td>
                      ))}
                      <td style={{ padding: '10px 14px', color: '#555', fontSize: 13, whiteSpace: 'nowrap' }}>{ROUANET_ANDAMENTO_LABEL[r.andamento]}</td>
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
