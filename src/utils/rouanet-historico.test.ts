import test from 'node:test'
import assert from 'node:assert/strict'
import { resumoHistorico, validarHistorico } from './rouanet-historico'

const CNPJ = '78958717000138'
const d = (extra: object = {}) => ({ pronac: '2316249', valor: 88268, data_recibo: '2026-09-30', nome_projeto: ' Circo ', ...extra })
const p = (extra: object = {}) => ({
  pronac: '2316249', nome: 'Circo', proponente: 'VIK', proponente_cnpj: '44951856000118', uf: 'GO', municipio: 'Goiânia',
  segmento_cultural: 'Circo', enquadramento: 'Artigo 18', mecanismo: 'Mecenato', situacao: 'x', resumo: 'y',
  valor_captado: 1, valor_aprovado: 2, data_inicio: '2024-01-01', data_termino: '2027-07-31',
  locais: [{ municipio: 'Maringá', uf: 'PR' }], ...extra,
})
const erro = (r: ReturnType<typeof validarHistorico>) => (r.ok ? null : r.erro)

test('aceita histórico válido, corta espaços e descarta campos a mais', () => {
  const r = validarHistorico(CNPJ, [d({ intruso: 1 })], [p({ ficha_tecnica: 'Fulano' })])
  assert.ok(r.ok)
  assert.deepEqual(r.doacoes, [{ pronac: '2316249', valor: 88268, data_recibo: '2026-09-30', nome_projeto: 'Circo' }])
  assert.equal('ficha_tecnica' in r.projetos[0], false)
  assert.deepEqual(r.projetos[0].locais, [{ municipio: 'Maringá', uf: 'PR' }])
})

test('aceita empresa sem aportes', () => {
  assert.ok(validarHistorico(CNPJ, [], []).ok)
})

test('recusa por inteiro quando qualquer item é inválido', () => {
  const hoje = new Date('2026-12-22T12:00:00Z')
  const casos: [string, unknown, unknown][] = [
    ['789', [d()], []],
    [CNPJ, 'não é lista', []],
    [CNPJ, [d({ valor: -1 })], []],
    [CNPJ, [d({ valor: 0 })], []],
    [CNPJ, [d({ valor: '100' })], []],
    [CNPJ, [d({ valor: Infinity })], []],
    [CNPJ, [d({ data_recibo: '30/09/2026' })], []],
    [CNPJ, [d({ data_recibo: '2026-13-40' })], []],
    [CNPJ, [d({ data_recibo: '2018-12-31' })], []],
    [CNPJ, [d({ data_recibo: '2031-01-01' })], []],
    [CNPJ, [d({ pronac: '12ab' })], []],
    [CNPJ, [d({ pronac: '123456789' })], []],
    [CNPJ, [d({ nome_projeto: 'x'.repeat(601) })], []],
    [CNPJ, [d()], [p({ pronac: 'abc' })]],
    [CNPJ, [d()], [p({ resumo: 'x'.repeat(4001) })]],
    [CNPJ, [d()], [p({ proponente_cnpj: '12345678901' })]],
    [CNPJ, [d()], [p({ valor_captado: -5 })]],
    [CNPJ, [d()], [p({ data_inicio: 'ontem' })]],
    [CNPJ, [d()], [p({ locais: [{ municipio: 'x'.repeat(200), uf: 'PR' }] })]],
    [CNPJ, [d()], [p({ locais: 'x' })]],
    [CNPJ, Array.from({ length: 20001 }, () => d()), []],
    [CNPJ, [d()], Array.from({ length: 2001 }, () => p())],
  ]
  for (const [cnpj, doacoes, projetos] of casos) {
    const r = validarHistorico(cnpj, doacoes, projetos, hoje)
    assert.equal(r.ok, false, JSON.stringify([cnpj, doacoes, projetos]).slice(0, 120))
    assert.ok(erro(r))
  }
})

test('resumoHistorico soma por ano e por mês', () => {
  const r = resumoHistorico([
    { valor: 100, data_recibo: '2024-12-30' }, { valor: 50.5, data_recibo: '2024-03-01' },
    { valor: 10, data_recibo: '2025-12-01' }, { valor: 0.1, data_recibo: '2025-12-02' }, { valor: 0.2, data_recibo: '2025-12-03' },
  ])
  assert.deepEqual(r.porAno, [{ ano: 2024, total: 150.5 }, { ano: 2025, total: 10.3 }])
  assert.equal(r.porMes[11], 110.3)
  assert.equal(r.porMes[2], 50.5)
  assert.equal(r.porMes.length, 12)
})

test('resumoHistorico preenche os anos sem aporte entre o primeiro e o último', () => {
  const r = resumoHistorico([{ valor: 1, data_recibo: '2022-01-01' }, { valor: 2, data_recibo: '2025-01-01' }])
  assert.deepEqual(r.porAno.map((a) => a.ano), [2022, 2023, 2024, 2025])
  assert.deepEqual(resumoHistorico([]).porAno, [])
})
