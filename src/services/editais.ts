import 'server-only'

import { supabaseAdmin } from '@/lib/supabase-admin'
import type { EditalEstado } from '@/types'
import { queryEditais, queryMarcarEdital } from './editais-queries'

// As tabelas `pncp_*` têm RLS ligado e nenhuma policy: só o service_role lê.
// Quem chama estas funções PRECISA ter passado por `requireAdmin()`.

export const listarEditais = (filtros: unknown) => queryEditais(supabaseAdmin, filtros)
export const marcarEdital = (pncpId: string, estado: EditalEstado) => queryMarcarEdital(supabaseAdmin, pncpId, estado)
