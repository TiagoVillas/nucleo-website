import test from 'node:test'
import assert from 'node:assert/strict'
import { anoValido, colunaApoio, colunaVariacao, rotuloAno, ROUANET_PARCIAL, situacaoEm2026 } from './rouanet-anos'

test('ano vindo da URL ou do navegador: só 2025 e 2026 valem; o resto vira 2025', () => {
  assert.equal(anoValido('2026'), 2026)
  assert.equal(anoValido(2026), 2026)
  assert.equal(anoValido('2025'), 2025)
  assert.equal(anoValido('2024'), 2025)
  assert.equal(anoValido('apoio_2026; drop'), 2025)
  assert.equal(anoValido(undefined), 2025)
})
test('colunas do banco seguem o ano', () => {
  assert.equal(colunaApoio(2025), 'apoio_2025')
  assert.equal(colunaApoio(2026), 'apoio_2026')
  assert.equal(colunaVariacao(2025), 'variacao_2025_planilha') // a do histórico do Salic só existe para parte das empresas
  assert.equal(colunaVariacao(2026), 'variacao_2026')
})
test('o rótulo do ano parcial diz até quando vão os dados', () => {
  assert.equal(rotuloAno(2025), '2025')
  if (ROUANET_PARCIAL) assert.equal(rotuloAno(ROUANET_PARCIAL.ano), `${ROUANET_PARCIAL.ano} (parcial até ${ROUANET_PARCIAL.ate})`)
})
test('sem aporte em 2025: é nova em 2026 só se também não aportou em 2024', () => {
  assert.equal(situacaoEm2026({ apoio_2024: 0, apoio_2025: 0, apoio_2026: 10 }), 'nova')
  assert.equal(situacaoEm2026({ apoio_2024: 5, apoio_2025: 0, apoio_2026: 10 }), 'voltou')
  assert.equal(situacaoEm2026({ apoio_2024: 5, apoio_2025: 1, apoio_2026: 10 }), null)
  assert.equal(situacaoEm2026({ apoio_2024: 5, apoio_2025: 0, apoio_2026: 0 }), null)
})
