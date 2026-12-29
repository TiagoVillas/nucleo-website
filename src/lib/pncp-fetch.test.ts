import test from 'node:test'
import assert from 'node:assert/strict'
import { buscarPaginaPncp } from './pncp-fetch'

const resposta = (status: number, corpo?: unknown) => new Response(corpo === undefined ? null : JSON.stringify(corpo), { status })
function fila(...respostas: Array<Response | Error>) {
  const pausas: number[] = []
  let i = 0
  const f = (async () => { const r = respostas[i++]; if (r instanceof Error) throw r; return r }) as unknown as typeof fetch
  return { f, pausas, pausa: async (ms: number) => { pausas.push(ms) }, chamadas: () => i }
}

test('200 devolve os itens e o total de páginas', async () => {
  const m = fila(resposta(200, { data: [{ a: 1 }], totalPaginas: 14 }))
  assert.deepEqual(await buscarPaginaPncp('https://x', m.f, m.pausa), { itens: [{ a: 1 }], totalPaginas: 14 })
})

test('204 é página vazia', async () => {
  const m = fila(resposta(204))
  assert.deepEqual(await buscarPaginaPncp('https://x', m.f, m.pausa), { itens: [], totalPaginas: 0 })
})

test('corpo fora do formato vira página vazia', async () => {
  const m = fila(resposta(200, { data: 'oi' }))
  assert.deepEqual(await buscarPaginaPncp('https://x', m.f, m.pausa), { itens: [], totalPaginas: 0 })
})

test('429 e depois 200: tenta de novo, com uma pausa', async () => {
  const m = fila(resposta(429), resposta(200, { data: [], totalPaginas: 1 }))
  await buscarPaginaPncp('https://x', m.f, m.pausa)
  assert.equal(m.chamadas(), 2)
  assert.equal(m.pausas.length, 1)
})

test('falha de rede também tenta de novo', async () => {
  const m = fila(new Error('socket'), resposta(200, { data: [], totalPaginas: 1 }))
  await buscarPaginaPncp('https://x', m.f, m.pausa)
  assert.equal(m.chamadas(), 2)
})

test('duas falhas seguidas: desiste dizendo o motivo', async () => {
  const m = fila(resposta(429), resposta(503))
  await assert.rejects(() => buscarPaginaPncp('https://x', m.f, m.pausa), /PNCP respondeu 503/)
  assert.equal(m.chamadas(), 2)
})

test('erro do pedido (400) não tenta de novo', async () => {
  const m = fila(resposta(400), resposta(200, { data: [] }))
  await assert.rejects(() => buscarPaginaPncp('https://x', m.f, m.pausa), /PNCP respondeu 400/)
  assert.equal(m.chamadas(), 1)
})
