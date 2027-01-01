# Redefinir a senha do admin (desenho)

**Data:** 01/01/2027 · **Estado:** ✅ aprovado pelo Tiago em 01/01/2027 (caminho A)

## Por que

"Esqueci minha senha" não levava a lugar nenhum: o e-mail chegava, mas o site não
tinha tela para criar a senha nova. Os admins só tinham login do Google, que não
cria sessão no localhost.

## O que foi encontrado

- O Supabase manda o link para a home (Site URL) quando o pedido sai de um endereço
  fora da lista de Redirect URLs. Em 01/01/2027, `http://localhost:3000` e o domínio
  `www` eram aceitos; outras portas, não.
- O callback ignorava os erros: link vencido caía na home, código inválido em `/admin`.
- Link vencido chega ao callback com `?error=…&next=…` e sem `code`.
- O envio padrão do Supabase só entrega para membros da equipe do projeto
  ([documentação](https://supabase.com/docs/guides/auth/auth-smtp)).
- `middleware.ts` protege `/admin` em produção, mas não roda no `next dev`, porque
  está na raiz e o app fica em `src/`. Fora deste conserto.

## Desenho

1. O pedido de reset usa `redirectTo = <origem>/auth/callback?next=/redefinir-senha`.
2. O callback troca o código por sessão. Se falhar, volta ao `/login` com um aviso:
   `link-invalido` (reset) ou `entrada-falhou` (Google). Não admin sai da sessão e vai
   para a home, como antes.
3. `/redefinir-senha` confere sessão e role **no servidor, na própria página**. O
   middleware também passa por ela, só para renovar o cookie de sessão.
4. A senha (mínimo de 8 caracteres, com confirmação) vai do navegador direto para o
   Supabase. Depois, todas as sessões são encerradas e a pessoa entra com a senha nova.

Um admin já logado (por exemplo, pelo Google) também pode abrir a tela e criar a senha.

## Caminhos considerados

| Caminho | Troca |
|---|---|
| **A. Manter o e-mail atual (escolhido)** | Nada muda no Supabase; o link só vale no navegador que pediu (PKCE) |
| B. Link com `token_hash` e envio pelo Resend | Vale em qualquer aparelho e para todos os admins; exige mudar modelo de e-mail e SMTP no Supabase |

**Por quê:** A resolve o caso do Tiago sem mexer em configuração. B fica para quando
outro admin precisar do reset. Nesse caso, publicar a rota antes de trocar o modelo.
