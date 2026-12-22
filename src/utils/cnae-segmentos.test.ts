// cnae-segmentos.test.ts
import test from 'node:test'
import assert from 'node:assert/strict'
import { classificarCnae, formatarCnae } from './cnae-segmentos'

test('Romagnole: indústria / equipamentos elétricos', () => {
  assert.deepEqual(classificarCnae('2731700'), { cnae: '2731700', macro: 'INDÚSTRIA', segmento: 'EQUIPAMENTOS ELÉTRICOS', revisar: false, motivo: null })
})
test('CNAE numérico sem zero à esquerda vira divisão 06, não 60', () => {
  const r = classificarCnae(600001)
  assert.equal(r?.cnae, '0600001'); assert.equal(r?.macro, 'ENERGIA'); assert.equal(r?.segmento, 'ÓLEO E GÁS')
})
test('holding, sede e escritório pedem revisão', () => {
  assert.equal(classificarCnae('6462000')?.revisar, true)
  assert.equal(classificarCnae('6463800')?.revisar, true)
  assert.equal(classificarCnae('7010700')?.revisar, true)
  assert.equal(classificarCnae('8211300')?.revisar, true)
  assert.match(classificarCnae('6462000')!.motivo!, /Holding/)
})
test('vazio, nulo ou divisão inexistente devolve null', () => {
  assert.equal(classificarCnae(''), null); assert.equal(classificarCnae(null), null); assert.equal(classificarCnae('0400000'), null)
})
test('formata CNAE', () => assert.equal(formatarCnae('2731700'), '27.31-7-00'))
