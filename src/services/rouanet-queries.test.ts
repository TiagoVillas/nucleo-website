import test from 'node:test'
import assert from 'node:assert/strict'
import { sanearFiltros } from './rouanet-queries'

test('página inválida vira 1', () => {
  assert.equal(sanearFiltros({ page: 0 }).page, 1)
  assert.equal(sanearFiltros({ page: -3 }).page, 1)
  assert.equal(sanearFiltros({ page: 2.5 }).page, 1)
  assert.equal(sanearFiltros({ page: 7 }).page, 7)
  assert.equal(sanearFiltros(null).page, 1)
})
test('andamento e ordenação desconhecidos são descartados', () => {
  // @ts-expect-error valor vindo do navegador, fora do tipo
  const f = sanearFiltros({ andamento: 'x; drop', sort: 'qualquer' })
  assert.equal(f.andamento, undefined)
  assert.equal(f.sort, 'apoio_desc')
})
test('faixa de apoio aceita só número finito e não negativo', () => {
  assert.equal(sanearFiltros({ apoioMin: Number.NaN }).apoioMin, null)
  assert.equal(sanearFiltros({ apoioMin: -1 }).apoioMin, null)
  assert.equal(sanearFiltros({ apoioMax: 1000 }).apoioMax, 1000)
})
test('pessoas físicas ficam fora a não ser que se peça explicitamente', () => {
  assert.equal(sanearFiltros({}).incluirPF, false)
  // @ts-expect-error valor vindo do navegador, fora do tipo
  assert.equal(sanearFiltros({ incluirPF: 'true' }).incluirPF, false)
  assert.equal(sanearFiltros({ incluirPF: true }).incluirPF, true)
})
