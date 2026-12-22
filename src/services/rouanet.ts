import 'server-only'

import { supabaseAdmin } from '@/lib/supabase-admin'
import type { RouanetFilters } from '@/types'
import { queryRouanetCompanies, queryRouanetExportCsv, queryRouanetFilterOptions } from './rouanet-queries'

// As tabelas `rouanet_*` têm RLS ligado e nenhuma policy: só o service_role
// lê. Quem chama estas funções PRECISA ter passado por `requireAdmin()`.

export const listRouanetCompanies = (filtros: RouanetFilters) => queryRouanetCompanies(supabaseAdmin, filtros)
export const getRouanetFilterOptions = () => queryRouanetFilterOptions(supabaseAdmin)
export const exportRouanetCompaniesCsv = (filtros: RouanetFilters) => queryRouanetExportCsv(supabaseAdmin, filtros)

// ── Ficha da empresa ────────────────────────────────────────────────────────
import type { RouanetAndamento } from '@/types'
import type { SalicDoacao, SalicProjeto } from '@/lib/salic'
import * as ficha from './rouanet-ficha'

export const getRouanetFicha = (cnpj: string) => ficha.queryRouanetFicha(supabaseAdmin, cnpj)
export const getPronacsDesconhecidos = (pronacs: string[]) => ficha.queryPronacsDesconhecidos(supabaseAdmin, pronacs)
export const gravarHistorico = (cnpj: string, doacoes: SalicDoacao[], projetos: SalicProjeto[]) =>
  ficha.gravarHistorico(supabaseAdmin, cnpj, doacoes, projetos)
export const salvarAndamento = (cnpj: string, andamento: RouanetAndamento, notas: string | null, por: string) =>
  ficha.salvarAndamento(supabaseAdmin, cnpj, andamento, notas, por)
export const salvarSegmento = (cnpj: string, macro: string | null, segmento: string | null) =>
  ficha.salvarSegmento(supabaseAdmin, cnpj, macro, segmento)
export const marcarPatrocinouNucleo = (cnpj: string, valor: boolean) => ficha.marcarPatrocinouNucleo(supabaseAdmin, cnpj, valor)
export const getProjetoDetalhe = (pronac: string) => ficha.queryProjetoDetalhe(supabaseAdmin, pronac)
export const gravarProjetos = (projetos: SalicProjeto[]) => ficha.gravarProjetos(supabaseAdmin, projetos)

// ── Panorama e oportunidades ────────────────────────────────────────────────
import * as panorama from './rouanet-panorama'

export const getPanorama = (filtro: unknown) => panorama.queryPanorama(supabaseAdmin, filtro)
export const getOportunidades = (tipo: unknown, filtro: unknown) => panorama.queryOportunidades(supabaseAdmin, tipo, filtro)
export const getOutraLei = (filtro: unknown) => panorama.queryOutraLei(supabaseAdmin, filtro)
