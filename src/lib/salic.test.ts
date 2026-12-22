import test from 'node:test'
import assert from 'node:assert/strict'
import { buscarDoacoes, lerDoacoes, lerProjeto } from './salic'

const doacao = (data: string, valor = 100, pronac = '2316249') => ({
  PRONAC: pronac, valor, data_recibo: data, nome_projeto: ' Circo Ambiental ', cgccpf: '78958717000138', nome_doador: 'X',
})
const pagina = (itens: unknown[]) => ({ count: itens.length, total: 1, _embedded: { doacoes: itens } })

test('lerDoacoes converte os campos e ignora linha incompleta', () => {
  const r = lerDoacoes(pagina([doacao('2026-09-30', 88268), { PRONAC: '1', valor: null, data_recibo: '2020-01-01' }, { valor: 5, data_recibo: '2020-01-01' }]))
  assert.equal(r.count, 3)
  assert.deepEqual(r.itens, [{ pronac: '2316249', valor: 88268, data_recibo: '2026-09-30', nome_projeto: 'Circo Ambiental' }])
})

test('lerDoacoes aceita resposta sem aportes', () => {
  assert.deepEqual(lerDoacoes({ count: 0, total: 0, _embedded: { doacoes: [] } }), { itens: [], count: 0 })
  assert.deepEqual(lerDoacoes({}), { itens: [], count: 0 })
})

test('lerProjeto guarda só os campos permitidos (sem ficha técnica)', () => {
  const p = lerProjeto({ _embedded: { projetos: [{
    PRONAC: '2316249', nome: 'CIRCO AMBIENTAL', cgccpf: '44951856000118', proponente: 'VIK PRODUCOES LTDA',
    UF: 'GO', municipio: 'Goiânia', segmento: 'Performance de Circo', enquadradmento: 'Artigo 18', mecanisnmo: 'Mecenato',
    situacao: 'Autorizada a captação', resumo: 'Resumo.', valor_captado: 753883.32, valor_aprovado: '1123708.9817',
    data_inicio: '2024-01-01', data_termino: '2027-07-31', ficha_tecnica: 'Fulano de Tal, sócio', providencia: 'x',
    local_realizacao: [
      { municipio: 'Aparecida de Goiânia', uf: 'Goiás', sigla_uf: 'GO' },
      { municipio: 'Aparecida de Goiânia', uf: 'Goiás', sigla_uf: 'GO' },
      { municipio: 'Maringá', uf: 'Paraná', sigla_uf: 'PR' },
    ],
  }] } })
  assert.deepEqual(p, {
    pronac: '2316249', nome: 'CIRCO AMBIENTAL', proponente: 'VIK PRODUCOES LTDA', proponente_cnpj: '44951856000118',
    uf: 'GO', municipio: 'Goiânia', segmento_cultural: 'Performance de Circo', enquadramento: 'Artigo 18', mecanismo: 'Mecenato',
    situacao: 'Autorizada a captação', resumo: 'Resumo.', valor_captado: 753883.32, valor_aprovado: 1123708.98,
    data_inicio: '2024-01-01', data_termino: '2027-07-31',
    locais: [{ municipio: 'Aparecida de Goiânia', uf: 'GO' }, { municipio: 'Maringá', uf: 'PR' }],
  })
  assert.equal(lerProjeto({ _embedded: { projetos: [] } }), null)
})

test('lerProjeto: proponente pessoa física não tem o CPF guardado', () => {
  const p = lerProjeto({ _embedded: { projetos: [{ PRONAC: '123456', cgccpf: '12345678901', proponente: 'Fulana' }] } })
  assert.equal(p?.proponente_cnpj, null)
})

// API falsa: `total` aportes em ordem crescente de data, 100 por página
function apiFalsa(datas: string[]) {
  const chamadas: number[] = []
  const buscar = async (url: string) => {
    const offset = Number(new URL(url).searchParams.get('offset'))
    chamadas.push(offset)
    return pagina(datas.slice(offset, offset + 100).map((d, i) => doacao(d, offset + i + 1)))
  }
  return { buscar, chamadas }
}

test('buscarDoacoes pagina até a página incompleta, ignorando `total`', async () => {
  const { buscar, chamadas } = apiFalsa(Array.from({ length: 250 }, () => '2024-05-10'))
  const r = await buscarDoacoes('78958717000138', { buscar })
  assert.equal(r.length, 250)
  assert.deepEqual(chamadas, [0, 100, 200])
})

test('buscarDoacoes com total múltiplo de 100 termina na página vazia', async () => {
  const { buscar } = apiFalsa(Array.from({ length: 200 }, () => '2024-05-10'))
  assert.equal((await buscarDoacoes('78958717000138', { buscar })).length, 200)
})

test('buscarDoacoes descarta o que é anterior a 2019', async () => {
  const { buscar } = apiFalsa(['2017-01-01', '2018-12-31', '2019-01-01', '2025-12-30'])
  const r = await buscarDoacoes('78958717000138', { buscar })
  assert.deepEqual(r.map((d) => d.data_recibo), ['2019-01-01', '2025-12-30'])
})

test('doador grande: acha o começo de 2019 sem ler todas as páginas antigas', async () => {
  const antigas = Array.from({ length: 2050 }, () => '2015-03-01')
  const novas = Array.from({ length: 950 }, () => '2021-03-01')
  const { buscar, chamadas } = apiFalsa([...antigas, ...novas])
  const r = await buscarDoacoes('33000167000101', { buscar })
  assert.equal(r.length, 950)
  assert.deepEqual(r.map((d) => d.valor), novas.map((_, i) => 2050 + i + 1)) // exatamente as novas, em ordem, sem repetir
  assert.ok(chamadas.length < 20, `fez ${chamadas.length} chamadas`)
})

test('doador grande só com aportes antigos devolve lista vazia', async () => {
  const { buscar } = apiFalsa(Array.from({ length: 730 }, () => '2012-03-01'))
  assert.deepEqual(await buscarDoacoes('33000167000101', { buscar }), [])
})

test('erro numa página rejeita tudo', async () => {
  let n = 0
  const buscar = async () => { if (++n === 2) throw new Error('timeout'); return pagina(Array.from({ length: 100 }, () => doacao('2024-01-01'))) }
  await assert.rejects(buscarDoacoes('78958717000138', { buscar }), /timeout/)
})

test('CNPJ fora do formato nem chama a API', async () => {
  await assert.rejects(buscarDoacoes('78.958.717', { buscar: async () => { throw new Error('chamou') } }), /CNPJ/)
})
