'use server'

import { requireAdmin, NotAuthorizedError } from '@/lib/require-admin'
import * as editais from '@/services/editais'
import { estadoValido, pncpIdValido } from '@/services/editais-queries'
import type { EditaisResultado } from '@/types'

type Falha = { error: string }

// Server Actions são endpoints públicos: toda action começa por requireAdmin().
async function comoAdmin<T>(fn: () => Promise<T>, mensagem: string): Promise<T | Falha> {
  try {
    await requireAdmin()
    return await fn()
  } catch (e) {
    if (e instanceof NotAuthorizedError) return { error: e.message }
    console.error('[editais]', e)
    return { error: mensagem }
  }
}

export async function listarEditais(filtros: unknown): Promise<EditaisResultado | Falha> {
  return comoAdmin(() => editais.listarEditais(filtros), 'Não foi possível carregar os editais.')
}

export async function marcarEdital(pncpId: unknown, estado: unknown): Promise<{ ok: true } | Falha> {
  return comoAdmin(async () => {
    const valido = estadoValido(estado)
    if (!pncpIdValido(pncpId) || !valido) return { error: 'Marcação inválida.' }
    await editais.marcarEdital(pncpId, valido)
    return { ok: true as const }
  }, 'Não foi possível salvar a marcação.')
}
