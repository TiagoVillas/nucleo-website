'use client'

import { useEffect, useRef, useState } from 'react'
import { listarEditais, marcarEdital } from '@/app/actions/editais'
import { useIsMobile } from '@/hooks/useIsMobile'
import type { EditaisFiltros, EditaisResultado, EditalEstado, EditalLinha } from '@/types'

const ABAS: { id: EditaisFiltros['lista']; rotulo: string }[] = [
  { id: 'truks', rotulo: 'Cia Truks' },
  { id: 'ciencia', rotulo: 'Ciência na Caixa' },
]
const PADRAO: EditaisFiltros = { lista: 'truks', soPrefeituras: true, aderencia: 'todas', estado: 'ativos' }
const DIA = 24 * 60 * 60 * 1000

const fuso = { timeZone: 'America/Sao_Paulo' } as const
const data = (iso: string) => new Date(iso).toLocaleDateString('pt-BR', { ...fuso, day: '2-digit', month: '2-digit', year: '2-digit' })
const dataHora = (iso: string) =>
  new Date(iso).toLocaleString('pt-BR', { ...fuso, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
const reais = (v: number | null) =>
  v === null ? null : v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })
const diasAte = (iso: string, agora: number) => Math.floor((new Date(iso).getTime() - agora) / DIA)

const botao = { padding: '6px 10px', fontSize: 12, fontWeight: 600, borderRadius: 6, border: '1px solid #d0d0d0', background: 'white', color: '#333', cursor: 'pointer', whiteSpace: 'nowrap' } as const
const campo = { padding: '7px 10px', fontSize: 13, borderRadius: 6, border: '1px solid #d0d0d0', background: 'white', color: '#1a1a1a' } as const
const etiqueta = { display: 'inline-block', padding: '2px 8px', borderRadius: 999, fontSize: 11, fontWeight: 700 } as const

function Aderencia({ v }: { v: EditalLinha['aderencia'] }) {
  return v === 'alta'
    ? <span style={{ ...etiqueta, background: '#e6f2cf', color: '#3f6212' }}>alta</span>
    : <span style={{ ...etiqueta, background: '#f0f0f0', color: '#555' }}>média</span>
}

function Prazo({ e, agora }: { e: EditalLinha; agora: number }) {
  const dias = diasAte(e.encerramento, agora)
  const perto = dias <= 7
  return (
    <span style={{ fontWeight: perto ? 700 : 400, color: perto ? '#b45309' : '#1a1a1a', whiteSpace: 'nowrap' }}>
      {data(e.encerramento)}
      <span style={{ fontSize: 11, fontWeight: 400, color: perto ? '#b45309' : '#888', marginLeft: 6 }}>
        {dias <= 0 ? 'encerra hoje' : dias === 1 ? 'falta 1 dia' : `faltam ${dias} dias`}
      </span>
    </span>
  )
}

function Links({ e }: { e: EditalLinha }) {
  return (
    <span style={{ fontSize: 12, display: 'inline-flex', gap: 10, flexWrap: 'wrap' }}>
      <a href={e.link_pncp} target="_blank" rel="noopener noreferrer" style={{ color: '#3f6212', fontWeight: 600 }}>Abrir no PNCP</a>
      {e.link_origem && <a href={e.link_origem} target="_blank" rel="noopener noreferrer" style={{ color: '#3f6212' }}>Sistema de origem</a>}
    </span>
  )
}

function Acoes({ e, salvando, marcar }: { e: EditalLinha; salvando: boolean; marcar: (e: EditalLinha, estado: EditalEstado) => void }) {
  const interessa = e.estado === 'interessa'
  const descartado = e.estado === 'descartado'
  return (
    <span style={{ display: 'inline-flex', gap: 6, opacity: salvando ? 0.5 : 1 }}>
      <button type="button" disabled={salvando} aria-pressed={interessa} onClick={() => marcar(e, interessa ? 'novo' : 'interessa')}
        style={{ ...botao, ...(interessa ? { background: '#95c13d', borderColor: '#95c13d', color: '#1a1a1a' } : {}) }}>
        {interessa ? '★ Interessa' : '☆ Interessa'}
      </button>
      <button type="button" disabled={salvando} onClick={() => marcar(e, descartado ? 'novo' : 'descartado')} style={botao}>
        {descartado ? 'Restaurar' : 'Descartar'}
      </button>
    </span>
  )
}

type Falha = { error: string }
/** De onde a tela lê e onde grava. O padrão são as server actions; outra fonte serve para ver a tela com dados fixos. */
export type FonteEditais = {
  listar: (filtros: EditaisFiltros) => Promise<EditaisResultado | Falha>
  marcar: (pncpId: string, estado: EditalEstado) => Promise<{ ok: true } | Falha>
}
const SERVIDOR: FonteEditais = { listar: listarEditais, marcar: marcarEdital }

