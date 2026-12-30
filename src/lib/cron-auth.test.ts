import test from 'node:test'
import assert from 'node:assert/strict'
import { autorizado } from './cron-auth'

test('aceita só o Bearer com o segredo exato', () => {
  assert.equal(autorizado('Bearer segredo-bem-comprido', 'segredo-bem-comprido'), true)
  assert.equal(autorizado('Bearer outro', 'segredo-bem-comprido'), false)
  assert.equal(autorizado('segredo-bem-comprido', 'segredo-bem-comprido'), false)
  assert.equal(autorizado(null, 'segredo-bem-comprido'), false)
})

test('sem segredo configurado, recusa tudo', () => {
  assert.equal(autorizado('Bearer undefined', undefined), false)
  assert.equal(autorizado('Bearer ', ''), false)
  assert.equal(autorizado('Bearer   ', '  '), false)
})

test('ignora quebra de linha ou espaço colado junto com o segredo', () => {
  assert.equal(autorizado('Bearer segredo-bem-comprido', 'segredo-bem-comprido\n'), true)
  assert.equal(autorizado('Bearer segredo-bem-comprido', ' segredo-bem-comprido '), true)
  assert.equal(autorizado('Bearer outro', 'segredo-bem-comprido\n'), false)
})
