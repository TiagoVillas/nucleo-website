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

const ilegivel = () => new Response('<html>erro</html>', { status: 200 })

test('200 com corpo ilegível é falha, não página vazia: tenta de novo e desiste', async () => {
  const m = fila(ilegivel(), ilegivel())
  await assert.rejects(() => buscarPaginaPncp('https://x', m.f, m.pausa), /corpo ilegível/)
  assert.equal(m.chamadas(), 2)
})

test('200 sem a lista de itens também é falha', async () => {
  const m = fila(resposta(200, { data: 'oi' }), resposta(200, { erro: 'x' }))
  await assert.rejects(() => buscarPaginaPncp('https://x', m.f, m.pausa), /corpo ilegível/)
})

test('corpo ilegível e depois um bom: usa o bom', async () => {
  const m = fila(ilegivel(), resposta(200, { data: [{ a: 1 }], totalPaginas: 3 }))
  assert.deepEqual(await buscarPaginaPncp('https://x', m.f, m.pausa), { itens: [{ a: 1 }], totalPaginas: 3 })
})

test('lista vazia de verdade é página vazia', async () => {
  const m = fila(resposta(200, { data: [], totalPaginas: 0 }))
  assert.deepEqual(await buscarPaginaPncp('https://x', m.f, m.pausa), { itens: [], totalPaginas: 0 })
})

test('itens sem o total de páginas: não encerra a modalidade por conta própria', async () => {
  const m = fila(resposta(200, { data: [{ a: 1 }] }))
  const r = await buscarPaginaPncp('https://x', m.f, m.pausa)
  assert.equal(r.itens.length, 1)
  assert.ok(r.totalPaginas > 1_000_000)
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
