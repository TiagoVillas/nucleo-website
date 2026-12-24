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

test('ano fora da lista vira 2025', () => {
  assert.equal(sanearFiltros({}).ano, 2025)
  assert.equal(sanearFiltros({ ano: 2026 }).ano, 2026)
  // @ts-expect-error valor vindo do navegador, fora do tipo
  assert.equal(sanearFiltros({ ano: 'apoio_2026' }).ano, 2025)
})

test('recortes entre os anos só valem no ano em que fazem sentido', () => {
  assert.equal(sanearFiltros({ ano: 2026, soNovas: true }).soNovas, true)
  assert.equal(sanearFiltros({ ano: 2025, soNovas: true }).soNovas, false) // toda empresa de 2025 "não é nova"
  assert.equal(sanearFiltros({ ano: 2025, sem2026: true }).sem2026, true)
  assert.equal(sanearFiltros({ ano: 2026, sem2026: true }).sem2026, false) // contraditório: 2026 só lista quem aportou
  // @ts-expect-error valor vindo do navegador, fora do tipo
  assert.equal(sanearFiltros({ ano: 2026, soNovas: 'sim' }).soNovas, false)
})
