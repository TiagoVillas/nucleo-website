import test from 'node:test'
import assert from 'node:assert/strict'
import { coletarFatia, type Cursor, type Deps, type Pagina } from './editais-coleta'
import { PNCP_MODALIDADES } from '../utils/pncp'

const item = (id: string, objeto: string) => ({
  numeroControlePNCP: id, sequencialCompra: 1, anoCompra: 2026,
  orgaoEntidade: { cnpj: '46596151000155', esferaId: 'M', razaoSocial: 'MUNICIPIO X' },
  unidadeOrgao: { municipioNome: 'X' }, modalidadeNome: 'Credenciamento', objetoCompra: objeto,
  dataEncerramentoProposta: '2027-02-19T08:30:00', valorTotalEstimado: 0,
})
const TEATRO = 'Contratação de espetáculos teatrais para as escolas'
const NADA = 'Aquisição de ervilha em conserva'
const OBRA = 'Reforma do teatro municipal'

function mundo(paginas: (modalidade: number, pagina: number) => Pagina | Error, cursor: Cursor | null = null) {
  const log: string[] = []
  const guardados: Array<{ rodada: number; ids: string[]; truks: unknown[] }> = []
  const somas: Array<{ paginas: number; guardados: number; excluidosTruks: number; excluidosCiencia: number }> = []
  let relogio = 0
  let atual = cursor
  const deps: Deps = {
    async buscarPagina(m, p) { log.push(`buscar ${m}/${p}`); relogio += 10_000; const r = paginas(m, p); if (r instanceof Error) throw r; return r },
    async lerCursor() { return atual },
    async abrirRodada() { log.push('abrir'); atual = { rodada: 7, modalidadeIdx: 0, pagina: 1 }; return atual },
    async guardar(rodada, linhas) { guardados.push({ rodada, ids: linhas.map((l) => l.pncp_id), truks: linhas.map((l) => l.truks) }) },
    async avancar(c, soma) { atual = c; somas.push(soma); log.push(`cursor ${c.modalidadeIdx}/${c.pagina}`) },
    async fecharRodada(r) { log.push(`fechar ${r}`); atual = null },
    async registrarErro(r, m) { log.push(`erro ${r}: ${m}`) },
    agora: () => relogio,
    pausa: async () => {},
  }
  return { deps, log, guardados, somas, cursor: () => atual }
}
const vazia: Pagina = { itens: [], totalPaginas: 0 }

test('sem rodada aberta, abre uma e começa na primeira modalidade, página 1', async () => {
  const m = mundo(() => vazia)
  await coletarFatia(m.deps, 240_000)
  assert.equal(m.log[0], 'abrir')
  assert.equal(m.log[1], `buscar ${PNCP_MODALIDADES[0]}/1`)
})

test('só guarda o que tem aderência, com a classificação junto', async () => {
  const m = mundo((mod, p) => (mod === 12 && p === 1 ? { itens: [item('a', TEATRO), item('b', NADA), item('c', OBRA), null, item('a', TEATRO)], totalPaginas: 1 } : vazia))
  const r = await coletarFatia(m.deps, 240_000)
  assert.deepEqual(m.guardados, [{ rodada: 7, ids: ['a'], truks: ['alta'] }])
  assert.equal(r.guardados, 1)
  assert.equal(m.somas[0].excluidosTruks, 1)
  assert.equal(m.somas[0].guardados, 1)
  assert.equal(m.somas[0].paginas, 1)
})

test('percorre as páginas de uma modalidade e passa à seguinte', async () => {
  const m = mundo((mod) => (mod === 12 ? { itens: [item('a', NADA)], totalPaginas: 2 } : vazia))
  await coletarFatia(m.deps, 240_000)
  assert.deepEqual(m.log.slice(1, 6), ['buscar 12/1', 'cursor 0/2', 'buscar 12/2', 'cursor 1/1', `buscar ${PNCP_MODALIDADES[1]}/1`])
})

test('página vazia encerra a modalidade, não é erro', async () => {
  const m = mundo(() => vazia)
  const r = await coletarFatia(m.deps, 240_000)
  assert.equal(r.erro, null)
  assert.equal(r.concluida, true)
  assert.equal(m.log.at(-1), 'fechar 7')
  assert.equal(r.paginas, PNCP_MODALIDADES.length)
})

test('retoma do cursor gravado', async () => {
  const m = mundo(() => vazia, { rodada: 3, modalidadeIdx: PNCP_MODALIDADES.length - 1, pagina: 5 })
  const r = await coletarFatia(m.deps, 240_000)
  assert.deepEqual(m.log, [`buscar 6/5`, `cursor ${PNCP_MODALIDADES.length}/1`, 'fechar 3'])
  assert.equal(r.rodada, 3)
})

test('orçamento esgotado: para com o cursor na página seguinte à última lida', async () => {
  const m = mundo(() => ({ itens: [item('a', NADA)], totalPaginas: 99 }))
  const r = await coletarFatia(m.deps, 25_000) // cada busca custa 10 s no relógio falso
  assert.equal(r.paginas, 3)
  assert.equal(r.concluida, false)
  assert.deepEqual(m.cursor(), { rodada: 7, modalidadeIdx: 0, pagina: 4 })
})

test('erro na busca: registra, não avança o cursor e devolve o erro', async () => {
  const m = mundo((_, p) => (p === 2 ? new Error('PNCP 429') : { itens: [], totalPaginas: 9 }), { rodada: 3, modalidadeIdx: 0, pagina: 1 })
  // página 1 vem sem itens mas totalPaginas 9: vazia encerra a modalidade
  const r = await coletarFatia(m.deps, 240_000)
  assert.equal(r.erro, null)
  const m2 = mundo((_, p) => (p === 2 ? new Error('PNCP 429') : { itens: [item('a', NADA)], totalPaginas: 9 }), { rodada: 3, modalidadeIdx: 0, pagina: 1 })
  const r2 = await coletarFatia(m2.deps, 240_000)
  assert.equal(r2.erro, 'PNCP 429')
  assert.equal(r2.concluida, false)
  assert.deepEqual(m2.cursor(), { rodada: 3, modalidadeIdx: 0, pagina: 2 })
  assert.equal(m2.log.at(-1), 'erro 3: PNCP 429')
})

test('rodada já no fim só fecha, sem buscar', async () => {
  const m = mundo(() => vazia, { rodada: 3, modalidadeIdx: PNCP_MODALIDADES.length, pagina: 1 })
  const r = await coletarFatia(m.deps, 240_000)
  assert.deepEqual(m.log, ['fechar 3'])
  assert.equal(r.concluida, true)
})

test('falha ao guardar: registra o erro, não avança o cursor e devolve o erro', async () => {
  const m = mundo(() => ({ itens: [item('a', TEATRO)], totalPaginas: 9 }), { rodada: 3, modalidadeIdx: 0, pagina: 4 })
  m.deps.guardar = async () => { throw new Error('banco recusou') }
  const r = await coletarFatia(m.deps, 240_000)
  assert.equal(r.erro, 'banco recusou')
  assert.deepEqual(m.cursor(), { rodada: 3, modalidadeIdx: 0, pagina: 4 })
  assert.equal(m.log.at(-1), 'erro 3: banco recusou')
})

test('outra chamada abriu a rodada primeiro: este turno sai sem buscar nada', async () => {
  const m = mundo(() => vazia)
  m.deps.abrirRodada = async () => null
  const r = await coletarFatia(m.deps, 240_000)
  assert.deepEqual(r, { rodada: 0, paginas: 0, guardados: 0, concluida: false, erro: null })
  assert.deepEqual(m.log, [])
})
