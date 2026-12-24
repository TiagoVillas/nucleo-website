'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { getRouanetPanorama } from '@/app/actions/rouanet'
import { useIsMobile } from '@/hooks/useIsMobile'
import { formatarReais } from '@/utils/rouanet-format'
import { SEM_SEGMENTO, SEM_UF, type Barra, type Panorama } from '@/utils/rouanet-panorama'
import { anoValido, ROUANET_ANO_PADRAO, rotuloAno } from '@/utils/rouanet-anos'
import FiltroRegiao, { useRegiao } from './FiltroRegiao'
import SeletorAno from './SeletorAno'

const cartao: React.CSSProperties = { background: 'white', border: '1px solid #e0e0e0', borderRadius: 8, padding: 16, marginBottom: 16 }
const titulo: React.CSSProperties = { fontSize: 15, fontWeight: 700, color: '#1a1a1a', margin: '0 0 4px' }
const legenda: React.CSSProperties = { fontSize: 12, color: '#777', margin: '0 0 12px' }

const compacto = (v: number) =>
  v >= 1e9 ? `R$ ${(v / 1e9).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} bi`
  : v >= 1e6 ? `R$ ${(v / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mi`
  : v >= 1e3 ? `R$ ${(v / 1e3).toLocaleString('pt-BR', { maximumFractionDigits: 0 })} mil`
  : formatarReais(v)

/** Link para a aba Empresas já filtrada. */
function lista(params: Record<string, string | undefined>) {
  const sp = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) if (v) sp.set(k, v)
  const qs = sp.toString()
  return qs ? `/admin/patrocinadores?${qs}` : '/admin/patrocinadores'
}

function Barras({ itens, total, href, isMobile, limite }: {
  itens: Barra[]; total: number; href: (b: Barra) => string | null; isMobile: boolean; limite?: number
}) {
  const [tudo, setTudo] = useState(false)
  const visiveis = limite && !tudo ? itens.slice(0, limite) : itens
  const maior = Math.max(...itens.map((b) => b.valor), 1)
  if (itens.length === 0) return <p style={{ fontSize: 14, color: '#777', margin: 0 }}>Nenhuma empresa neste recorte.</p>
  return (
    <div>
      {visiveis.map((b) => {
        const destino = href(b)
        const nome = <span style={{ color: '#1a1a1a', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={b.chave}>{b.chave}</span>
        return (
          <div key={b.chave} style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '220px 1fr 210px', gap: isMobile ? 2 : 10, alignItems: 'center', fontSize: 13, marginBottom: isMobile ? 10 : 6 }}>
            {destino ? <Link href={destino} style={{ textDecoration: 'none', display: 'grid' }}>{nome}</Link> : nome}
            <div style={{ background: '#f0f0f0', borderRadius: 4, height: 14 }}>
              <div style={{ width: `${(b.valor / maior) * 100}%`, background: '#95c13d', height: '100%', borderRadius: 4, minWidth: b.valor > 0 ? 2 : 0 }} />
            </div>
            <span style={{ color: '#444', fontVariantNumeric: 'tabular-nums', textAlign: isMobile ? 'left' : 'right' }}>
              {compacto(b.valor)} · {(total > 0 ? (b.valor / total) * 100 : 0).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}% · {b.empresas.toLocaleString('pt-BR')} emp.
            </span>
          </div>
        )
      })}
      {limite && itens.length > limite && (
        <button type="button" onClick={() => setTudo((t) => !t)} style={{ marginTop: 8, padding: '6px 12px', border: '1px solid #ddd', borderRadius: 6, background: 'white', fontSize: 13, cursor: 'pointer', color: '#333' }}>
          {tudo ? 'Mostrar menos' : `Mostrar todos (${itens.length})`}
        </button>
      )}
    </div>
  )
}

