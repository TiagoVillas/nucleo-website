import test from 'node:test'
import assert from 'node:assert/strict'
import { filtrosDaUrl, urlDosFiltros, mesclarFiltros } from './rouanet-url'

test('ida e volta dos filtros pela URL', () => {
  const f = filtrosDaUrl('?q=s%C3%A3o&macro=IND%C3%9ASTRIA&uf=PR&min=100000&nucleo=1&sort=nome&page=3')
  assert.equal(f.q, 'são'); assert.equal(f.macro, 'INDÚSTRIA'); assert.equal(f.apoioMin, 100000)
  assert.equal(f.soNucleo, true); assert.equal(f.sort, 'nome'); assert.equal(f.page, 3)
  assert.deepEqual(filtrosDaUrl('?' + urlDosFiltros(f)), f)
})
test('URL vazia = padrões', () => {
  const f = filtrosDaUrl('')
  assert.equal(f.page, 1); assert.equal(f.sort, 'apoio_desc'); assert.equal(f.q, ''); assert.equal(f.apoioMin, null)
  assert.equal(urlDosFiltros(f), '')
})
test('duas mudanças seguidas se acumulam (a segunda não descarta a primeira)', () => {
  // cada mudança parte da URL do momento, não de um retrato antigo dos filtros
  let qs = '?uf=PR'
  qs = '?' + mesclarFiltros(qs, { apoioMin: 100000 })
  qs = '?' + mesclarFiltros(qs, { soNucleo: true })
  const f = filtrosDaUrl(qs)
  assert.equal(f.uf, 'PR'); assert.equal(f.apoioMin, 100000); assert.equal(f.soNucleo, true)
})
test('mudar filtro volta para a página 1; trocar de página mantém os filtros', () => {
  assert.equal(filtrosDaUrl('?' + mesclarFiltros('?uf=PR&page=40', { macro: 'COMÉRCIO' })).page, 1)
  const f = filtrosDaUrl('?' + mesclarFiltros('?uf=PR&page=2', { page: 3 }, true))
  assert.equal(f.page, 3); assert.equal(f.uf, 'PR')
})

test('ano escolhido vai para a URL; 2025 é o padrão e não aparece', () => {
  assert.equal(urlDosFiltros({ ano: 2026 }), 'ano=2026')
  assert.equal(urlDosFiltros({ ano: 2025 }), '')
  assert.equal(filtrosDaUrl('ano=2026').ano, 2026)
  assert.equal(filtrosDaUrl('ano=1999').ano, 2025)
  assert.equal(filtrosDaUrl('').ano, 2025)
})

test('recortes entre os anos: só novas em 2026 e só quem ainda não aportou em 2026', () => {
  assert.equal(urlDosFiltros({ ano: 2026, soNovas: true }), 'ano=2026&novas=1')
  assert.equal(filtrosDaUrl('ano=2026&novas=1').soNovas, true)
  assert.equal(urlDosFiltros({ sem2026: true }), 'sem2026=1')
  assert.equal(filtrosDaUrl('sem2026=1').sem2026, true)
  assert.equal(filtrosDaUrl('').soNovas, false)
})

test('recorte de 2025 contra 2024 vai e volta pela URL; valor desconhecido é descartado', () => {
  assert.equal(urlDosFiltros({ recorte2025: 'entraram' }), 'em2025=entraram')
  assert.equal(filtrosDaUrl('em2025=encolheram').recorte2025, 'encolheram')
  assert.equal(filtrosDaUrl('em2025=qualquer').recorte2025, undefined)
  assert.equal(filtrosDaUrl('').recorte2025, undefined)
})
