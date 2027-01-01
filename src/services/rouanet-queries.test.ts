import test from 'node:test'
import assert from 'node:assert/strict'
import { aplicarFiltros, sanearFiltros } from './rouanet-queries'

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

/** Query falsa: anota cada filtro aplicado. */
function filtrosAplicados(f: Parameters<typeof sanearFiltros>[0]) {
  const chamadas: string[] = []
  const q: Record<string, (...a: unknown[]) => unknown> = {}
  for (const m of ['eq', 'gt', 'gte', 'lt', 'lte', 'like']) q[m] = (...a: unknown[]) => { chamadas.push(`${m}(${a.join(',')})`); return q }
  aplicarFiltros(q, sanearFiltros(f))
  return chamadas
}
test('sem busca, a lista só traz quem aportou no ano escolhido', () => {
  assert.ok(filtrosAplicados({}).includes('gt(apoio_2025,0)'))
  assert.ok(filtrosAplicados({ ano: 2026, uf: 'PR' }).includes('gt(apoio_2026,0)'))
})
test('busca por nome ou CNPJ, andamento e "patrocinou o Núcleo" acham a empresa em qualquer ano', () => {
  for (const f of [{ q: 'embraer' }, { q: '07.689.002/0001-89' }, { andamento: 'em_conversa' as const }, { soNucleo: true }]) {
    assert.ok(!filtrosAplicados(f).some((c) => c.startsWith('gt(apoio_')), JSON.stringify(f))
  }
})

test('recorte de 2025 contra 2024 só vale em 2025 e só com valor conhecido', () => {
  assert.equal(sanearFiltros({ recorte2025: 'entraram' }).recorte2025, 'entraram')
  assert.equal(sanearFiltros({ ano: 2026, recorte2025: 'entraram' }).recorte2025, undefined)
  // @ts-expect-error valor vindo do navegador, fora do tipo
  assert.equal(sanearFiltros({ recorte2025: 'x; drop' }).recorte2025, undefined)
})
test('recorte de 2025 exige aporte em 2025 mesmo quando se busca por nome', () => {
  for (const recorte2025 of ['entraram', 'cresceram', 'encolheram'] as const) {
    assert.ok(filtrosAplicados({ recorte2025, q: 'embraer' }).includes('gt(apoio_2025,0)'), recorte2025)
  }
})

test('"Não abordada" continua restrita ao ano: é o estado de quase todas, não uma procura', () => {
  assert.ok(filtrosAplicados({ andamento: 'nao_abordada' }).includes('gt(apoio_2025,0)'))
})
