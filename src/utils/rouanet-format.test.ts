// rouanet-format.test.ts
import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizarBusca, interpretarBusca, escaparLike, parseValorBR, formatarCnpj, formatarReais, cnpjDoEstabelecimento, localDaEmpresa, sedeDaEmpresa, semCpf } from './rouanet-format'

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

test('CNPJ de um estabelecimento: raiz + ordem + dígitos verificadores', () => {
  assert.equal(cnpjDoEstabelecimento('78958717', 1), '78958717000138')
  assert.equal(cnpjDoEstabelecimento('00000000', 1), '00000000000191')
  assert.equal(cnpjDoEstabelecimento('00907845', 15), '00907845001560')
})
test('local da empresa: filial mostra também a cidade da matriz', () => {
  assert.deepEqual(
    localDaEmpresa({ cidade: 'Betim', uf: 'MG', matriz_cidade: 'São Paulo', matriz_uf: 'SP' }),
    { local: 'Betim – MG', matriz: 'São Paulo – SP' }
  )
})
test('local da empresa: matriz não repete a cidade; sem cidade diz "sem local"', () => {
  assert.deepEqual(localDaEmpresa({ cidade: 'Mandaguari', uf: 'PR', matriz_cidade: null, matriz_uf: null }), { local: 'Mandaguari – PR', matriz: null })
  assert.deepEqual(localDaEmpresa({ cidade: null, uf: null }), { local: 'sem local', matriz: null })
})

test('sede: matriz usa a própria cidade; filial usa a da matriz; filial sem matriz conhecida fica vazia', () => {
  assert.deepEqual(sedeDaEmpresa({ cidade: 'Mandaguari', uf: 'PR', matriz_filial: 'Matriz', matriz_cidade: null, matriz_uf: null }), { cidade: 'Mandaguari', uf: 'PR' })
  assert.deepEqual(sedeDaEmpresa({ cidade: 'Betim', uf: 'MG', matriz_filial: 'Filial', matriz_cidade: 'São Paulo', matriz_uf: 'SP' }), { cidade: 'São Paulo', uf: 'SP' })
  assert.deepEqual(sedeDaEmpresa({ cidade: 'Betim', uf: 'MG', matriz_filial: 'Filial', matriz_cidade: null, matriz_uf: null }), { cidade: '', uf: '' })
})

test('nome vindo da planilha nunca carrega CPF', () => {
  assert.equal(semCpf('FULANO DE TAL 12345678901'), 'FULANO DE TAL')
  assert.equal(semCpf('FULANO DE TAL 123.456.789-01'), 'FULANO DE TAL')
  assert.equal(semCpf('3M DO BRASIL LTDA'), '3M DO BRASIL LTDA')
  assert.equal(semCpf('POSTO 2000 LTDA'), 'POSTO 2000 LTDA')
})
