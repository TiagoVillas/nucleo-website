import 'server-only'

import { supabaseAdmin } from '@/lib/supabase-admin'
import type { RouanetFilters } from '@/types'
import { queryRouanetCompanies, queryRouanetExportCsv, queryRouanetFilterOptions } from './rouanet-queries'

// As tabelas `rouanet_*` têm RLS ligado e nenhuma policy: só o service_role
// lê. Quem chama estas funções PRECISA ter passado por `requireAdmin()`.

export const listRouanetCompanies = (filtros: RouanetFilters) => queryRouanetCompanies(supabaseAdmin, filtros)
export const getRouanetFilterOptions = () => queryRouanetFilterOptions(supabaseAdmin)
export const exportRouanetCompaniesCsv = (filtros: RouanetFilters) => queryRouanetExportCsv(supabaseAdmin, filtros)
