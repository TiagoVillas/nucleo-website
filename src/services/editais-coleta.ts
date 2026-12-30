// Um turno da coleta de editais: lê onde o turno anterior parou, segue pelo PNCP
// página a página e grava o cursor a cada página. Sem rede nem banco aqui: tudo
// chega por `Deps`, para dar para testar.
import { classificarEdital, type Aderencia } from '../utils/editais-regras'
import { paraEdital, PNCP_MODALIDADES, type EditalColetado } from '../utils/pncp'

export type Cursor = { rodada: number; modalidadeIdx: number; pagina: number }
/** Uma página do PNCP. Resposta 204 (sem conteúdo) chega como `{ itens: [], totalPaginas: 0 }`. */
export type Pagina = { itens: unknown[]; totalPaginas: number }
export type EditalClassificado = EditalColetado & { truks: Aderencia | null; ciencia: Aderencia | null }
export type Soma = { paginas: number; guardados: number; excluidosTruks: number; excluidosCiencia: number }

export type Deps = {
  buscarPagina(modalidade: number, pagina: number): Promise<Pagina>
  /** A rodada em aberto, se houver. */
  lerCursor(): Promise<Cursor | null>
  /** `null` quando outra chamada abriu a rodada primeiro: este turno não faz nada. */
  abrirRodada(): Promise<Cursor | null>
  guardar(rodada: number, linhas: EditalClassificado[]): Promise<void>
  /** Grava o novo cursor e soma os contadores da página lida. */
  avancar(cursor: Cursor, soma: Soma): Promise<void>
  fecharRodada(rodada: number): Promise<void>
  registrarErro(rodada: number, mensagem: string): Promise<void>
  agora(): number
  pausa(ms: number): Promise<void>
}

export type Resultado = { rodada: number; paginas: number; guardados: number; concluida: boolean; erro: string | null }

const PAUSA_ENTRE_PAGINAS_MS = 1500

export function classificarPagina(itens: unknown[]): { linhas: EditalClassificado[]; excluidosTruks: number; excluidosCiencia: number } {
  const porId = new Map<string, EditalClassificado>()
  let excluidosTruks = 0
  let excluidosCiencia = 0
  for (const bruto of itens) {
    const edital = paraEdital(bruto)
    if (!edital || porId.has(edital.pncp_id)) continue
    const c = classificarEdital(edital.objeto)
    if (c.excluido.includes('truks')) excluidosTruks++
    if (c.excluido.includes('ciencia')) excluidosCiencia++
    if (c.truks || c.ciencia) porId.set(edital.pncp_id, { ...edital, truks: c.truks, ciencia: c.ciencia })
  }
  return { linhas: [...porId.values()], excluidosTruks, excluidosCiencia }
}

export async function coletarFatia(deps: Deps, orcamentoMs: number): Promise<Resultado> {
  const inicio = deps.agora()
  const inicial = (await deps.lerCursor()) ?? (await deps.abrirRodada())
  if (!inicial) return { rodada: 0, paginas: 0, guardados: 0, concluida: false, erro: null }
  let cursor: Cursor = inicial
  const r: Resultado = { rodada: cursor.rodada, paginas: 0, guardados: 0, concluida: false, erro: null }

  while (true) {
    if (cursor.modalidadeIdx >= PNCP_MODALIDADES.length) {
      await deps.fecharRodada(cursor.rodada)
      r.concluida = true
      return r
    }
    if (deps.agora() - inicio >= orcamentoMs) return r

    let pagina: Pagina
    try {
      pagina = await deps.buscarPagina(PNCP_MODALIDADES[cursor.modalidadeIdx], cursor.pagina)
    } catch (e) {
      r.erro = e instanceof Error ? e.message : String(e)
      await deps.registrarErro(cursor.rodada, r.erro)
      return r
    }

    const { linhas, excluidosTruks, excluidosCiencia } = classificarPagina(pagina.itens)
    const acabouModalidade = pagina.itens.length === 0 || cursor.pagina >= pagina.totalPaginas
    const proximo: Cursor = acabouModalidade
      ? { rodada: cursor.rodada, modalidadeIdx: cursor.modalidadeIdx + 1, pagina: 1 }
      : { ...cursor, pagina: cursor.pagina + 1 }
    // Falha do banco também fica registrada na rodada, senão o motivo some.
    try {
      if (linhas.length) await deps.guardar(cursor.rodada, linhas)
      await deps.avancar(proximo, { paginas: 1, guardados: linhas.length, excluidosTruks, excluidosCiencia })
    } catch (e) {
      r.erro = e instanceof Error ? e.message : String(e)
      await deps.registrarErro(cursor.rodada, r.erro).catch(() => {})
      return r
    }
    cursor = proximo
    r.paginas++
    r.guardados += linhas.length

    if (cursor.modalidadeIdx < PNCP_MODALIDADES.length) await deps.pausa(PAUSA_ENTRE_PAGINAS_MS)
  }
}
