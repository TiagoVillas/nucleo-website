// rouanet-format.test.ts
import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizarBusca, interpretarBusca, escaparLike, parseValorBR, formatarCnpj, formatarReais } from './rouanet-format'

test('normaliza acento e caixa', () => assert.equal(normalizarBusca('  São  Paulo '), 'SAO PAULO'))
test('busca por CNPJ com pontuação ou parcial', () => {
  assert.deepEqual(interpretarBusca('78.958.717/0001-38'), { tipo: 'cnpj', digitos: '78958717000138' })
  assert.deepEqual(interpretarBusca('78958717'), { tipo: 'cnpj', digitos: '78958717' })
})
test('busca por nome; nome com número continua sendo nome', () => {
  assert.deepEqual(interpretarBusca('são'), { tipo: 'nome', termo: 'SAO' })
  assert.deepEqual(interpretarBusca('3M do Brasil'), { tipo: 'nome', termo: '3M DO BRASIL' })
})
test('busca vazia', () => { assert.equal(interpretarBusca(''), null); assert.equal(interpretarBusca('   '), null) })
test('escapa curingas', () => assert.equal(escaparLike('100%_a\\'), '100\\%\\_a\\\\'))
test('valor em formato brasileiro', () => {
  assert.equal(parseValorBR('100.000,00'), 100000); assert.equal(parseValorBR('R$ 1.000'), 1000)
  assert.equal(parseValorBR('1500,5'), 1500.5); assert.equal(parseValorBR('250000'), 250000)
  assert.equal(parseValorBR(''), null); assert.equal(parseValorBR('abc'), null); assert.equal(parseValorBR('-5'), null)
})
test('formatos de exibição', () => {
  assert.equal(formatarCnpj('78958717000138'), '78.958.717/0001-38')
  assert.equal(formatarReais(318500), 'R$ 318.500')
})
test('ponto sem vírgula só é milhar quando separa grupos de 3 dígitos', () => {
  assert.equal(parseValorBR('1000.50'), 1000.5)
  assert.equal(parseValorBR('1500.5'), 1500.5)
  assert.equal(parseValorBR('1.000'), 1000)
  assert.equal(parseValorBR('1.000.000'), 1000000)
  assert.equal(parseValorBR('100.000,5'), 100000.5)
})
