import test from 'node:test'
import assert from 'node:assert/strict'
import { sanearAndamento, sanearSegmento } from './rouanet-ficha'

test('sanearAndamento aceita só os status conhecidos e limita as anotações', () => {
  assert.deepEqual(sanearAndamento('em_conversa', '  ligar em março  '), { andamento: 'em_conversa', notas: 'ligar em março' })
  assert.deepEqual(sanearAndamento('fechou', null), { andamento: 'fechou', notas: null })
  assert.equal(sanearAndamento('toString', ''), null)
  assert.equal(sanearAndamento('inventado', ''), null)
  assert.equal(sanearAndamento('fechou', 12), null)
  assert.equal(sanearAndamento('fechou', 'x'.repeat(5001)), null)
})

test('sanearSegmento: os dois ou nenhum', () => {
  assert.deepEqual(sanearSegmento(' indústria ', 'química'), { macro: 'INDÚSTRIA', segmento: 'QUÍMICA' })
  assert.deepEqual(sanearSegmento('', null), { macro: null, segmento: null })
  assert.equal(sanearSegmento('INDÚSTRIA', ''), null)
  assert.equal(sanearSegmento(5, 'x'), null)
  assert.equal(sanearSegmento('x'.repeat(61), 'y'), null)
})
