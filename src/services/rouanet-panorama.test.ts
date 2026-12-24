import test from 'node:test'
import assert from 'node:assert/strict'
import { criterio, OPORTUNIDADE_TIPOS, usaHistorico } from './rouanet-panorama'

/** Query falsa: anota cada filtro e ordenação aplicados. */
function gravador() {
  const chamadas: string[] = []
  const q: Record<string, (...a: unknown[]) => unknown> = {}
  for (const m of ['eq', 'gt', 'gte', 'lt', 'lte', 'not', 'order']) {
    q[m] = (...a: unknown[]) => { chamadas.push(`${m}(${a.map((x) => JSON.stringify(x)).join(',')})`); return q }
  }
  return { q, chamadas }
}
const filtrosDe = (tipo: Parameters<typeof criterio>[1]) => {
  const g = gravador()
  criterio(g.q, tipo)
  return g.chamadas
}

test('listas de 2026 comparam as duas planilhas e não dependem do histórico do Salic', () => {
  for (const tipo of ['novas_2026', 'sem_2026', 'acima_2025', 'abaixo_2025'] as const) {
    assert.equal(usaHistorico(tipo), false)
    assert.ok(!filtrosDe(tipo).some((c) => c.includes('historico_carregado_em')), tipo)
    assert.ok(OPORTUNIDADE_TIPOS.includes(tipo))
  }
})
test('novas em 2026: aportaram em 2026 e nada em 2025, as maiores primeiro', () => {
  assert.deepEqual(filtrosDe('novas_2026'), ['gt("apoio_2026",0)', 'eq("apoio_2025",0)', 'order("apoio_2026",{"ascending":false})'])
})
test('ainda não aportaram em 2026: aportaram em 2025 e nada em 2026, as maiores de 2025 primeiro', () => {
  assert.deepEqual(filtrosDe('sem_2026'), ['gt("apoio_2025",0)', 'eq("apoio_2026",0)', 'order("apoio_2025",{"ascending":false})'])
})
test('acima e abaixo de 2025 só olham quem aportou nos dois anos', () => {
  assert.deepEqual(filtrosDe('acima_2025'), ['gt("apoio_2026",0)', 'gt("variacao_2026",0)', 'order("apoio_2026",{"ascending":false})'])
  assert.deepEqual(filtrosDe('abaixo_2025'), ['gt("apoio_2026",0)', 'lt("variacao_2026",0)', 'order("apoio_2025",{"ascending":false})'])
})
test('listas antigas continuam exigindo histórico carregado', () => {
  assert.equal(usaHistorico('encolheram'), true)
  assert.ok(filtrosDe('encolheram')[0].includes('historico_carregado_em'))
})
