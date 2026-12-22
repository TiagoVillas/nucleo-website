'use server'

import { requireAdmin, NotAuthorizedError } from '@/lib/require-admin'
import * as rouanet from '@/services/rouanet'
import type { RouanetFilterOptions, RouanetFilters, RouanetListResult } from '@/types'

type Falha = { error: string }

// Server Actions são endpoints públicos: toda action começa por requireAdmin().
async function comoAdmin<T>(fn: () => Promise<T>, mensagem: string): Promise<T | Falha> {
  try {
    await requireAdmin()
    return await fn()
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
    async () => ({ filename: 'patrocinadores-rouanet-2025.csv', csv: await rouanet.exportRouanetCompaniesCsv(filtros) }),
    'Não foi possível gerar o arquivo.'
  )
}
