import test from 'node:test'
import assert from 'node:assert/strict'
import { agregarPanorama, FAIXAS_APOIO, faixaDoValor } from './rouanet-panorama'

const linhas = [
  { macro_efetivo: 'INDÚSTRIA', segmento_efetivo: 'QUÍMICA', uf: 'PR', apoio_2025: 100000.1 },
  { macro_efetivo: 'INDÚSTRIA', segmento_efetivo: 'QUÍMICA', uf: 'SP', apoio_2025: 0.2 },
  { macro_efetivo: 'INDÚSTRIA', segmento_efetivo: 'ALIMENTOS', uf: 'PR', apoio_2025: 5000 },
  { macro_efetivo: 'FINANCEIRO', segmento_efetivo: 'BANCOS', uf: 'SP', apoio_2025: 2000000 },
  { macro_efetivo: null, segmento_efetivo: null, uf: null, apoio_2025: 10 },
]

test('agregarPanorama soma por macro, segmento, UF e faixa, do maior para o menor', () => {
  const p = agregarPanorama(linhas)
  assert.equal(p.empresas, 5)
  assert.equal(p.valor, 2105010.3)
  assert.deepEqual(p.porMacro, [
    { chave: 'FINANCEIRO', empresas: 1, valor: 2000000 },
    { chave: 'INDÚSTRIA', empresas: 3, valor: 105000.3 },
    { chave: 'Sem segmento', empresas: 1, valor: 10 },
  ])
  assert.deepEqual(p.porUf.map((u) => [u.chave, u.empresas]), [['SP', 2], ['PR', 2], ['Sem UF', 1]])
  assert.deepEqual(p.porSegmento.find((s) => s.chave === 'QUÍMICA'), { chave: 'QUÍMICA', macro: 'INDÚSTRIA', empresas: 2, valor: 100000.3 })
})

test('faixas cobrem todos os valores, sem buraco nem sobreposição, na ordem fixa', () => {
  const p = agregarPanorama(linhas)
  assert.deepEqual(p.porFaixa.map((f) => f.empresas), [3, 0, 0, 1, 0, 1])
  assert.equal(p.porFaixa.length, FAIXAS_APOIO.length)
  assert.equal(faixaDoValor(10000).rotulo, 'até R$ 10 mil')
  assert.equal(faixaDoValor(10000.01).rotulo, 'R$ 10 mil a 50 mil')
  assert.equal(faixaDoValor(1000000).rotulo, 'R$ 500 mil a 1 mi')
  assert.equal(faixaDoValor(1000000.01).rotulo, 'acima de R$ 1 mi')
  for (let i = 1; i < FAIXAS_APOIO.length; i++) assert.equal(FAIXAS_APOIO[i].min, FAIXAS_APOIO[i - 1].max)
})

test('agregarPanorama com lista vazia', () => {
  const p = agregarPanorama([])
  assert.equal(p.empresas, 0)
  assert.deepEqual(p.porMacro, [])
  assert.equal(p.porFaixa.length, FAIXAS_APOIO.length)
})
