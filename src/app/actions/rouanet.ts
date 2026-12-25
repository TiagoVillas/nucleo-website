'use server'

import { requireAdmin, NotAuthorizedError } from '@/lib/require-admin'
import * as rouanet from '@/services/rouanet'
import type { RouanetFicha, RouanetFilterOptions, RouanetFilters, RouanetListResult, RouanetProjetoDetalhe } from '@/types'
import { validarHistorico } from '@/utils/rouanet-historico'
import type { Panorama } from '@/utils/rouanet-panorama'
import type { RouanetOportunidades, RouanetOutraLei } from '@/types'
import { cnpjValido, HistoricoVazioRecusado, sanearAndamento, sanearSegmento } from '@/services/rouanet-ficha'
import { anoValido } from '@/utils/rouanet-anos'

type Falha = { error: string }

// Server Actions são endpoints públicos: toda action começa por requireAdmin().
async function comoAdmin<T>(fn: (adminId: string) => Promise<T>, mensagem: string): Promise<T | Falha> {
  try {
    const adminId = await requireAdmin()
    return await fn(adminId)
  } catch (e) {
    if (e instanceof NotAuthorizedError) return { error: e.message }
    console.error('[rouanet]', e)
    return { error: mensagem }
  }
}

export async function listRouanetCompanies(filtros: RouanetFilters): Promise<RouanetListResult | Falha> {
  return comoAdmin(() => rouanet.listRouanetCompanies(filtros), 'Não foi possível carregar as empresas.')
}

export async function getRouanetFilterOptions(): Promise<RouanetFilterOptions | Falha> {
  return comoAdmin(() => rouanet.getRouanetFilterOptions(), 'Não foi possível carregar os filtros.')
}

export async function exportRouanetCompaniesCsv(
  filtros: RouanetFilters
): Promise<{ filename: string; csv: string } | Falha> {
  return comoAdmin(
    async () => ({ filename: `patrocinadores-rouanet-${anoValido(filtros?.ano)}.csv`, csv: await rouanet.exportRouanetCompaniesCsv(filtros) }),
    'Não foi possível gerar o arquivo.'
  )
}

// ── Ficha da empresa ────────────────────────────────────────────────────────

class Recusado extends Error {}
const recusar = (msg: string): never => { throw new Recusado(msg) }

/** Como `comoAdmin`, mas devolve ao usuário a mensagem de uma entrada recusada. */
async function comoAdminValidando<T>(fn: (adminId: string) => Promise<T>, mensagem: string): Promise<T | Falha> {
  return comoAdmin(async (adminId) => {
    try {
      return await fn(adminId)
    } catch (e) {
      if (e instanceof Recusado) return { error: e.message }
      throw e
    }
  }, mensagem)
}

export async function getRouanetCompany(cnpj: string): Promise<RouanetFicha | Falha> {
  return comoAdminValidando(async () => {
    if (!cnpjValido(cnpj)) recusar('CNPJ inválido.')
    return (await rouanet.getRouanetFicha(cnpj)) ?? recusar('Empresa não encontrada na base.')
  }, 'Não foi possível carregar a empresa.')
}

export async function getRouanetPronacsDesconhecidos(pronacs: string[]): Promise<string[] | Falha> {
  return comoAdmin(
    () => rouanet.getPronacsDesconhecidos(Array.isArray(pronacs) ? pronacs : []),
    'Não foi possível consultar os projetos.'
  )
}

/**
 * Recebe o histórico que o NAVEGADOR do admin buscou no Salic (a chamada leva
 * 20–47 s e estouraria o tempo de uma função). Valida tudo antes de gravar.
 */
export async function saveRouanetHistory(cnpj: string, doacoes: unknown, projetos: unknown): Promise<{ gravadas: number } | Falha> {
  return comoAdminValidando(async () => {
    const v = validarHistorico(cnpj, doacoes, projetos)
    if (!v.ok) return recusar(`Histórico recusado: ${v.erro}.`)
    try {
      return { gravadas: await rouanet.gravarHistorico(cnpj, v.doacoes, v.projetos) }
    } catch (e) {
      if (e instanceof HistoricoVazioRecusado) return recusar(`${e.message}.`)
      throw e
    }
  }, 'Não foi possível gravar o histórico.')
}

export async function saveRouanetAndamento(cnpj: string, andamento: string, notas: string | null): Promise<{ ok: true } | Falha> {
  return comoAdminValidando(async (adminId) => {
    const v = sanearAndamento(andamento, notas)
    if (!cnpjValido(cnpj) || !v) return recusar('Andamento ou anotações inválidos (anotações até 5.000 caracteres).')
    await rouanet.salvarAndamento(cnpj, v.andamento, v.notas, adminId)
    return { ok: true as const }
  }, 'Não foi possível salvar o andamento.')
}

export async function saveRouanetSegmento(cnpj: string, macro: string | null, segmento: string | null): Promise<{ ok: true } | Falha> {
  return comoAdminValidando(async () => {
    const v = sanearSegmento(macro, segmento)
    if (!cnpjValido(cnpj) || !v) return recusar('Informe o macro-segmento e o segmento, ou deixe os dois vazios.')
    await rouanet.salvarSegmento(cnpj, v.macro, v.segmento)
    return { ok: true as const }
  }, 'Não foi possível salvar o segmento.')
}

export async function setRouanetPatrocinouNucleo(cnpj: string, valor: boolean): Promise<{ ok: true } | Falha> {
  return comoAdminValidando(async () => {
    if (!cnpjValido(cnpj) || typeof valor !== 'boolean') return recusar('Dados inválidos.')
    await rouanet.marcarPatrocinouNucleo(cnpj, valor)
    return { ok: true as const }
  }, 'Não foi possível salvar.')
}

/** Dados de projetos em lotes pequenos (o corpo de uma server action é limitado a 1 MB). */
export async function saveRouanetProjects(cnpj: string, projetos: unknown): Promise<{ ok: true } | Falha> {
  return comoAdminValidando(async () => {
    const v = validarHistorico(cnpj, [], projetos)
    if (!v.ok) return recusar(`Projetos recusados: ${v.erro}.`)
    if (v.projetos.length > 100) return recusar('Envie no máximo 100 projetos por vez.')
    await rouanet.gravarProjetos(v.projetos)
    return { ok: true as const }
  }, 'Não foi possível gravar os projetos.')
}

export async function getRouanetProjectDetails(pronac: string): Promise<RouanetProjetoDetalhe | Falha> {
  return comoAdminValidando(
    async () => (await rouanet.getProjetoDetalhe(pronac)) ?? recusar('Sem mais informações guardadas sobre este projeto.'),
    'Não foi possível carregar o projeto.'
  )
}

// ── Panorama e oportunidades ────────────────────────────────────────────────

export async function getRouanetPanorama(filtro: { uf?: string; macro?: string; ano?: number }): Promise<Panorama | Falha> {
  return comoAdmin(() => rouanet.getPanorama(filtro), 'Não foi possível carregar o panorama.')
}

export async function getRouanetOportunidades(tipo: string, filtro: { uf?: string; macro?: string }): Promise<RouanetOportunidades | Falha> {
  return comoAdminValidando(
    async () => (await rouanet.getOportunidades(tipo, filtro)) ?? recusar('Lista desconhecida.'),
    'Não foi possível carregar a lista.'
  )
}

export async function getRouanetOutraLei(filtro: { uf?: string; macro?: string; lei?: string }): Promise<RouanetOutraLei | Falha> {
  return comoAdmin(() => rouanet.getOutraLei(filtro), 'Não foi possível carregar a lista.')
}
