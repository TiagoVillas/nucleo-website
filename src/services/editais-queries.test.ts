import test from 'node:test'
import assert from 'node:assert/strict'
import { aplicarFiltrosEditais, estadoValido, naoVistoNaUltima, pncpIdValido, sanearFiltrosEditais } from './editais-queries'

const PADRAO = { lista: 'truks', soPrefeituras: true, aderencia: 'todas', estado: 'ativos' }

test('filtros com lixo voltam ao padrão', () => {
  for (const lixo of [null, undefined, 'x', 7, [], { lista: 'outra', soPrefeituras: 'false', aderencia: 'baixa', estado: 'apagar' }]) {
    assert.deepEqual(sanearFiltrosEditais(lixo), PADRAO, JSON.stringify(lixo))
  }
})
test('filtros válidos são mantidos', () => {
  const f = { lista: 'ciencia', soPrefeituras: false, aderencia: 'alta', estado: 'descartados' }
  assert.deepEqual(sanearFiltrosEditais(f), f)
  assert.equal(sanearFiltrosEditais({ estado: 'interessa' }).estado, 'interessa')
  assert.equal(sanearFiltrosEditais({ aderencia: 'media' }).aderencia, 'media')
})

test('estado de marcação fora da lista é recusado', () => {
  assert.equal(estadoValido('apagar'), null)
  assert.equal(estadoValido(null), null)
  assert.equal(estadoValido('ativos'), null) // nome de filtro, não de marcação
  for (const e of ['novo', 'interessa', 'descartado']) assert.equal(estadoValido(e), e)
})

test('identificador do PNCP só no formato do número de controle', () => {
  assert.equal(pncpIdValido('46523239000147-1-000123/2026'), true)
  assert.equal(pncpIdValido('46523239000147-1-000123/2026; drop'), false)
  assert.equal(pncpIdValido(''), false)
  assert.equal(pncpIdValido(123), false)
})

const AGORA = '2026-12-30T12:00:00.000Z'

/** Query falsa: anota cada filtro aplicado. */
function aplicados(bruto: unknown) {
  const chamadas: string[] = []
  const q: Record<string, (...a: unknown[]) => unknown> = {}
  for (const m of ['eq', 'neq', 'gte', 'not']) q[m] = (...a: unknown[]) => { chamadas.push(`${m}(${a.map(String).join(',')})`); return q }
  aplicarFiltrosEditais(q, sanearFiltrosEditais(bruto), AGORA)
  return chamadas
}

test('só entra edital com prazo ainda aberto', () => {
  for (const f of [{}, { lista: 'ciencia', estado: 'descartados' }]) {
    assert.ok(aplicados(f).includes(`gte(encerramento,${AGORA})`), JSON.stringify(f))
  }
})
test('a aba escolhe a coluna da lista', () => {
  assert.ok(aplicados({}).includes('not(truks,is,null)'))
  const ciencia = aplicados({ lista: 'ciencia' })
  assert.ok(ciencia.includes('not(ciencia,is,null)'))
  assert.ok(!ciencia.some((c) => c.includes('truks')))
})
test('aderência escolhida filtra na coluna da lista', () => {
  const c = aplicados({ lista: 'ciencia', aderencia: 'alta' })
  assert.ok(c.includes('eq(ciencia,alta)'))
  assert.ok(!c.some((x) => x.startsWith('not(')))
})
test('"só prefeituras" filtra a esfera municipal e desligado não filtra', () => {
  assert.ok(aplicados({}).includes('eq(esfera,M)'))
  assert.ok(!aplicados({ soPrefeituras: false }).some((c) => c.includes('esfera')))
})
test('ativos esconde os descartados; os outros estados filtram pela marcação', () => {
  assert.ok(aplicados({}).includes('neq(estado,descartado)'))
  assert.ok(aplicados({ estado: 'interessa' }).includes('eq(estado,interessa)'))
  assert.ok(aplicados({ estado: 'descartados' }).includes('eq(estado,descartado)'))
})

test('aviso de "não visto" só quando há rodada completa mais nova que a do edital', () => {
  assert.equal(naoVistoNaUltima(3, 5), true)
  assert.equal(naoVistoNaUltima(5, 5), false)
  assert.equal(naoVistoNaUltima(6, 5), false) // visto numa rodada ainda em andamento
  assert.equal(naoVistoNaUltima(3, null), false) // nenhuma rodada terminou ainda
  assert.equal(naoVistoNaUltima(null, 5), true)
})
