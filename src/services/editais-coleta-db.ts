import 'server-only'

import { supabaseAdmin } from '@/lib/supabase-admin'
import { buscarPaginaPncp } from '@/lib/pncp-fetch'
import { urlPropostas } from '@/utils/pncp'
import type { Deps } from './editais-coleta'

function exigir(error: { message: string } | null, onde: string): void {
  if (error) throw new Error(`[editais] ${onde}: ${error.message}`)
}

/** As dependências reais da coleta: PNCP pela rede, cursor e editais no Supabase. */
export function depsDaColeta(): Deps {
  // Contadores da rodada em aberto, lidos junto com o cursor e somados em memória.
  const total = { paginas: 0, guardados: 0, excluidos_truks: 0, excluidos_ciencia: 0 }

  return {
    buscarPagina: (modalidade, pagina) => buscarPaginaPncp(urlPropostas(modalidade, pagina, new Date())),

    async lerCursor() {
      const { data, error } = await supabaseAdmin
        .from('pncp_coletas')
        .select('id, modalidade_idx, pagina, paginas, guardados, excluidos_truks, excluidos_ciencia')
        .is('concluida_em', null)
        .order('id', { ascending: true })
        .limit(1)
        .maybeSingle()
      exigir(error, 'ler cursor')
      if (!data) return null
      Object.assign(total, { paginas: data.paginas, guardados: data.guardados, excluidos_truks: data.excluidos_truks, excluidos_ciencia: data.excluidos_ciencia })
      return { rodada: data.id, modalidadeIdx: data.modalidade_idx, pagina: data.pagina }
    },

    async abrirRodada() {
      const { data, error } = await supabaseAdmin.from('pncp_coletas').insert({}).select('id').single()
      exigir(error, 'abrir rodada')
      // A Vercel pode entregar o mesmo agendamento duas vezes. Se duas chamadas abrirem
      // rodada ao mesmo tempo, vale a de id mais baixo: a outra apaga a sua e sai.
      const abertas = await supabaseAdmin.from('pncp_coletas').select('id').is('concluida_em', null).order('id', { ascending: true }).limit(1)
      exigir(abertas.error, 'conferir rodada aberta')
      const primeira = abertas.data?.[0]?.id
      if (primeira !== undefined && primeira !== data!.id) {
        const apagar = await supabaseAdmin.from('pncp_coletas').delete().eq('id', data!.id)
        exigir(apagar.error, 'desfazer rodada repetida')
        return null
      }
      return { rodada: data!.id, modalidadeIdx: 0, pagina: 1 }
    },

    // Não envia `estado` nem `visto_em`: a marcação manual e a data da primeira vez ficam como estão.
    async guardar(rodada, linhas) {
      const agora = new Date().toISOString()
      const { error } = await supabaseAdmin
        .from('pncp_editais')
        .upsert(linhas.map((l) => ({ ...l, ultima_rodada: rodada, atualizado_em: agora })), { onConflict: 'pncp_id' })
      exigir(error, 'guardar editais')
    },

    async avancar(cursor, soma) {
      total.paginas += soma.paginas
      total.guardados += soma.guardados
      total.excluidos_truks += soma.excluidosTruks
      total.excluidos_ciencia += soma.excluidosCiencia
      const { error } = await supabaseAdmin
        .from('pncp_coletas')
        .update({ modalidade_idx: cursor.modalidadeIdx, pagina: cursor.pagina, ...total, ultimo_erro: null, atualizada_em: new Date().toISOString() })
        .eq('id', cursor.rodada)
      exigir(error, 'gravar cursor')
    },

    async fecharRodada(rodada) {
      const agora = new Date().toISOString()
      const { error } = await supabaseAdmin.from('pncp_coletas').update({ concluida_em: agora, atualizada_em: agora }).eq('id', rodada)
      exigir(error, 'fechar rodada')
    },

    async registrarErro(rodada, mensagem) {
      const { error } = await supabaseAdmin
        .from('pncp_coletas')
        .update({ ultimo_erro: mensagem.slice(0, 300), atualizada_em: new Date().toISOString() })
        .eq('id', rodada)
      exigir(error, 'registrar erro')
    },

    agora: () => Date.now(),
    pausa: (ms) => new Promise((ok) => setTimeout(ok, ms)),
  }
}
