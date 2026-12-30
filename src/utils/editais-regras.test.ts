import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { classificarEdital, normalizar } from './editais-regras'

type Caso = { municipio: string; objeto: string; truks: string | null; ciencia: string | null }
const amostra: Caso[] = JSON.parse(readFileSync(new URL('./editais-amostra.json', import.meta.url), 'utf8'))

test('normalizar tira acento, caixa e espaço sobrando', () => {
  assert.equal(normalizar('  APRESENTAÇÕES\n Teatrais '), 'apresentacoes teatrais')
})

test('amostra real do PNCP: cada objeto recebe o rótulo esperado', () => {
  assert.ok(amostra.length >= 35)
  for (const c of amostra) {
    const r = classificarEdital(c.objeto)
    const rotulo = `${c.municipio}: ${c.objeto.slice(0, 90)}`
    assert.equal(r.truks, c.truks, `truks · ${rotulo}`)
    assert.equal(r.ciencia, c.ciencia, `ciencia · ${rotulo}`)
  }
})

test('termos do pedido do pai', () => {
  assert.equal(classificarEdital('Contratação de espetáculos infantis para as escolas municipais').truks, 'alta')
  assert.equal(classificarEdital('Contratação de companhia teatral para teatro educativo').truks, 'alta')
  assert.equal(classificarEdital('Teatro de bonecos e contação de histórias na biblioteca').truks, 'alta')
  assert.equal(classificarEdital('Chamamento para o circuito cultural do município').truks, 'media')
  assert.equal(classificarEdital('Oficinas de ciências e experiências científicas para alunos').ciencia, 'alta')
  assert.equal(classificarEdital('Sessões de astronomia com planetário móvel nas escolas').ciencia, 'alta')
  assert.equal(classificarEdital('Projeto de educação ambiental na rede municipal').ciencia, 'alta')
  assert.equal(classificarEdital('Aquisição de livros de literatura infantil').ciencia, 'media')
})

test('exclusão dura vence termo de alta e é contada', () => {
  const r = classificarEdital('Reforma do Teatro Municipal para espetáculos teatrais')
  assert.equal(r.truks, null)
  assert.deepEqual(r.excluido, ['truks'])
})

test('exclusão leve não derruba teatro citado no objeto', () => {
  const r = classificarEdital('Credenciamento de bandas, blocos carnavalescos e grupos de teatro')
  assert.equal(r.truks, 'alta')
  assert.deepEqual(r.excluido, [])
})

test('ruído conhecido fica fora e é contado', () => {
  assert.deepEqual(classificarEdital('Aquisição de sistema de ensino apostilado com material pedagógico').excluido, ['ciencia'])
  assert.deepEqual(classificarEdital('Digitalização do acervo documental').excluido, [])
  assert.equal(classificarEdital('Digitalização do acervo documental').ciencia, null)
})

test('objeto vazio não quebra', () => {
  assert.deepEqual(classificarEdital(''), { truks: null, ciencia: null, excluido: [] })
})