export default function PanoramaTab() {
  const isMobile = useIsMobile()
  const { uf, macro, mudar, sp } = useRegiao()
  const ano = anoValido(sp.get('ano'))
  const anoUrl = ano === ROUANET_ANO_PADRAO ? undefined : String(ano)
  // a resposta guarda o pedido que a gerou: só é mostrada enquanto o pedido atual for o mesmo
  const [resposta, setResposta] = useState<{ pedido: string; dados: Panorama | null; erro: string | null } | null>(null)
  const [tentativa, setTentativa] = useState(0)

  const pedido = `${ano}|${uf}|${macro}|${tentativa}`
  const carregando = resposta?.pedido !== pedido
  const dados = carregando ? null : resposta.dados
  const erro = carregando ? null : resposta.erro

  useEffect(() => {
    let vivo = true
    getRouanetPanorama({ uf, macro, ano })
      .then((r) => {
        if (!vivo) return
        setResposta('error' in r ? { pedido, dados: null, erro: r.error } : { pedido, dados: r, erro: null })
      })
      .catch(() => {
        if (vivo) setResposta({ pedido, dados: null, erro: 'Não foi possível carregar. Confira a conexão e tente de novo.' })
      })
    return () => { vivo = false }
  }, [ano, uf, macro, tentativa, pedido])

  const semChave = (chave: string) => chave === SEM_SEGMENTO || chave === SEM_UF

  return (
    <div>
      <SeletorAno ano={ano} mudar={(a) => mudar({ ano: a === ROUANET_ANO_PADRAO ? '' : String(a) })} />
      <FiltroRegiao uf={uf} macro={macro} mudar={mudar} />

      {erro && (
        <div role="alert" style={{ background: '#fde2e2', color: '#991b1b', border: '1px solid #f5b5b5', borderRadius: 8, padding: 12, marginBottom: 12, fontSize: 14 }}>
          {erro} <button type="button" onClick={() => setTentativa((t) => t + 1)} style={{ marginLeft: 8, padding: '4px 10px', border: '1px solid #ddd', borderRadius: 6, background: 'white', cursor: 'pointer' }}>Tentar de novo</button>
        </div>
      )}
      {carregando && <p style={{ color: '#777', fontSize: 14 }}>Carregando panorama…</p>}

      {dados && (
        <div>
          <p style={{ fontSize: 14, color: '#444', marginBottom: 12 }} aria-live="polite">
            <strong>{dados.empresas.toLocaleString('pt-BR')}</strong> empresas · <strong>{compacto(dados.valor)}</strong> via Lei Rouanet em {rotuloAno(ano)}
            {(uf || macro) && <> · recorte: {[uf, macro].filter(Boolean).join(' · ')}</>}
          </p>

          {!macro && (
            <div style={cartao}>
              <h2 style={titulo}>Por macro-segmento</h2>
              <p style={legenda}>De que setores vem o dinheiro. Clique num nome para ver os segmentos dele.</p>
              <Barras itens={dados.porMacro} total={dados.valor} isMobile={isMobile} href={(b) => (semChave(b.chave) ? null : `/admin/patrocinadores?${new URLSearchParams({ aba: 'panorama', ...(anoUrl ? { ano: anoUrl } : {}), ...(uf ? { uf } : {}), macro: b.chave })}`)} />
            </div>
          )}

          {macro && (
            <div style={cartao}>
              <h2 style={titulo}>Segmentos de {macro}</h2>
              <p style={legenda}>Clique num segmento para abrir a lista das empresas dele.</p>
              <Barras itens={dados.porSegmento} total={dados.valor} isMobile={isMobile} limite={15} href={(b) => (semChave(b.chave) ? null : lista({ ano: anoUrl,  macro, segmento: b.chave, uf }))} />
            </div>
          )}

          {!uf && (
            <div style={cartao}>
              <h2 style={titulo}>Por estado</h2>
              <p style={legenda}>Estado da sede da empresa. Clique para abrir a lista.</p>
              <Barras itens={dados.porUf} total={dados.valor} isMobile={isMobile} limite={10} href={(b) => (semChave(b.chave) ? null : lista({ ano: anoUrl,  uf: b.chave, macro }))} />
            </div>
          )}

          <div style={cartao}>
            <h2 style={titulo}>Por tamanho do apoio em {ano}</h2>
            <p style={legenda}>Quantas empresas dão quanto. Clique para abrir a lista da faixa.</p>
            <Barras
              itens={dados.porFaixa}
              total={dados.valor}
              isMobile={isMobile}
              href={(b) => {
                const f = dados.porFaixa.find((x) => x.chave === b.chave)?.faixa
                // `min` da faixa é exclusivo; a lista filtra com "maior ou igual"
                return lista({ ano: anoUrl,  uf, macro, min: f?.min != null ? String(f.min + 0.01) : undefined, max: f?.max != null ? String(f.max) : undefined })
              }}
            />
          </div>
        </div>
      )}
    </div>
  )
}
