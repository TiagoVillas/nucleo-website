import test from 'node:test'
import assert from 'node:assert/strict'
import { linkPncp, paraEdital, urlPropostas, PNCP_MODALIDADES } from './pncp'

const item = {
  numeroControlePNCP: '46596151000155-1-000124/2026',
  sequencialCompra: 124,
  anoCompra: 2026,
  orgaoEntidade: { cnpj: '46596151000155', esferaId: 'M', razaoSocial: 'MUNICIPIO DA ESTANCIA TURISTICA DE OLIMPIA' },
  unidadeOrgao: { municipioNome: 'Olímpia', ufSigla: 'SP', nomeUnidade: 'PREFEITURA MUNICIPAL' },
  modalidadeId: 12,
  modalidadeNome: 'Credenciamento',
  objetoCompra: '  CREDENCIAMENTO DE PESSOAS JURÍDICAS\n PARA ARTES CÊNICAS ',
  dataAberturaProposta: '2026-02-19T08:30:00',
  dataEncerramentoProposta: '2027-02-19T08:30:00',
  linkSistemaOrigem: null,
  usuarioNome: 'FULANO DE TAL',
  valorTotalEstimado: 418386.9,
}

test('traduz um item do PNCP para a linha do banco', () => {
  assert.deepEqual(paraEdital(item), {
    pncp_id: '46596151000155-1-000124/2026',
    orgao_cnpj: '46596151000155',
    orgao_nome: 'MUNICIPIO DA ESTANCIA TURISTICA DE OLIMPIA',
    municipio: 'Olímpia',
    esfera: 'M',
    modalidade: 'Credenciamento',
    objeto: 'CREDENCIAMENTO DE PESSOAS JURÍDICAS PARA ARTES CÊNICAS',
    valor_estimado: 418386.9,
    abertura: '2026-02-19T08:30:00-03:00',
    encerramento: '2027-02-19T08:30:00-03:00',
    ano: 2026,
    sequencial: 124,
    link_origem: null,
  })
})

test('nome de servidor nunca passa adiante', () => {
  assert.ok(!JSON.stringify(paraEdital(item)).includes('FULANO'))
})

test('valor zero ou ausente vira nulo', () => {
  assert.equal(paraEdital({ ...item, valorTotalEstimado: 0 })?.valor_estimado, null)
  assert.equal(paraEdital({ ...item, valorTotalEstimado: null })?.valor_estimado, null)
})

test('link de origem só passa quando é https', () => {
  assert.equal(paraEdital({ ...item, linkSistemaOrigem: ' https://compras.exemplo.gov.br/e/1 ' })?.link_origem, 'https://compras.exemplo.gov.br/e/1')
  assert.equal(paraEdital({ ...item, linkSistemaOrigem: 'http://www.exemplo.gov.br' })?.link_origem, null)
  assert.equal(paraEdital({ ...item, linkSistemaOrigem: 'javascript:alert(1)' })?.link_origem, null)
  assert.equal(paraEdital({ ...item, linkSistemaOrigem: ' ' })?.link_origem, null)
})

test('item incompleto é ignorado sem quebrar', () => {
  assert.equal(paraEdital(null), null)
  assert.equal(paraEdital('texto'), null)
  assert.equal(paraEdital({ ...item, objetoCompra: '' }), null)
  assert.equal(paraEdital({ ...item, orgaoEntidade: null }), null)
  assert.equal(paraEdital({ ...item, dataEncerramentoProposta: null }), null)
  assert.equal(paraEdital({ ...item, numeroControlePNCP: undefined }), null)
  assert.equal(paraEdital({ ...item, orgaoEntidade: { ...item.orgaoEntidade, cnpj: '123' } }), null)
  assert.equal(paraEdital({ ...item, dataEncerramentoProposta: 'amanhã' }), null)
})

test('abertura ausente e município ausente não derrubam o item', () => {
  const e = paraEdital({ ...item, dataAberturaProposta: null, unidadeOrgao: null })
  assert.equal(e?.abertura, null)
  assert.equal(e?.municipio, '')
})

test('link do edital no portal do PNCP', () => {
  assert.equal(linkPncp({ orgao_cnpj: '62655246000159', ano: 2024, sequencial: 34 }), 'https://pncp.gov.br/app/editais/62655246000159/2024/34')
})

test('URL da consulta de propostas abertas', () => {
  const u = new URL(urlPropostas(12, 2, new Date('2026-12-29T12:00:00Z')))
  assert.equal(u.origin + u.pathname, 'https://pncp.gov.br/api/consulta/v1/contratacoes/proposta')
  assert.equal(u.searchParams.get('dataFinal'), '20291229')
  assert.equal(u.searchParams.get('uf'), 'SP')
  assert.equal(u.searchParams.get('codigoModalidadeContratacao'), '12')
  assert.equal(u.searchParams.get('pagina'), '2')
  assert.equal(u.searchParams.get('tamanhoPagina'), '50')
})

test('modalidades: credenciamento primeiro, pregão eletrônico por último, sem leilão', () => {
  assert.equal(PNCP_MODALIDADES[0], 12)
  assert.equal(PNCP_MODALIDADES.at(-1), 6)
  assert.ok(!PNCP_MODALIDADES.includes(1 as never) && !PNCP_MODALIDADES.includes(13 as never))
})

test('data que não existe no calendário descarta o item (senão o banco recusa o lote inteiro)', () => {
  assert.equal(paraEdital({ ...item, dataEncerramentoProposta: '2027-02-30T08:00:00' }), null)
  assert.equal(paraEdital({ ...item, dataEncerramentoProposta: '2027-13-01T08:00:00' }), null)
  assert.equal(paraEdital({ ...item, dataEncerramentoProposta: '2027-02-19T25:00:00' }), null)
  assert.equal(paraEdital({ ...item, dataAberturaProposta: '2026-02-31T08:30:00' })?.abertura, null)
  assert.ok(paraEdital({ ...item, dataEncerramentoProposta: '2028-02-29T08:00:00' }))
})
