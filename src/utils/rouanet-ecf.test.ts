import test from 'node:test'
import assert from 'node:assert/strict'
import { agregarEcf, ECF_LEIS, valorEcf } from './rouanet-ecf'

const linha = (over: Record<string, string>) => ({
  cnpj: '11.111.111/0001-11', razao_social: 'ALFA LTDA', cod_scp: '0', dt_fin: '31/12/2025', cnae: '4711302',
  pronac_deducao_ir: '0,00', fundos_direitos_crianca_adolescente: '', fundos_idoso: '', incentivo_desporto: '',
  pronon_deducao_ir: '', pronas_pcd_deducao_ir: '', atividade_audiov_deducao_ir: '', ...over,
})

test('valorEcf lê o número no formato da Receita', () => {
  assert.equal(valorEcf('295891,94'), 295891.94)
  assert.equal(valorEcf(''), 0)
  assert.equal(valorEcf('1.234.567,80'), 1234567.8)
  assert.equal(valorEcf('abc'), 0)
  assert.equal(valorEcf('-5,00'), 0)
})

test('agregarEcf lista quem usou outra lei, não usou a Rouanet e está fora da base', () => {
  const r = agregarEcf(
    [
      linha({ fundos_idoso: '1000,50', incentivo_desporto: '200,00' }),
      // usa a Rouanet também: fora
      linha({ cnpj: '22.222.222/0001-22', razao_social: 'BETA SA', fundos_idoso: '500,00', pronac_deducao_ir: '10,00' }),
      // já está na base de patrocinadores: fora
      linha({ cnpj: '33.333.333/0001-33', razao_social: 'GAMA SA', fundos_idoso: '500,00' }),
      // não usou nenhuma das leis: fora
      linha({ cnpj: '44.444.444/0001-44', razao_social: 'DELTA SA' }),
      // outro ano: fora
      linha({ cnpj: '55.555.555/0001-55', razao_social: 'ZETA SA', dt_fin: '31/12/2024', fundos_idoso: '900,00' }),
    ],
    new Set(['33333333']),
    2025
  )
  assert.deepEqual(r, [
    { cnpj: '11111111000111', nome: 'ALFA LTDA', cnae: '4711302', crianca: 0, idoso: 1000.5, esporte: 200, audiovisual: 0, pronon: 0, pronas: 0 },
  ])
})

test('agregarEcf soma as declarações da mesma raiz e fica com o CNPJ que não é de SCP', () => {
  const r = agregarEcf(
    [
      linha({ cnpj: '11.111.111/0002-00', cod_scp: '99999999000199', razao_social: 'ALFA SCP', fundos_idoso: '0,10' }),
      linha({ fundos_idoso: '0,20', fundos_direitos_crianca_adolescente: '5,00' }),
      // a Rouanet numa declaração tira a raiz inteira
      linha({ cnpj: '66.666.666/0001-66', razao_social: 'OMEGA', incentivo_desporto: '9,00' }),
      linha({ cnpj: '66.666.666/0002-47', razao_social: 'OMEGA', pronac_deducao_ir: '1,00' }),
    ],
    new Set(),
    2025
  )
  assert.equal(r.length, 1)
  assert.deepEqual(r[0], { cnpj: '11111111000111', nome: 'ALFA LTDA', cnae: '4711302', crianca: 5, idoso: 0.3, esporte: 0, audiovisual: 0, pronon: 0, pronas: 0 })
})

test('agregarEcf ordena do maior total para o menor e ignora CNPJ malformado', () => {
  const r = agregarEcf(
    [
      linha({ cnpj: '123', fundos_idoso: '9999,00' }),
      linha({ cnpj: '77.777.777/0001-77', razao_social: 'PEQUENA', fundos_idoso: '1,00' }),
      linha({ cnpj: '88.888.888/0001-88', razao_social: 'GRANDE', atividade_audiov_deducao_ir: '50,00' }),
    ],
    new Set(),
    2025
  )
  assert.deepEqual(r.map((x) => x.nome), ['GRANDE', 'PEQUENA'])
  assert.equal(ECF_LEIS.length, 6)
})
