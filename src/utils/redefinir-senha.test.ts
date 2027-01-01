// redefinir-senha.test.ts
import test from 'node:test'
import assert from 'node:assert/strict'
import { avisoDoLogin, destinoDoCallback, erroDaNovaSenha, mensagemErroReset, mensagemErroSenha } from './redefinir-senha'

test('reset com link válido leva o admin para a tela de nova senha', () => {
  assert.equal(destinoDoCallback({ next: '/redefinir-senha', acesso: 'admin' }), '/redefinir-senha')
})
test('login do Google leva ao caminho pedido ou ao /admin', () => {
  assert.equal(destinoDoCallback({ next: '/admin/editais?uf=SP', acesso: 'admin' }), '/admin/editais?uf=SP')
  assert.equal(destinoDoCallback({ next: null, acesso: 'admin' }), '/admin')
})
test('caminho externo é ignorado', () => {
  for (const next of ['https://mau.example', '//mau.example', '/\\mau.example']) {
    assert.equal(destinoDoCallback({ next, acesso: 'admin' }), '/admin')
  }
})
test('quem não é admin vai para a home, mesmo vindo do reset', () => {
  assert.equal(destinoDoCallback({ next: '/redefinir-senha', acesso: 'negado' }), '/')
})
test('link de reset que não virou sessão volta ao login com aviso de link', () => {
  assert.equal(destinoDoCallback({ next: '/redefinir-senha', acesso: 'falhou' }), '/login?aviso=link-invalido')
})
test('entrada do Google que falhou volta ao login com aviso próprio', () => {
  assert.equal(destinoDoCallback({ next: '/admin', acesso: 'falhou' }), '/login?aviso=entrada-falhou')
})

test('aviso conhecido vira mensagem; desconhecido é ignorado', () => {
  assert.equal(avisoDoLogin('senha-criada')?.tipo, 'sucesso')
  assert.equal(avisoDoLogin('link-invalido')?.tipo, 'erro')
  assert.equal(avisoDoLogin('texto qualquer'), null)
  assert.equal(avisoDoLogin('constructor'), null)
  assert.equal(avisoDoLogin(null), null)
})

test('senha curta é recusada', () => assert.match(erroDaNovaSenha('1234567', '1234567') ?? '', /8 caracteres/))
test('confirmação diferente é recusada', () => assert.match(erroDaNovaSenha('12345678', '12345679') ?? '', /não são iguais/))
test('senha válida e igual passa', () => assert.equal(erroDaNovaSenha('12345678', '12345678'), null))

test('erros do Supabase ao salvar viram mensagem em português', () => {
  assert.match(mensagemErroSenha('same_password'), /diferente da atual/)
  assert.match(mensagemErroSenha('weak_password'), /fraca/)
  assert.match(mensagemErroSenha('session_not_found'), /Peça um novo link/)
  assert.match(mensagemErroSenha(undefined), /Tente novamente/)
})
test('excesso de pedidos de e-mail pede para esperar', () => {
  assert.match(mensagemErroReset('over_email_send_rate_limit'), /Aguarde/)
  assert.match(mensagemErroReset(undefined), /Não foi possível enviar/)
})