export default function EditaisPagina({ fonte = SERVIDOR }: { fonte?: FonteEditais }) {
  const isMobile = useIsMobile()
  const [filtros, setFiltros] = useState<EditaisFiltros>(PADRAO)
  const [resultado, setResultado] = useState<EditaisResultado | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState<string | null>(null)
  const [agora, setAgora] = useState(0)

  const [tentativa, setTentativa] = useState(0)
  const pedido = useRef(0)

  useEffect(() => {
    const id = ++pedido.current
    fonte.listar(filtros)
      .then((r) => {
        if (id !== pedido.current) return // chegou resposta de um filtro antigo
        setAgora(Date.now())
        if ('error' in r) { setErro(r.error); return }
        setErro(null)
        setResultado(r)
      })
      .catch(() => { if (id === pedido.current) setErro('Não foi possível carregar os editais.') })
      .finally(() => { if (id === pedido.current) setCarregando(false) })
  }, [filtros, tentativa, fonte])

  const recarregar = () => { setCarregando(true); setTentativa((t) => t + 1) }
  const mudar = (parte: Partial<EditaisFiltros>) => { setCarregando(true); setFiltros((f) => ({ ...f, ...parte })) }

  async function marcar(e: EditalLinha, estado: EditalEstado) {
    setSalvando(e.pncp_id)
    const r = await fonte.marcar(e.pncp_id, estado).catch(() => ({ error: 'Não foi possível salvar a marcação.' }))
    setSalvando(null)
    if ('error' in r) { setErro(r.error); return }
    recarregar()
  }

  const linhas = resultado?.linhas ?? []
  const velha = resultado?.ultimaRodada ? agora - new Date(resultado.ultimaRodada).getTime() > 2 * DIA : false

  return (
    <>
      <nav aria-label="Listas" style={{ display: 'flex', gap: 4, borderBottom: '1px solid #e0e0e0', marginBottom: 16, overflowX: 'auto' }}>
        {ABAS.map((a) => {
          const ativa = filtros.lista === a.id
          return (
            <button key={a.id} type="button" aria-current={ativa ? 'page' : undefined} onClick={() => mudar({ lista: a.id })}
              style={{ padding: '10px 16px', fontSize: 14, fontWeight: 600, whiteSpace: 'nowrap', background: 'none', border: 'none', cursor: 'pointer',
                color: ativa ? '#1a1a1a' : '#777', borderBottom: ativa ? '3px solid #95c13d' : '3px solid transparent' }}>
              {a.rotulo}
              {resultado && <span style={{ marginLeft: 8, fontSize: 12, fontWeight: 700, color: '#555', background: '#eee', borderRadius: 999, padding: '1px 8px' }}>{resultado.contagem[a.id]}</span>}
            </button>
          )
        })}
      </nav>

      <div style={{ background: 'white', border: '1px solid #e0e0e0', borderRadius: 8, padding: 12, marginBottom: 12, display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center' }}>
        <label style={{ fontSize: 13, color: '#444', display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
          <input type="checkbox" checked={filtros.soPrefeituras} onChange={(ev) => mudar({ soPrefeituras: ev.target.checked })} />
          Só prefeituras
        </label>
        <label style={{ fontSize: 13, color: '#444', display: 'flex', alignItems: 'center', gap: 6 }}>
          Aderência
          <select style={campo} value={filtros.aderencia} onChange={(ev) => mudar({ aderencia: ev.target.value as EditaisFiltros['aderencia'] })}>
            <option value="todas">todas</option>
            <option value="alta">alta</option>
            <option value="media">média</option>
          </select>
        </label>
        <label style={{ fontSize: 13, color: '#444', display: 'flex', alignItems: 'center', gap: 6 }}>
          Mostrar
          <select style={campo} value={filtros.estado} onChange={(ev) => mudar({ estado: ev.target.value as EditaisFiltros['estado'] })}>
            <option value="ativos">novos e marcados</option>
            <option value="interessa">só os que interessam</option>
            <option value="descartados">descartados</option>
          </select>
        </label>
        <span style={{ fontSize: 12, color: '#777', marginLeft: isMobile ? 0 : 'auto' }}>
          {resultado?.ultimaRodada ? `Atualizado em ${dataHora(resultado.ultimaRodada)}` : resultado ? 'A primeira coleta ainda não terminou' : ''}
        </span>
      </div>

      {velha && (
        <div role="alert" style={{ background: '#fef3c7', color: '#92400e', border: '1px solid #fcd34d', borderRadius: 8, padding: 12, marginBottom: 12, fontSize: 14 }}>
          A última coleta completa tem mais de dois dias. A lista pode estar desatualizada: confira o prazo no PNCP antes de agir.
        </div>
      )}
      {erro && (
        <div role="alert" style={{ background: '#fde2e2', color: '#991b1b', border: '1px solid #f5b5b5', borderRadius: 8, padding: 12, marginBottom: 12, fontSize: 14, display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          {erro}
          <button type="button" style={botao} onClick={recarregar}>Tentar de novo</button>
        </div>
      )}

      {!resultado && carregando && <p style={{ color: '#777', fontSize: 14 }}>Carregando editais…</p>}

      {resultado && linhas.length === 0 && (
        <div style={{ background: 'white', border: '1px solid #e0e0e0', borderRadius: 8, padding: 32, textAlign: 'center', color: '#666', fontSize: 14 }}>
          {filtros.estado === 'ativos' && filtros.aderencia === 'todas'
            ? 'Nenhum edital aberto bate com as palavras-chave hoje.'
            : 'Nenhum edital com esses filtros.'}
        </div>
      )}

      {linhas.length > 0 && (
        <div style={{ opacity: carregando ? 0.5 : 1, transition: 'opacity 0.15s' }}>
          {isMobile ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {linhas.map((e) => (
                <div key={e.pncp_id} style={{ background: 'white', border: '1px solid #e0e0e0', borderRadius: 8, padding: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'baseline' }}>
                    <strong style={{ fontSize: 14, color: '#1a1a1a' }}>{e.municipio || e.orgao_nome}</strong>
                    <Aderencia v={e.aderencia} />
                  </div>
                  <div style={{ fontSize: 12, color: '#888', marginTop: 2 }}>{e.orgao_nome} · {e.modalidade}</div>
                  <p style={{ fontSize: 13, color: '#333', margin: '8px 0', lineHeight: 1.4 }}>{e.objeto}</p>
                  <div style={{ fontSize: 13, display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 8 }}>
                    <Prazo e={e} agora={agora} />
                    <span style={{ color: e.valor_estimado === null ? '#999' : '#1a1a1a' }}>{reais(e.valor_estimado) ?? 'valor não informado'}</span>
                  </div>
                  {e.naoVistoNaUltima && <div style={{ fontSize: 12, color: '#92400e', marginBottom: 8 }}>Não visto na última coleta: confira no PNCP.</div>}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
                    <Links e={e} />
                    <Acoes e={e} salvando={salvando === e.pncp_id} marcar={marcar} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ background: 'white', border: '1px solid #e0e0e0', borderRadius: 8, overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                <thead>
                  <tr style={{ textAlign: 'left', color: '#666', fontSize: 12, borderBottom: '1px solid #e0e0e0' }}>
                    <th style={{ padding: '10px 14px', fontWeight: 600 }}>Município</th>
                    <th style={{ padding: '10px 14px', fontWeight: 600 }}>Oportunidade</th>
                    <th style={{ padding: '10px 14px', fontWeight: 600, textAlign: 'right' }}>Valor</th>
                    <th style={{ padding: '10px 14px', fontWeight: 600 }}>Prazo</th>
                    <th style={{ padding: '10px 14px', fontWeight: 600 }}>Aderência</th>
                    <th style={{ padding: '10px 14px', fontWeight: 600 }}><span style={{ position: 'absolute', left: -9999 }}>Marcação</span></th>
                  </tr>
                </thead>
                <tbody>
                  {linhas.map((e) => (
                    <tr key={e.pncp_id} style={{ borderBottom: '1px solid #f0f0f0', verticalAlign: 'top' }}>
                      <td style={{ padding: '12px 14px', minWidth: 150 }}>
                        <div style={{ fontWeight: 600, color: '#1a1a1a' }}>{e.municipio || '—'}</div>
                        <div style={{ fontSize: 12, color: '#888', marginTop: 2 }}>{e.orgao_nome}</div>
                      </td>
                      <td style={{ padding: '12px 14px', maxWidth: 460 }}>
                        <div style={{ color: '#333', lineHeight: 1.4 }}>{e.objeto}</div>
                        <div style={{ marginTop: 6, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
                          <span style={{ fontSize: 12, color: '#888' }}>{e.modalidade}</span>
                          <Links e={e} />
                        </div>
                        {e.naoVistoNaUltima && <div style={{ fontSize: 12, color: '#92400e', marginTop: 4 }}>Não visto na última coleta: confira no PNCP.</div>}
                      </td>
                      <td style={{ padding: '12px 14px', textAlign: 'right', whiteSpace: 'nowrap', color: e.valor_estimado === null ? '#999' : '#1a1a1a' }}>
                        {reais(e.valor_estimado) ?? 'não informado'}
                      </td>
                      <td style={{ padding: '12px 14px' }}><Prazo e={e} agora={agora} /></td>
                      <td style={{ padding: '12px 14px' }}><Aderencia v={e.aderencia} /></td>
                      <td style={{ padding: '12px 14px', textAlign: 'right' }}><Acoes e={e} salvando={salvando === e.pncp_id} marcar={marcar} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <details style={{ marginTop: 20, fontSize: 13, color: '#666' }} open>
        <summary style={{ cursor: 'pointer', fontWeight: 600, color: '#444' }}>O que esta lista não cobre</summary>
        <ul style={{ margin: '8px 0 0 18px', lineHeight: 1.6 }}>
          <li>Municípios que não publicam no PNCP (por exemplo, São Caetano do Sul e Ribeirão Pires).</li>
          <li>BEC/SP, Diário Oficial, Secretaria da Cultura de SP, MinC e os portais das prefeituras.</li>
          <li>Histórico de quem já contratou teatro nos últimos anos.</li>
          <li>O texto do PDF do edital: a aderência é calculada só pelo objeto publicado. Leia o edital antes de decidir.</li>
          <li>A secretaria responsável: o PNCP quase sempre informa só o órgão.</li>
        </ul>
      </details>
    </>
  )
}
