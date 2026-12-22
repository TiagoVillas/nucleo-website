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
