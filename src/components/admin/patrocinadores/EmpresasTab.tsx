'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import {
  exportRouanetCompaniesCsv,
  getRouanetFilterOptions,
  listRouanetCompanies,
} from '@/app/actions/rouanet'
import { useIsMobile } from '@/hooks/useIsMobile'
import { ROUANET_ANDAMENTO_LABEL } from '@/types'
import type {
  RouanetAndamento,
  RouanetFilterOptions,
  RouanetFilters,
  RouanetListResult,
  RouanetSort,
} from '@/types'
import { formatarCnpj, formatarReais, parseValorBR } from '@/utils/rouanet-format'
import { filtrosDaUrl, mesclarFiltros, urlDosFiltros } from '@/utils/rouanet-url'
import { anoEhParcial, ROUANET_ANO_PADRAO, ROUANET_PARCIAL, rotuloAno, situacaoEm2026, type Recorte2025, type RouanetAno } from '@/utils/rouanet-anos'
import LocalEmpresa from './LocalEmpresa'
import SeletorAno from './SeletorAno'

const sortLabel = (ano: RouanetAno): Record<RouanetSort, string> => ({
  apoio_desc: `Maior apoio em ${ano}`,
  apoio_asc: `Menor apoio em ${ano}`,
  nome: 'Nome (A–Z)',
  variacao_desc: `Mais cresceu vs ${ano - 1}`,
  variacao_asc: `Mais encolheu vs ${ano - 1}`,
})

const ANDAMENTO_COR: Record<RouanetAndamento, { bg: string; fg: string }> = {
  nao_abordada: { bg: '#f1f1f1', fg: '#777' },
  em_conversa: { bg: '#e6f0ff', fg: '#1d4ed8' },
  proposta_enviada: { bg: '#fff4d6', fg: '#92600a' },
  fechou: { bg: '#e3f4d0', fg: '#3f6212' },
  recusou: { bg: '#fde2e2', fg: '#b91c1c' },
  nao_faz_sentido: { bg: '#f1f1f1', fg: '#999' },
}

const RECORTE_LABEL: Record<Recorte2025, string> = {
  entraram: 'Entraram em 2025',
  cresceram: 'Cresceram em 2025',
  encolheram: 'Encolheram em 2025',
}

const campo: React.CSSProperties = {
  width: '100%', padding: '8px 10px', border: '1px solid #ddd', borderRadius: 6,
  fontSize: 14, boxSizing: 'border-box', background: 'white', color: '#1a1a1a',
}
const rotulo: React.CSSProperties = { display: 'block', fontSize: 12, color: '#666', marginBottom: 4, fontWeight: 500 }
const botao: React.CSSProperties = {
  padding: '8px 14px', border: '1px solid #ddd', borderRadius: 6, background: 'white',
  fontSize: 14, cursor: 'pointer', color: '#333', whiteSpace: 'nowrap',
}
const selo = (bg: string, fg: string): React.CSSProperties => ({
  display: 'inline-block', padding: '2px 8px', borderRadius: 999, fontSize: 11,
  fontWeight: 600, background: bg, color: fg, whiteSpace: 'nowrap',
})

/** "R$ 3,31 bi", "R$ 12,4 mi", "R$ 850 mil" */
function abreviarReais(v: number): string {
  const f = (n: number, casas: number) => n.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas })
  if (v >= 1e9) return `R$ ${f(v / 1e9, 2)} bi`
  if (v >= 1e6) return `R$ ${f(v / 1e6, 1)} mi`
  if (v >= 1e3) return `R$ ${f(v / 1e3, 0)} mil`
  return formatarReais(v)
}

function Tendencia({ v, semDado }: { v: number | null; semDado: string }) {
  if (v === null) return <span style={{ color: '#bbb' }} title={semDado}>—</span>
  const pct = Math.round(v * 100)
  if (pct === 0) return <span style={{ color: '#777' }}>= 0%</span>
  const subiu = pct > 0
  return (
    <span style={{ color: subiu ? '#3f6212' : '#b91c1c', fontWeight: 600 }}>
      {subiu ? '▲ +' : '▼ '}{pct}%
    </span>
  )
}

