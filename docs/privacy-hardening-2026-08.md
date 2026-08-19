# Endurecimento de privacidade — 2026-08-19

**Gatilho:** tentativa de golpe bancário, com informações precisas, contra pessoa
ligada ao Núcleo. Pergunta que originou este trabalho: *o site ajudou o golpista?*

---

## ✅ DECISÃO TRAVADA (2026-08-19) — manter os canais, quebrar o cruzamento

**O quê:** nada que gera conversão sai do ar. Ficam no site: o botão de WhatsApp,
o número **(11) 96433-8480**, o link do LinkedIn no rodapé e as páginas de
acompanhamento. O que sai é apenas o que é **legível por máquina** e o que é
**detalhe operacional sem valor pro visitante**.

**Por quê:**
- O número é o principal canal de conversão do negócio e é o **único** telefone
  que o titular tem. Removê-lo custaria receita real contra um ganho de segurança
  marginal — número de telefone é o dado que os golpistas **mais** têm por outras
  vias (vazamentos de base, operadora, cadastros de loja).
- O risco assimétrico não é o número estar público: é o **cruzamento automático**
  entre número, nome e organização. Esse cruzamento dá pra quebrar sem tirar nada
  da vista do visitante — daí a estratégia.
- Credibilidade: o LinkedIn pessoal no rodapé é sinal de reputação para o
  patrocinador que avalia a empresa. A solução limpa (página de empresa no
  LinkedIn) depende de ação do titular, não do código.

---

## O que a auditoria encontrou

### Evidência: o site NÃO vaza dados pessoais
Varredura do código **e dos dados realmente servidos** (não só do schema):

| Verificação | Resultado |
|---|---|
| 78 projetos, 354 apresentações, 15 clientes escaneados por padrão de CPF/CNPJ/telefone/e-mail | **zero ocorrências** |
| Os 15 "clientes" | são **empresas** (LOGA, Raízen, GM, Ecovias…), não pessoas físicas |
| `clients.email` | existe em 1 registro, mas **nunca** é servido ao público |
| RLS com a chave anon em `clients`, `client_users`, `presentations`, `project_instances` | **0 linhas** retornadas |
| Repositório GitHub | **privado** |

**Conclusão honesta:** golpe bancário com dados precisos (agência, conta, saldo,
nome de gerente) praticamente nunca vem de site institucional — vem de vazamento
de base ou engenharia social no banco/operadora. Este site não tem nenhum desses
dados. A contribuição plausível do site é a etapa de **alvo e pretexto**.

### O que o site expunha de fato
1. **Nome + LinkedIn pessoal** no rodapé de todas as páginas **e no JSON-LD**
   (`Organization.sameAs`) — o campo que o Google usa pra ligar empresa ↔ pessoa
   física de forma estruturada. → **corrigido** (só o JSON-LD).
2. **303 endereços completos** de locais de apresentação. → **corrigido**.
3. **Buckets do Storage listáveis anonimamente** — dava pra enumerar todos os
   arquivos, inclusive fotos de apresentações em escolas (crianças).
   → **migration escrita, ainda não aplicada**.
4. Contradição robots × sitemap × `index:true` em `/acompanhamento`. → **pendente**.

### Fontes fora do nosso controle (contexto importante)
Muito mais ricas que o site e **públicas por lei**: o **SALIC/Rouanet** (proponente,
CNPJ, endereço, valores aprovados por projeto) e **Receita/JUCESP** (quadro
societário). Nenhuma mudança no site altera isso.

---

## Feito (commit `0a2eeab`, branch `worktree-privacy-hardening`)

- `src/app/layout.tsx` — LinkedIn pessoal removido de `Organization.sameAs`.
  Instagram permanece. Comentário no código explica o porquê pra ninguém "consertar" de volta.
- `src/app/actions/public-access.ts` — allowlist explícita de colunas no lugar de
  `select('*')`. **Motivo:** essas queries rodam com `service_role`, que ignora RLS —
  `'*'` significa publicar automaticamente qualquer coluna criada no futuro.
- Apresentações públicas: filtro `status = 'completed'` e `address` fora do payload.
- `src/types/index.ts` — novo tipo `PublicPresentation = Omit<Presentation,'address'>`,
  pra que o **compilador** impeça o endereço de voltar ao público.
- `docs/migrations/20260819_privacy_hardening.sql` — fecha a listagem anônima do Storage.

## Pendente

1. **Rodar a migration** `20260819_privacy_hardening.sql` no SQL Editor do Supabase
   e conferir a query de verificação comentada no fim do arquivo.
   A leitura pública por URL continua funcionando (bucket `public = true` não passa
   por RLS no endpoint `/object/public/`); some só a **enumeração**.
2. **Item 5 — robots × sitemap.** Hoje `robots.ts` bloqueia `/acompanhamento`, o
   `sitemap.ts` submete essas URLs e as páginas declaram `robots: { index: true }`.
   Proposta: indexar a vitrine (`/acompanhamento` e `/acompanhamento/instancia/*`)
   e bloquear só `/acompanhamento/[slug]` (view por cliente, enumerável por slug).
3. **Bucket `roject-images`** (typo, sem o "p"): tem **72 arquivos reais** — NÃO está
   vazio, não apagar sem antes descobrir o que em produção aponta pra ele.
   Existe também `Sponsor-logos` (24 arquivos) e `project-images` (384). Três buckets
   públicos onde provavelmente deveria haver um.

## Ações do lado do titular (é aqui que o ponteiro se move de verdade)

Como o número segue público, o certo é blindar a conta atrás dele:

- [ ] **WhatsApp — verificação em duas etapas (PIN).** Defesa contra clonagem de
      conta, que é exatamente o golpe que se faz a partir de um número público.
- [ ] **Migrar para WhatsApp Business** com nome de perfil "Núcleo Cultural"
      (não o nome pessoal); esconder foto e "visto por último" de quem não é contato.
- [ ] **LinkedIn → Configurações → Visibilidade → desativar "permitir que me
      encontrem pelo número de telefone".** Esse toggle sozinho quebra o cruzamento
      que o site possibilitava: pegar o número no rodapé, jogar no LinkedIn e
      confirmar nome, cargo e empresa. Ocultar também a lista de conexões.
- [ ] **Criar página de empresa no LinkedIn.** Aí rodapé e `sameAs` apontam pra ela
      e o perfil pessoal se desliga sozinho, sem perda de credibilidade. Solução limpa.

### Proteção bancária (independe do site)
- [ ] **Registrato (Banco Central)** — listar todas as contas, chaves Pix e
      empréstimos no CPF.
- [ ] Avisar a gerência do banco para exigir dupla confirmação; revisar limites de Pix.
- [ ] Se houve transação: **B.O.** e acionar o **MED** (Mecanismo Especial de Devolução).

> Nota: remover do site não desfaz o que já foi copiado. Cache do Google e Wayback
> Machine guardam versões antigas — pedir remoção de cache é um passo separado,
> possível só depois que a página mudar em produção.
