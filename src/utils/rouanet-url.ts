import type { RouanetAndamento, RouanetFilters, RouanetSort } from '@/types'
import { anoValido, recorte2025Valido, ROUANET_ANO_PADRAO } from './rouanet-anos'

// Os filtros da lista de patrocinadores vivem na URL (para o "voltar" da ficha
// manter a lista onde estava). Estas funções são a única tradução filtros ↔ URL.

export function filtrosDaUrl(search: string): RouanetFilters {
  const sp = new URLSearchParams(search)
  const num = (k: string) => {
    const v = sp.get(k)
    return v && Number.isFinite(Number(v)) ? Number(v) : null
  }
  return {
    ano: anoValido(sp.get('ano')),
    q: sp.get('q') ?? '',
    macro: sp.get('macro') ?? '',
    segmento: sp.get('segmento') ?? '',
    uf: sp.get('uf') ?? '',
    cidade: sp.get('cidade') ?? '',
    apoioMin: num('min'),
    apoioMax: num('max'),
    andamento: (sp.get('andamento') as RouanetAndamento) || undefined,
    soNucleo: sp.get('nucleo') === '1',
    incluirPF: sp.get('pf') === '1',
    soNovas: sp.get('novas') === '1',
    sem2026: sp.get('sem2026') === '1',
    recorte2025: recorte2025Valido(sp.get('em2025')),
    sort: (sp.get('sort') as RouanetSort) || 'apoio_desc',
    page: Math.max(1, Math.trunc(Number(sp.get('page')) || 1)),
  }
}

export function urlDosFiltros(f: RouanetFilters): string {
  const sp = new URLSearchParams()
  if (f.ano && f.ano !== ROUANET_ANO_PADRAO) sp.set('ano', String(f.ano))
  if (f.q) sp.set('q', f.q)
  if (f.macro) sp.set('macro', f.macro)
  if (f.segmento) sp.set('segmento', f.segmento)
  if (f.uf) sp.set('uf', f.uf)
  if (f.cidade) sp.set('cidade', f.cidade)
  if (f.apoioMin != null) sp.set('min', String(f.apoioMin))
  if (f.apoioMax != null) sp.set('max', String(f.apoioMax))
  if (f.andamento) sp.set('andamento', f.andamento)
  if (f.soNucleo) sp.set('nucleo', '1')
  if (f.incluirPF) sp.set('pf', '1')
  if (f.soNovas) sp.set('novas', '1')
  if (f.sem2026) sp.set('sem2026', '1')
  if (f.recorte2025) sp.set('em2025', f.recorte2025)
  if (f.sort && f.sort !== 'apoio_desc') sp.set('sort', f.sort)
  if (f.page && f.page > 1) sp.set('page', String(f.page))
  return sp.toString()
}

/**
 * Aplica uma mudança sobre a URL ATUAL e devolve a nova query string.
 * Partir sempre da URL do momento (e não de um retrato dos filtros guardado
 * num render anterior) é o que impede duas mudanças seguidas de se anularem.
 * Mudar filtro ou ordenação volta para a página 1; `manterPagina` é para a
 * própria paginação.
 */
export function mesclarFiltros(searchAtual: string, parcial: Partial<RouanetFilters>, manterPagina = false): string {
  const atual = filtrosDaUrl(searchAtual)
  return urlDosFiltros({ ...atual, ...parcial, page: manterPagina ? parcial.page ?? atual.page : 1 })
}

/** Chave da sessionStorage onde a lista guarda os filtros atuais, para a ficha saber voltar. */
export const CHAVE_FILTROS_LISTA = 'rouanet-lista-filtros'