export default function EmpresasTab() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const isMobile = useIsMobile()

  const filtros = useMemo(() => filtrosDaUrl(searchParams.toString()), [searchParams])

  const [opcoes, setOpcoes] = useState<RouanetFilterOptions | null>(null)
  const [recebido, setResultado] = useState<RouanetListResult | null>(null)
  // dados de outro ano nunca aparecem sob os rótulos do ano escolhido
  const resultado = recebido && recebido.ano === (filtros.ano ?? ROUANET_ANO_PADRAO) ? recebido : null
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState<string | null>(null)
  const [exportando, setExportando] = useState(false)
  const [tentativa, setTentativa] = useState(0)

  // guarda os filtros atuais para o "voltar" da ficha devolver a lista como estava

  // campos de texto têm estado próprio (digitação) e só vão para a URL depois
  const valorTxt = (v: number | null | undefined) => (v != null ? v.toLocaleString('pt-BR', { maximumFractionDigits: 2 }) : '')
  const [busca, setBusca] = useState(filtros.q ?? '')
  const [minTxt, setMinTxt] = useState(valorTxt(filtros.apoioMin))
  const [maxTxt, setMaxTxt] = useState(valorTxt(filtros.apoioMax))
  // último `q` que ESTE componente pôs na URL: distingue a nossa própria
  // mudança de uma mudança de fora (voltar/avançar, clique no menu lateral)
  const qEnviado = useRef(filtros.q ?? '')

  /**
   * Grava os filtros na URL. Usa history.replaceState (que o App Router
   * integra ao useSearchParams) em vez de router.replace: é síncrono, então
   * cada mudança parte da URL já atualizada pela anterior, e não refaz a
   * navegação no servidor a cada filtro.
   */
  const mudar = useCallback(
    (parcial: Partial<RouanetFilters>, manterPagina = false) => {
      const qs = mesclarFiltros(window.location.search, parcial, manterPagina)
      if (parcial.q !== undefined) qEnviado.current = parcial.q
      window.history.replaceState(null, '', qs ? `${pathname}?${qs}` : pathname)
    },
    [pathname]
  )

  // busca: aplica 400 ms depois de parar de digitar
  useEffect(() => {
    if (busca === qEnviado.current) return
    const t = setTimeout(() => mudar({ q: busca }), 400)
    return () => clearTimeout(t)
  }, [busca, mudar])

  // a URL mudou por fora: os campos de texto acompanham
  useEffect(() => {
    const q = filtros.q ?? ''
    if (q !== qEnviado.current) { qEnviado.current = q; setBusca(q) }
  }, [filtros.q])
  useEffect(() => { setMinTxt(valorTxt(filtros.apoioMin)) }, [filtros.apoioMin])
  useEffect(() => { setMaxTxt(valorTxt(filtros.apoioMax)) }, [filtros.apoioMax])

  useEffect(() => {
    getRouanetFilterOptions().then((r) => { if (!('error' in r)) setOpcoes(r) })
  }, [])

  const pedido = useRef(0)
  useEffect(() => {
    const id = ++pedido.current
    setCarregando(true)
    listRouanetCompanies(filtros)
      .then((r) => {
        if (id !== pedido.current) return // chegou resposta de um filtro antigo
        if ('error' in r) { setErro(r.error); return }
        // página fora do intervalo (ex.: estava na 40 e o filtro deixou 2): volta para a 1
        if (r.rows.length === 0 && r.total > 0 && (filtros.page ?? 1) > 1) { mudar({}); return }
        setErro(null)
        setResultado(r)
      })
      .catch(() => { if (id === pedido.current) setErro('Não foi possível carregar as empresas.') })
      .finally(() => { if (id === pedido.current) setCarregando(false) })
  }, [filtros, tentativa, mudar])

  const aplicarValor = (chave: 'apoioMin' | 'apoioMax', txt: string, set: (s: string) => void) => {
    const v = parseValorBR(txt)
    set(valorTxt(v))
    if (v !== (filtros[chave] ?? null)) mudar({ [chave]: v })
  }

  const ano = filtros.ano ?? ROUANET_ANO_PADRAO
  const SORT_LABEL = sortLabel(ano)
  const apoioDe = (r: RouanetListResult['rows'][number]) => (ano === 2026 ? r.apoio_2026 : r.apoio_2025)
  // a busca acha empresas de qualquer ano; quem não aportou no ano escolhido aparece sem valor
  const valorDe = (r: RouanetListResult['rows'][number]) => (apoioDe(r) > 0 ? formatarReais(apoioDe(r)) : `sem aporte em ${ano}`)
  const variacaoDe = (r: RouanetListResult['rows'][number]) => (ano === 2026 ? r.variacao_2026 : r.variacao_2025_planilha)
  const anterior = ano - 1
  const apoioAnterior = (r: RouanetListResult['rows'][number]) => (ano === 2026 ? r.apoio_2025 : r.apoio_2024)
  // sem aporte no ano anterior: entrou agora ou, em 2026, pode ter voltado depois de um ano fora
  const chegada = (r: RouanetListResult['rows'][number]) => {
    if (apoioDe(r) <= 0) return null
    if (ano === 2025) return 'entrou em 2025'
    return situacaoEm2026(r) === 'voltou' ? 'voltou em 2026' : 'nova em 2026'
  }
  const semVariacao = `Não aportou em ${anterior}`
  const explicaVariacao = ano === 2026
    ? `Apoio de 2026${ROUANET_PARCIAL ? ` (até ${ROUANET_PARCIAL.ate})` : ''} sobre o de 2025, pelas planilhas`
    : 'Apoio de 2025 sobre o de 2024, pelas planilhas'

  const limpar = () => {
    qEnviado.current = ''
    setBusca(''); setMinTxt(''); setMaxTxt('')
    const resto = urlDosFiltros({ ano })
    window.history.replaceState(null, '', resto ? `${pathname}?${resto}` : pathname)
  }

  const exportar = async () => {
    setExportando(true)
    try {
      const r = await exportRouanetCompaniesCsv(filtros)
      if ('error' in r) { setErro(r.error); return }
      const url = URL.createObjectURL(new Blob([r.csv], { type: 'text/csv;charset=utf-8' }))
      const a = document.createElement('a')
      a.href = url; a.download = r.filename
      document.body.appendChild(a); a.click(); a.remove()
      URL.revokeObjectURL(url)
    } finally {
      setExportando(false)
    }
  }

  const segmentos = opcoes?.macros.find((m) => m.macro === filtros.macro)?.segmentos ?? []
  const cidades = opcoes?.ufs.find((u) => u.uf === filtros.uf)?.cidades ?? []
  const temFiltro = urlDosFiltros({ ...filtros, ano: ROUANET_ANO_PADRAO, page: 1, sort: 'apoio_desc' }) !== ''
  const paginas = resultado ? Math.max(1, Math.ceil(resultado.total / resultado.pageSize)) : 1
  const pagina = filtros.page ?? 1

  return (
    <div>
      <SeletorAno ano={ano} mudar={(a) => mudar({ ano: a, soNovas: false, sem2026: false, recorte2025: undefined })} />
      {/* ── Filtros ── */}
      <div style={{ background: 'white', border: '1px solid #e0e0e0', borderRadius: 8, padding: 16, marginBottom: 16 }}>
        <div style={{ marginBottom: 12 }}>
          <label style={rotulo} htmlFor="pat-busca">Buscar por nome ou CNPJ</label>
          <input id="pat-busca" style={campo} value={busca} onChange={(e) => setBusca(e.target.value)}
            placeholder="Ex.: Romagnole ou 78.958.717/0001-38" />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr 1fr' : 'repeat(4, 1fr)', gap: 12 }}>
          <div>
            <label style={rotulo} htmlFor="pat-macro">Macro-segmento</label>
            <select id="pat-macro" style={campo} value={filtros.macro ?? ''} onChange={(e) => mudar({ macro: e.target.value, segmento: '' })}>
              <option value="">Todos</option>
              {opcoes?.macros.map((m) => <option key={m.macro} value={m.macro}>{m.macro}</option>)}
            </select>
          </div>
          <div>
            <label style={rotulo} htmlFor="pat-seg">Segmento</label>
            <select id="pat-seg" style={campo} value={filtros.segmento ?? ''} disabled={!filtros.macro} onChange={(e) => mudar({ segmento: e.target.value })}>
              <option value="">{filtros.macro ? 'Todos' : 'Escolha o macro-segmento'}</option>
              {segmentos.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label style={rotulo} htmlFor="pat-uf">UF</label>
            <select id="pat-uf" style={campo} value={filtros.uf ?? ''} onChange={(e) => mudar({ uf: e.target.value, cidade: '' })}>
              <option value="">Todas</option>
              {opcoes?.ufs.map((u) => <option key={u.uf} value={u.uf}>{u.uf}</option>)}
            </select>
          </div>
          <div>
            <label style={rotulo} htmlFor="pat-cidade">Cidade</label>
            <select id="pat-cidade" style={campo} value={filtros.cidade ?? ''} disabled={!filtros.uf} onChange={(e) => mudar({ cidade: e.target.value })}>
              <option value="">{filtros.uf ? 'Todas' : 'Escolha a UF'}</option>
              {cidades.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label style={rotulo} htmlFor="pat-min">Apoio {ano} de (R$)</label>
            <input id="pat-min" style={campo} inputMode="decimal" value={minTxt} placeholder="ex.: 100.000"
              onChange={(e) => setMinTxt(e.target.value)} onBlur={() => aplicarValor('apoioMin', minTxt, setMinTxt)}
              onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }} />
          </div>
          <div>
            <label style={rotulo} htmlFor="pat-max">até (R$)</label>
            <input id="pat-max" style={campo} inputMode="decimal" value={maxTxt} placeholder="ex.: 1.000.000"
              onChange={(e) => setMaxTxt(e.target.value)} onBlur={() => aplicarValor('apoioMax', maxTxt, setMaxTxt)}
              onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }} />
          </div>
          <div>
            <label style={rotulo} htmlFor="pat-and">Andamento</label>
            <select id="pat-and" style={campo} value={filtros.andamento ?? ''} onChange={(e) => mudar({ andamento: (e.target.value || undefined) as RouanetAndamento | undefined })}>
              <option value="">Todos</option>
              {(Object.keys(ROUANET_ANDAMENTO_LABEL) as RouanetAndamento[]).map((a) => <option key={a} value={a}>{ROUANET_ANDAMENTO_LABEL[a]}</option>)}
            </select>
          </div>
          <div>
            <label style={rotulo} htmlFor="pat-sort">Ordenar por</label>
            <select id="pat-sort" style={campo} value={filtros.sort ?? 'apoio_desc'} onChange={(e) => mudar({ sort: e.target.value as RouanetSort })}>
              {(Object.keys(SORT_LABEL) as RouanetSort[]).map((s) => <option key={s} value={s}>{SORT_LABEL[s]}</option>)}
            </select>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 16, marginTop: 14 }}>
          <label style={{ fontSize: 13, color: '#444', display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
            <input type="checkbox" checked={!!filtros.soNucleo} onChange={(e) => mudar({ soNucleo: e.target.checked })} />
            Só quem já patrocinou o Núcleo
          </label>
          <label style={{ fontSize: 13, color: '#444', display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
            <input type="checkbox" checked={!!filtros.incluirPF} onChange={(e) => mudar({ incluirPF: e.target.checked })} />
            Incluir pessoas físicas (MEI)
          </label>
          {ano === 2026 ? (
            <label style={{ fontSize: 13, color: '#444', display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
              <input type="checkbox" checked={!!filtros.soNovas} onChange={(e) => mudar({ soNovas: e.target.checked })} />
              Só novas em 2026 (não aportaram em 2025)
            </label>
          ) : (
            <>
              <label style={{ fontSize: 13, color: '#444', display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                <input type="checkbox" checked={!!filtros.sem2026} onChange={(e) => mudar({ sem2026: e.target.checked })} />
                Só quem ainda não aportou em 2026
              </label>
              <label style={{ fontSize: 13, color: '#444', display: 'flex', alignItems: 'center', gap: 6 }}>
                Em relação a 2024
                <select style={{ ...campo, width: 'auto', padding: '6px 8px', fontSize: 13 }} value={filtros.recorte2025 ?? ''} onChange={(e) => mudar({ recorte2025: (e.target.value || undefined) as Recorte2025 | undefined })}>
                  <option value="">Todas</option>
                  {(Object.keys(RECORTE_LABEL) as Recorte2025[]).map((r) => <option key={r} value={r}>{RECORTE_LABEL[r]}</option>)}
                </select>
              </label>
            </>
          )}
          <div style={{ marginLeft: isMobile ? 0 : 'auto', display: 'flex', gap: 8 }}>
            {temFiltro && <button type="button" style={botao} onClick={limpar}>Limpar filtros</button>}
            <button type="button" style={{ ...botao, opacity: exportando ? 0.6 : 1 }} disabled={exportando} onClick={exportar}>
              {exportando ? 'Gerando…' : 'Exportar CSV'}
            </button>
          </div>
        </div>
      </div>

      {/* ── Resultado ── */}
      {erro && (
        <div role="alert" style={{ background: '#fde2e2', color: '#991b1b', border: '1px solid #f5b5b5', borderRadius: 8, padding: 12, marginBottom: 12, fontSize: 14, display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <span>{erro}</span>
          <button type="button" style={botao} onClick={() => { setErro(null); setTentativa((t) => t + 1) }}>Tentar de novo</button>
        </div>
      )}

      {resultado && (
        <p style={{ fontSize: 14, color: '#444', marginBottom: 10 }} aria-live="polite">
          <strong>{resultado.total.toLocaleString('pt-BR')}</strong> {resultado.total === 1 ? 'empresa' : 'empresas'}
          {' · '}<strong>{abreviarReais(resultado.somaApoio)}</strong> em {rotuloAno(ano)}
        </p>
      )}

      {!resultado && carregando && <p style={{ color: '#777', fontSize: 14 }}>Carregando empresas…</p>}

      {resultado && resultado.total === 0 && (
        <div style={{ background: 'white', border: '1px solid #e0e0e0', borderRadius: 8, padding: 32, textAlign: 'center', color: '#666', fontSize: 14 }}>
          Nenhuma empresa com esses filtros.
          <div style={{ marginTop: 12 }}><button type="button" style={botao} onClick={limpar}>Limpar filtros</button></div>
        </div>
      )}

      {resultado && resultado.rows.length > 0 && (
        <div style={{ opacity: carregando ? 0.5 : 1, transition: 'opacity 0.15s' }}>
          {isMobile ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {resultado.rows.map((r) => (
                <div key={r.cnpj} style={{ background: 'white', border: '1px solid #e0e0e0', borderRadius: 8, padding: 12 }}>
                  <Link href={`/admin/patrocinadores/${r.cnpj}`} style={{ fontWeight: 600, color: '#1a1a1a', textDecoration: 'none', fontSize: 14 }}>{r.nome}</Link>
                  <div style={{ fontSize: 12, color: '#888', marginTop: 2 }}>{formatarCnpj(r.cnpj)} · <LocalEmpresa empresa={r} /></div>
                  <div style={{ fontSize: 13, color: '#444', marginTop: 6 }}>{[r.macro_efetivo, r.segmento_efetivo].filter(Boolean).join(' · ') || 'Sem segmento'}</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginTop: 8 }}>
                    <strong style={{ fontSize: 15 }}>{valorDe(r)}</strong>
                    {(apoioAnterior(r) > 0 || chegada(r)) && <span style={{ fontSize: 12, color: '#666' }}>{apoioAnterior(r) > 0 ? `${anterior}: ${formatarReais(apoioAnterior(r))}` : chegada(r)}</span>}
                    {ano === 2026 && r.apoio_2024 > 0 && <span style={{ fontSize: 12, color: '#666' }}>2024: {formatarReais(r.apoio_2024)}</span>}
                    <span style={{ fontSize: 12 }}><Tendencia v={variacaoDe(r)} semDado={semVariacao} /></span>
                    <span style={selo(ANDAMENTO_COR[r.andamento].bg, ANDAMENTO_COR[r.andamento].fg)}>{ROUANET_ANDAMENTO_LABEL[r.andamento]}</span>
                    {r.revisar && <span style={selo('#fff4d6', '#92600a')}>revisar</span>}
                    {r.patrocinou_nucleo && <span style={selo('#e3f4d0', '#3f6212')}>Núcleo</span>}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ background: 'white', border: '1px solid #e0e0e0', borderRadius: 8, overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                <thead>
                  <tr style={{ textAlign: 'left', color: '#666', fontSize: 12, borderBottom: '1px solid #e0e0e0' }}>
                    <th style={{ padding: '10px 14px', fontWeight: 600 }}>Empresa</th>
                    <th style={{ padding: '10px 14px', fontWeight: 600, textAlign: 'right' }}>Apoio {ano}{anoEhParcial(ano) ? ' (parcial)' : ''}</th>
                    <th style={{ padding: '10px 14px', fontWeight: 600, textAlign: 'right' }}>Apoio {anterior}</th>
                    <th style={{ padding: '10px 14px', fontWeight: 600 }}>Segmento</th>
                    <th style={{ padding: '10px 14px', fontWeight: 600 }}>Cidade / UF</th>
                    <th style={{ padding: '10px 14px', fontWeight: 600 }} title={explicaVariacao}>Tendência</th>
                    <th style={{ padding: '10px 14px', fontWeight: 600 }}>Andamento</th>
                  </tr>
                </thead>
                <tbody>
                  {resultado.rows.map((r) => (
                    <tr key={r.cnpj} style={{ borderBottom: '1px solid #f0f0f0' }}>
                      <td style={{ padding: '10px 14px', maxWidth: 340 }}>
                        <Link href={`/admin/patrocinadores/${r.cnpj}`} style={{ fontWeight: 600, color: '#1a1a1a', textDecoration: 'none' }}>{r.nome}</Link>
                        {r.patrocinou_nucleo && <span style={{ ...selo('#e3f4d0', '#3f6212'), marginLeft: 8 }}>Núcleo</span>}
                        <div style={{ fontSize: 12, color: '#999', marginTop: 2 }}>{formatarCnpj(r.cnpj)}</div>
                      </td>
                      <td style={{ padding: '10px 14px', textAlign: 'right', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{valorDe(r)}</td>
                      <td style={{ padding: '10px 14px', textAlign: 'right', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', color: '#666' }}>
                        {apoioAnterior(r) > 0 ? formatarReais(apoioAnterior(r)) : chegada(r) ? <span style={selo('#e6f0ff', '#1d4ed8')}>{chegada(r)}</span> : '—'}
                        {ano === 2026 && r.apoio_2024 > 0 && <div style={{ fontSize: 12, color: '#777', marginTop: 2 }}>2024: {formatarReais(r.apoio_2024)}</div>}
                      </td>
                      <td style={{ padding: '10px 14px' }}>
                        <div style={{ fontSize: 12, color: '#888' }}>{r.macro_efetivo ?? '—'}</div>
                        <div>
                          {r.segmento_efetivo ?? 'Sem segmento'}
                          {r.revisar && <span style={{ ...selo('#fff4d6', '#92600a'), marginLeft: 8 }} title="O CNAE pode não refletir o negócio real">revisar</span>}
                        </div>
                      </td>
                      <td style={{ padding: '10px 14px' }}><LocalEmpresa empresa={r} formato="bloco" vazio="—" /></td>
                      <td style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}><Tendencia v={variacaoDe(r)} semDado={semVariacao} /></td>
                      <td style={{ padding: '10px 14px' }}>
                        <span style={selo(ANDAMENTO_COR[r.andamento].bg, ANDAMENTO_COR[r.andamento].fg)}>{ROUANET_ANDAMENTO_LABEL[r.andamento]}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {paginas > 1 && (
            <nav aria-label="Paginação" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12, marginTop: 16, fontSize: 14, color: '#555' }}>
              <button type="button" style={{ ...botao, opacity: pagina <= 1 ? 0.4 : 1 }} disabled={pagina <= 1} onClick={() => mudar({ page: pagina - 1 }, true)}>‹ Anterior</button>
              <span>Página {pagina} de {paginas.toLocaleString('pt-BR')}</span>
              <button type="button" style={{ ...botao, opacity: pagina >= paginas ? 0.4 : 1 }} disabled={pagina >= paginas} onClick={() => mudar({ page: pagina + 1 }, true)}>Próxima ›</button>
            </nav>
          )}
        </div>
      )}
    </div>
  )
}
