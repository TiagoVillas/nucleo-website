'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import {
  getRouanetCompany,
  getRouanetProjectDetails,
  getRouanetFilterOptions,
  saveRouanetAndamento,
  saveRouanetSegmento,
  setRouanetPatrocinouNucleo,
} from '@/app/actions/rouanet'
import { useIsMobile } from '@/hooks/useIsMobile'
import { ROUANET_ANDAMENTO_LABEL } from '@/types'
import type { RouanetAndamento, RouanetFicha, RouanetFilterOptions, RouanetProjetoDetalhe, RouanetProjetoResumido } from '@/types'
import { formatarCnae } from '@/utils/cnae-segmentos'
import { formatarCnpj, formatarReais } from '@/utils/rouanet-format'
import { CHAVE_FILTROS_LISTA } from '@/utils/rouanet-url'
import { produtoresQueMaisRecebem, projetosPatrocinados, resumoHistorico } from '@/utils/rouanet-historico'
import { carregarHistoricoPeloNavegador, ErroExplicado } from './carregar-historico'
import LocalEmpresa from './LocalEmpresa'
import { rotuloAno, situacaoEm2026 } from '@/utils/rouanet-anos'

const VERDE = '#95c13d'
const cartao: React.CSSProperties = { background: 'white', border: '1px solid #e0e0e0', borderRadius: 8, padding: 16, marginBottom: 16 }
const titulo: React.CSSProperties = { fontSize: 15, fontWeight: 700, color: '#1a1a1a', margin: '0 0 12px' }
const campo: React.CSSProperties = { width: '100%', padding: '8px 10px', border: '1px solid #ddd', borderRadius: 6, fontSize: 14, boxSizing: 'border-box', background: 'white', color: '#1a1a1a' }
const rotulo: React.CSSProperties = { display: 'block', fontSize: 12, color: '#666', marginBottom: 4, fontWeight: 500 }
const botao: React.CSSProperties = { padding: '8px 14px', border: '1px solid #ddd', borderRadius: 6, background: 'white', fontSize: 14, cursor: 'pointer', color: '#333', whiteSpace: 'nowrap' }
const botaoPrimario: React.CSSProperties = { ...botao, background: VERDE, borderColor: VERDE, color: '#1a1a1a', fontWeight: 600 }
const alerta: React.CSSProperties = { background: '#fde2e2', color: '#991b1b', border: '1px solid #f5b5b5', borderRadius: 8, padding: 12, marginBottom: 12, fontSize: 14, display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

const dataBR = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`
const mesAno = (iso: string) => `${MESES[Number(iso.slice(5, 7)) - 1]}/${iso.slice(0, 4)}`

export default function FichaEmpresa({ cnpj }: { cnpj: string }) {
  const isMobile = useIsMobile()
  const [ficha, setFicha] = useState<RouanetFicha | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [busca, setBusca] = useState<{ estado: 'parado' | 'buscando' | 'erro'; mensagem: string }>({ estado: 'parado', mensagem: '' })
  const buscando = useRef(false)

  const carregar = useCallback(async (): Promise<RouanetFicha | null> => {
    const r = await getRouanetCompany(cnpj)
    if ('error' in r) { setErro(r.error); return null }
    setErro(null); setFicha(r)
    return r
  }, [cnpj])

  const buscarNoSalic = useCallback(async () => {
    if (buscando.current) return
    buscando.current = true
    try {
      await carregarHistoricoPeloNavegador(cnpj, (mensagem) => setBusca({ estado: 'buscando', mensagem }))
      await carregar()
      setBusca({ estado: 'parado', mensagem: '' })
    } catch (e) {
      const detalhe = e instanceof ErroExplicado ? e.message : 'O sistema do MinC não respondeu. O histórico guardado não foi alterado.'
      setBusca({ estado: 'erro', mensagem: detalhe })
    } finally {
      buscando.current = false
    }
  }, [cnpj, carregar])

  useEffect(() => {
    let vivo = true
    carregar().then((f) => { if (vivo && f && !f.historico_carregado_em) buscarNoSalic() })
    return () => { vivo = false }
  }, [carregar, buscarNoSalic])

  // a lista guarda os filtros na sessão; o "voltar" devolve a lista como estava
  const [hrefLista, setHrefLista] = useState('/admin/patrocinadores')
  useEffect(() => {
    const qs = window.sessionStorage.getItem(CHAVE_FILTROS_LISTA)
    if (qs) setHrefLista(`/admin/patrocinadores?${qs}`)
  }, [])
  const voltar = (
    <Link href={hrefLista} style={{ fontSize: 14, color: '#555', textDecoration: 'none' }}>
      ← Voltar para a lista
    </Link>
  )

  if (erro && !ficha) {
    return (
      <div>
        {voltar}
        <div role="alert" style={{ ...alerta, marginTop: 16 }}>
          {erro} <button type="button" style={botao} onClick={() => carregar()}>Tentar de novo</button>
        </div>
      </div>
    )
  }
  if (!ficha) return <div>{voltar}<p style={{ color: '#777', fontSize: 14, marginTop: 16 }}>Carregando empresa…</p></div>

  return (
    <div>
      {voltar}
      <Cabecalho ficha={ficha} aoMudar={carregar} />
      <Andamento ficha={ficha} aoSalvar={carregar} isMobile={isMobile} />

      {erro && <div role="alert" style={alerta}>{erro} <button type="button" style={botao} onClick={() => carregar()}>Tentar de novo</button></div>}
      {!ficha.historico_carregado_em && busca.estado === 'parado' && (
        <div style={{ ...cartao, fontSize: 14, color: '#555' }}>
          O histórico de aportes desta empresa ainda não foi buscado. <button type="button" style={botao} onClick={buscarNoSalic}>Buscar no MinC</button>
        </div>
      )}
      {busca.estado === 'buscando' && (
        <div style={{ ...cartao, color: '#444', fontSize: 14 }} aria-live="polite">⏳ {busca.mensagem}</div>
      )}
      {busca.estado === 'erro' && (
        <div role="alert" style={alerta}>
          {busca.mensagem} <button type="button" style={botao} onClick={buscarNoSalic}>Tentar de novo</button>
        </div>
      )}

      {ficha.historico_carregado_em && <Historico ficha={ficha} isMobile={isMobile} />}

      {ficha.unidadesDoGrupo.length > 0 && (
        <div style={cartao}>
          <h2 style={titulo}>Outras unidades do mesmo grupo na base</h2>
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: 14, color: '#444', lineHeight: 1.8 }}>
            {ficha.unidadesDoGrupo.map((u) => (
              <li key={u.cnpj}>
                <Link href={`/admin/patrocinadores/${u.cnpj}`} style={{ color: '#1a1a1a', fontWeight: 600 }}>{u.nome}</Link>
                {' · '}{formatarCnpj(u.cnpj)} · {[u.cidade, u.uf].filter(Boolean).join(' – ') || 'sem local'} · {[u.apoio_2024 > 0 && `${formatarReais(u.apoio_2024)} em 2024`, u.apoio_2025 > 0 && `${formatarReais(u.apoio_2025)} em 2025`, u.apoio_2026 > 0 && `${formatarReais(u.apoio_2026)} em 2026`].filter(Boolean).join(' · ') || 'sem aporte de 2024 a 2026'}
              </li>
            ))}
          </ul>
        </div>
      )}

      {ficha.historico_carregado_em && busca.estado !== 'buscando' && (
        <p style={{ fontSize: 13, color: '#777', display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <button type="button" style={botao} onClick={buscarNoSalic}>Atualizar histórico</button>
          Histórico carregado em {dataBR(ficha.historico_carregado_em.slice(0, 10))} · fonte: MinC/Salic
        </p>
      )}
    </div>
  )
}

// ── Cabeçalho: cadastro, segmento e "já patrocinou o Núcleo" ────────────────

function Cabecalho({ ficha, aoMudar }: { ficha: RouanetFicha; aoMudar: () => Promise<unknown> }) {
  const [ajustando, setAjustando] = useState(false)
  const [opcoes, setOpcoes] = useState<RouanetFilterOptions | null>(null)
  const [macro, setMacro] = useState(ficha.macro_efetivo ?? '')
  const [segmento, setSegmento] = useState(ficha.segmento_efetivo ?? '')
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)

  const abrirAjuste = () => {
    setAjustando(true)
    if (!opcoes) getRouanetFilterOptions().then((r) => { if (!('error' in r)) setOpcoes(r) })
  }
  const salvar = async (m: string | null, s: string | null) => {
    setSalvando(true); setErro(null)
    const r = await saveRouanetSegmento(ficha.cnpj, m, s)
    setSalvando(false)
    if ('error' in r) { setErro(r.error); return }
    setAjustando(false)
    await aoMudar()
  }
  const marcarNucleo = async (valor: boolean) => {
    setErro(null)
    const r = await setRouanetPatrocinouNucleo(ficha.cnpj, valor)
    if ('error' in r) setErro(r.error)
    await aoMudar()
  }
  const temAjuste = Boolean(ficha.macro_ajuste || ficha.segmento_ajuste)
  const segmentosDoMacro = opcoes?.macros.find((m) => m.macro === macro)?.segmentos ?? []

  return (
    <div style={{ ...cartao, marginTop: 16 }}>
      <h1 style={{ fontSize: 22, fontWeight: 700, color: '#1a1a1a', margin: '0 0 4px' }}>{ficha.nome}</h1>
      <p style={{ fontSize: 14, color: '#555', margin: '0 0 12px' }}>
        {formatarCnpj(ficha.cnpj)} · <LocalEmpresa empresa={ficha} />
      </p>
      <p style={{ fontSize: 14, color: '#555', margin: '0 0 12px' }}>
        Via Lei Rouanet:{' '}
        2024 <strong style={{ color: '#1a1a1a' }}>{ficha.apoio_2024 > 0 ? formatarReais(ficha.apoio_2024) : 'sem aporte'}</strong>
        {' · '}2025 <strong style={{ color: '#1a1a1a' }}>{ficha.apoio_2025 > 0 ? formatarReais(ficha.apoio_2025) : 'sem aporte'}</strong>
        {' · '}{rotuloAno(2026)} <strong style={{ color: '#1a1a1a' }}>{ficha.apoio_2026 > 0 ? formatarReais(ficha.apoio_2026) : 'sem aporte'}</strong>
        {situacaoEm2026(ficha) && (
          <span style={{ marginLeft: 8, padding: '2px 8px', borderRadius: 999, fontSize: 11, fontWeight: 600, background: '#e6f0ff', color: '#1d4ed8' }}>
            {situacaoEm2026(ficha) === 'voltou' ? 'voltou em 2026' : 'nova em 2026'}{ficha.grupo_em_2025 ? ' (grupo já aportava em 2025)' : ''}
          </span>
        )}
      </p>

      <p style={{ fontSize: 14, color: '#1a1a1a', margin: '0 0 4px', display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <strong>{ficha.macro_efetivo ?? 'Sem segmento'}</strong>{ficha.segmento_efetivo ? ` → ${ficha.segmento_efetivo}` : ''}
        {temAjuste && <span style={{ fontSize: 11, color: '#666', background: '#eee', borderRadius: 999, padding: '2px 8px' }}>ajustado à mão</span>}
        {ficha.revisar && !temAjuste && <span title={ficha.motivo_revisao ?? ''} style={{ fontSize: 11, color: '#8a5a00', background: '#fff3cd', borderRadius: 999, padding: '2px 8px' }}>revisar: {ficha.motivo_revisao ?? 'classificação incerta'}</span>}
        {!ajustando && <button type="button" onClick={abrirAjuste} style={{ ...botao, padding: '2px 10px', fontSize: 12 }}>ajustar segmento</button>}
      </p>
      {ajustando && (
        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', flexWrap: 'wrap', margin: '8px 0' }}>
          <div style={{ minWidth: 180 }}>
            <label style={rotulo} htmlFor="ficha-macro">Macro-segmento</label>
            <select id="ficha-macro" style={campo} value={macro} onChange={(e) => { setMacro(e.target.value); setSegmento('') }}>
              <option value="">Escolha…</option>
              {(opcoes?.macros ?? (macro ? [{ macro, segmentos: [] }] : [])).map((m) => <option key={m.macro} value={m.macro}>{m.macro}</option>)}
            </select>
          </div>
          <div style={{ minWidth: 220 }}>
            <label style={rotulo} htmlFor="ficha-seg">Segmento</label>
            <input id="ficha-seg" style={campo} list="ficha-seg-lista" value={segmento} maxLength={60} onChange={(e) => setSegmento(e.target.value.toUpperCase())} placeholder="escolha ou digite" />
            <datalist id="ficha-seg-lista">{segmentosDoMacro.map((s) => <option key={s} value={s} />)}</datalist>
          </div>
          <button type="button" style={botaoPrimario} disabled={salvando || !macro || !segmento.trim()} onClick={() => salvar(macro, segmento)}>Salvar</button>
          {temAjuste && <button type="button" style={botao} disabled={salvando} onClick={() => salvar(null, null)}>Voltar ao do CNAE</button>}
          <button type="button" style={botao} onClick={() => setAjustando(false)}>Cancelar</button>
        </div>
      )}

      <p style={{ fontSize: 13, color: '#666', margin: '4px 0' }}>
        {ficha.cnae ? <>CNAE {formatarCnae(ficha.cnae)} · {ficha.cnae_descricao}</> : 'Sem cadastro público encontrado para este CNPJ.'}
        {temAjuste && ficha.macro_segmento && <> · pelo CNAE seria {ficha.macro_segmento} → {ficha.segmento}</>}
      </p>
      <p style={{ fontSize: 13, color: '#666', margin: '4px 0 12px' }}>
        {[ficha.porte && `Porte: ${ficha.porte}`, ficha.matriz_filial, ficha.situacao].filter(Boolean).join(' · ')}
      </p>

      <label style={{ fontSize: 14, color: '#333', display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
        <input type="checkbox" checked={ficha.patrocinou_nucleo} onChange={(e) => marcarNucleo(e.target.checked)} />
        Já patrocinou o Núcleo
      </label>
      {erro && <div role="alert" style={{ ...alerta, marginTop: 12, marginBottom: 0 }}>{erro}</div>}
    </div>
  )
}

// ── Andamento da abordagem ──────────────────────────────────────────────────

function Andamento({ ficha, aoSalvar, isMobile }: { ficha: RouanetFicha; aoSalvar: () => Promise<unknown>; isMobile: boolean }) {
  const [andamento, setAndamento] = useState<RouanetAndamento>(ficha.andamento)
  const [notas, setNotas] = useState(ficha.notas ?? '')
  const [estado, setEstado] = useState<'limpo' | 'salvando' | 'salvo' | string>('limpo')
  const mudou = andamento !== ficha.andamento || notas.trim() !== (ficha.notas ?? '')

  const salvar = async () => {
    setEstado('salvando')
    const r = await saveRouanetAndamento(ficha.cnpj, andamento, notas)
    if ('error' in r) { setEstado(r.error); return }
    setEstado('salvo')
    await aoSalvar()
  }

  return (
    <div style={cartao}>
      <h2 style={titulo}>Andamento da abordagem</h2>
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '220px 1fr', gap: 12 }}>
        <div>
          <label style={rotulo} htmlFor="ficha-andamento">Situação</label>
          <select id="ficha-andamento" style={campo} value={andamento} onChange={(e) => { setAndamento(e.target.value as RouanetAndamento); setEstado('limpo') }}>
            {(Object.keys(ROUANET_ANDAMENTO_LABEL) as RouanetAndamento[]).map((a) => <option key={a} value={a}>{ROUANET_ANDAMENTO_LABEL[a]}</option>)}
          </select>
        </div>
        <div>
          <label style={rotulo} htmlFor="ficha-notas">Anotações (quem atende, o que foi dito, próximo passo)</label>
          <textarea id="ficha-notas" style={{ ...campo, minHeight: 80, resize: 'vertical', fontFamily: 'inherit' }} maxLength={5000} value={notas} onChange={(e) => { setNotas(e.target.value); setEstado('limpo') }} />
        </div>
      </div>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginTop: 12, flexWrap: 'wrap', fontSize: 13, color: '#666' }}>
        <button type="button" style={{ ...botaoPrimario, opacity: mudou && estado !== 'salvando' ? 1 : 0.5 }} disabled={!mudou || estado === 'salvando'} onClick={salvar}>
          {estado === 'salvando' ? 'Salvando…' : 'Salvar'}
        </button>
        <span aria-live="polite">
          {estado === 'salvo' && !mudou && '✓ Salvo'}
          {!['limpo', 'salvando', 'salvo'].includes(estado) && <span role="alert" style={{ color: '#991b1b' }}>{estado}</span>}
          {estado === 'limpo' && !mudou && ficha.andamento_atualizado_em && `Atualizado em ${dataBR(ficha.andamento_atualizado_em.slice(0, 10))}`}
        </span>
      </div>
    </div>
  )
}

// ── Histórico de aportes e projetos patrocinados ────────────────────────────

function Historico({ ficha, isMobile }: { ficha: RouanetFicha; isMobile: boolean }) {
  const resumo = useMemo(() => resumoHistorico(ficha.doacoes), [ficha.doacoes])
  const projetos = useMemo(() => projetosPatrocinados(ficha.doacoes, ficha.projetos), [ficha.doacoes, ficha.projetos])
  const produtores = useMemo(() => produtoresQueMaisRecebem(ficha.doacoes, ficha.projetos), [ficha.doacoes, ficha.projetos])
  const [mostrar, setMostrar] = useState(30)

  if (ficha.doacoes.length === 0) {
    return (
      <div style={{ ...cartao, color: '#555', fontSize: 14 }}>
        Nenhum aporte desta empresa encontrado no MinC de 2019 em diante. Os valores que aparecem acima vieram das planilhas.
      </div>
    )
  }

  const maiorAno = Math.max(...resumo.porAno.map((a) => a.total), 1)
  const maiorMes = Math.max(...resumo.porMes, 1)
  const anoAtual = new Date().getFullYear()
  const diverge = ficha.total_2025 !== null && Math.abs(ficha.total_2025 - ficha.apoio_2025) > 1

  return (
    <>
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: 16 }}>
        <div style={cartao}>
          <h2 style={titulo}>Aportes por ano</h2>
          {resumo.porAno.map((a) => (
            <div key={a.ano} style={{ display: 'grid', gridTemplateColumns: '44px 1fr auto', gap: 8, alignItems: 'center', fontSize: 13, marginBottom: 6 }}>
              <span style={{ color: '#555' }}>{a.ano}</span>
              <div style={{ background: '#f0f0f0', borderRadius: 4, height: 14 }}>
                <div style={{ width: `${(a.total / maiorAno) * 100}%`, background: VERDE, height: '100%', borderRadius: 4, minWidth: a.total > 0 ? 2 : 0 }} />
              </div>
              <span style={{ color: '#1a1a1a', fontVariantNumeric: 'tabular-nums' }}>{formatarReais(a.total)}{a.ano >= anoAtual ? ' (parcial)' : ''}</span>
            </div>
          ))}
          {diverge && (
            <p style={{ fontSize: 12, color: '#8a5a00', background: '#fff3cd', borderRadius: 6, padding: 8, margin: '10px 0 0' }}>
              Em 2025 o MinC mostra {formatarReais(ficha.total_2025 ?? 0)} e a planilha {formatarReais(ficha.apoio_2025)}. A lista usa o valor da planilha.
            </p>
          )}
        </div>

        <div style={cartao}>
          <h2 style={titulo}>Quando costuma pagar</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gap: 4, alignItems: 'end', height: 90 }}>
            {resumo.porMes.map((v, i) => (
              <div key={MESES[i]} title={`${MESES[i]}: ${formatarReais(v)}`} style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', height: '100%' }}>
                <div style={{ height: `${(v / maiorMes) * 100}%`, background: v > 0 ? VERDE : 'transparent', borderRadius: '3px 3px 0 0', minHeight: v > 0 ? 2 : 0 }} />
              </div>
            ))}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gap: 4, fontSize: 11, color: '#777', textAlign: 'center', marginTop: 4 }}>
            {MESES.map((m) => <span key={m}>{m}</span>)}
          </div>
          <p style={{ fontSize: 12, color: '#777', margin: '10px 0 0' }}>Soma de todos os anos desde {resumo.porAno[0]?.ano}, por mês do recibo.</p>
        </div>
      </div>

      {produtores.length > 0 && (
        <div style={cartao}>
          <h2 style={titulo}>Produtores que mais recebem dela</h2>
          <ol style={{ margin: 0, paddingLeft: 20, fontSize: 14, color: '#444', lineHeight: 1.8 }}>
            {produtores.slice(0, 8).map((p) => (
              <li key={p.proponente}>
                <strong style={{ color: '#1a1a1a' }}>{p.proponente}</strong> · {formatarReais(p.total)} · {p.projetos} {p.projetos === 1 ? 'projeto' : 'projetos'}
              </li>
            ))}
          </ol>
        </div>
      )}

      <div style={cartao}>
        <h2 style={titulo}>Projetos patrocinados ({projetos.length}) · {ficha.doacoes.length} {ficha.doacoes.length === 1 ? 'aporte' : 'aportes'} desde {resumo.porAno[0]?.ano}</h2>
        {projetos.slice(0, mostrar).map((item) => (
          <ProjetoLinha key={item.pronac} nome={item.nome} pronac={item.pronac} total={item.total} aportes={item.aportes} primeiro={item.primeiro} ultimo={item.ultimo} projeto={item.projeto} />
        ))}
        {projetos.length > mostrar && (
          <button type="button" style={{ ...botao, marginTop: 12 }} onClick={() => setMostrar((n) => n + 50)}>
            Mostrar mais ({projetos.length - mostrar} restantes)
          </button>
        )}
      </div>
    </>
  )
}

function ProjetoLinha({ nome, pronac, total, aportes, primeiro, ultimo, projeto }: {
  nome: string; pronac: string; total: number; aportes: number; primeiro: string; ultimo: string; projeto: RouanetProjetoResumido | null
}) {
  const periodo = primeiro.slice(0, 7) === ultimo.slice(0, 7) ? mesAno(ultimo) : `${mesAno(primeiro)} a ${mesAno(ultimo)}`
  // resumo, situação e locais só são buscados quando a pessoa abre "mais sobre o projeto"
  const [detalhe, setDetalhe] = useState<RouanetProjetoDetalhe | 'carregando' | string | null>(null)
  const abrir = (aberto: boolean) => {
    if (!aberto || detalhe !== null) return
    setDetalhe('carregando')
    getRouanetProjectDetails(pronac).then((r) => setDetalhe('error' in r ? r.error : r))
  }
  const locais = typeof detalhe === 'object' && detalhe ? detalhe.locais.filter((l) => l.municipio !== projeto?.municipio) : []
  return (
    <div style={{ borderTop: '1px solid #eee', padding: '10px 0', fontSize: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'baseline', flexWrap: 'wrap' }}>
        <strong style={{ color: '#1a1a1a' }}>{nome}</strong>
        <span style={{ fontVariantNumeric: 'tabular-nums', color: '#1a1a1a', fontWeight: 600 }}>{formatarReais(total)}</span>
      </div>
      <div style={{ fontSize: 13, color: '#555', marginTop: 2 }}>
        {periodo}{aportes > 1 ? ` · ${aportes} aportes` : ''}
        {projeto?.proponente && <> · produtor: <strong style={{ fontWeight: 600 }}>{projeto.proponente}</strong>{projeto.municipio ? ` (${[projeto.municipio, projeto.uf].filter(Boolean).join('/')})` : ''}</>}
      </div>
      <div style={{ fontSize: 12, color: '#777', marginTop: 2 }}>
        {[projeto?.segmento_cultural, projeto?.enquadramento, `PRONAC ${pronac}`, projeto?.valor_captado != null ? `captou ${formatarReais(projeto.valor_captado)} no total` : null].filter(Boolean).join(' · ')}
      </div>
      {projeto && (
        <details style={{ marginTop: 4 }} onToggle={(e) => abrir(e.currentTarget.open)}>
          <summary style={{ fontSize: 12, color: '#555', cursor: 'pointer' }}>mais sobre o projeto</summary>
          <div style={{ fontSize: 13, color: '#444', marginTop: 6, lineHeight: 1.5 }}>
            {detalhe === 'carregando' && 'Carregando…'}
            {typeof detalhe === 'string' && detalhe !== 'carregando' && detalhe}
            {typeof detalhe === 'object' && detalhe && (
              <>
                {detalhe.resumo && <p style={{ margin: '0 0 6px' }}>{detalhe.resumo}</p>}
                {detalhe.situacao && <p style={{ margin: '0 0 6px' }}><strong>Situação no MinC:</strong> {detalhe.situacao}</p>}
                {locais.length > 0 && (
                  <p style={{ margin: 0 }}><strong>Onde acontece:</strong> {locais.slice(0, 30).map((l) => `${l.municipio}/${l.uf}`).join(', ')}{locais.length > 30 ? ` e mais ${locais.length - 30}` : ''}</p>
                )}
                {!detalhe.resumo && !detalhe.situacao && locais.length === 0 && 'Sem mais informações no MinC.'}
              </>
            )}
          </div>
        </details>
      )}
    </div>
  )
}
