// redefinir-senha.ts — regras do fluxo "Esqueci minha senha" (sem I/O, testáveis)

export const ROTA_NOVA_SENHA = '/redefinir-senha'
export const SENHA_MINIMA = 8

/** Resultado da troca do código do link por uma sessão. */
export type Acesso = 'admin' | 'negado' | 'falhou'

const AVISOS = {
  'link-invalido': {
    tipo: 'erro',
    texto:
      'Este link não vale mais. Ele pode ter vencido, já ter sido usado ou ter sido aberto em outro navegador. Peça um novo abaixo.',
  },
  'entrada-falhou': { tipo: 'erro', texto: 'Não foi possível entrar. Tente novamente.' },
  'senha-criada': { tipo: 'sucesso', texto: 'Senha criada. Entre com seu email e a nova senha.' },
} as const

export type Aviso = keyof typeof AVISOS

export function avisoDoLogin(raw: string | null): { tipo: 'erro' | 'sucesso'; texto: string } | null {
  return raw && Object.hasOwn(AVISOS, raw) ? AVISOS[raw as Aviso] : null
}

export function loginComAviso(aviso: Aviso): string {
  return `/login?aviso=${aviso}`
}

/** Para onde o /auth/callback manda a pessoa. `next` só vale se for caminho interno. */
export function destinoDoCallback({ next, acesso }: { next: string | null; acesso: Acesso }): string {
  const interno = next && /^\/(?![/\\])/.test(next) ? next : '/admin'
  if (acesso === 'negado') return '/'
  if (acesso === 'falhou') {
    return loginComAviso(interno === ROTA_NOVA_SENHA ? 'link-invalido' : 'entrada-falhou')
  }
  return interno
}

export function erroDaNovaSenha(senha: string, confirmacao: string): string | null {
  if (senha.length < SENHA_MINIMA) return `A senha precisa ter pelo menos ${SENHA_MINIMA} caracteres.`
  if (senha !== confirmacao) return 'As senhas não são iguais.'
  return null
}

/** Códigos de erro do Supabase Auth ao salvar a senha. */
export function mensagemErroSenha(codigo: string | undefined): string {
  switch (codigo) {
    case 'same_password':
      return 'A nova senha precisa ser diferente da atual.'
    case 'weak_password':
      return 'Esta senha é fraca. Use uma mais longa, com letras e números.'
    case 'session_not_found':
    case 'session_expired':
    case 'reauthentication_needed':
    case 'AuthSessionMissingError':
      return 'Sua sessão expirou. Peça um novo link na tela de login.'
    default:
      return 'Não foi possível salvar a senha. Tente novamente.'
  }
}

/** Códigos de erro do Supabase Auth ao pedir o e-mail de reset. */
export function mensagemErroReset(codigo: string | undefined): string {
  if (codigo === 'over_email_send_rate_limit' || codigo === 'over_request_rate_limit') {
    return 'Muitos pedidos seguidos. Aguarde um pouco e tente novamente.'
  }
  return 'Não foi possível enviar o email. Tente novamente.'
}
