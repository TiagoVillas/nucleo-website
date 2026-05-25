Roadmap de Desenvolvimento
Agora vem a parte mais importante para não se perder.
A ordem abaixo evita retrabalho.

Fase 1 — Setup do projeto
Objetivo: ter base funcional.
Passos:
1️⃣ Criar projeto Next.js

npx create-next-app

2️⃣ Instalar dependências

tailwind
supabase-js

3️⃣ Configurar Tailwind
4️⃣ Criar repositório GitHub
5️⃣ Conectar deploy automático na Vercel

Fase 2 — Configurar Supabase
1️⃣ Criar projeto Supabase
2️⃣ Rodar o schema SQL
3️⃣ Configurar Storage
Criar bucket:

project-images

4️⃣ Configurar autenticação
Habilitar:

email login


Fase 3 — Integração Supabase no Next
Criar client:

/src/lib/supabase.ts

Adicionar:

NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY


Fase 4 — Layout base do site
Criar estrutura de páginas:

/
 /projetos
 /projetos/[slug]
 /disponiveis
 /login

Criar:
Header
Footer
Layout global

Fase 5 — Página de projetos
Criar:

/projetos

Buscar projetos do banco.
Exibir como:

grid de cards

Card contém:
imagem
título
categoria

Fase 6 — Página individual do projeto
Criar rota dinâmica:

/projetos/[slug]

Mostrar:
capa
descrição
informações

Fase 7 — Sistema de login
Criar página:

/login

Implementar login com Supabase Auth.
Após login:

redirect /dashboard


Fase 8 — Dashboard cliente
Página:

/dashboard

Mostrar:

projetos do cliente

Cada projeto:

card


Fase 9 — Página de acompanhamento

/dashboard/projeto/[id]

Mostrar:
capa
patrocinador
métricas
lista de apresentações

Fase 10 — Sistema de upload de imagem
Criar função:

uploadImage()

Fluxo:

upload → Supabase Storage → salvar URL


Fase 11 — Painel admin
Criar rota protegida:

/admin

Criar páginas:

/admin/projects
/admin/projects/new
/admin/projects/[id]
/admin/presentations
/admin/clients


Fase 12 — Middleware de segurança
Criar:

middleware.ts

Verificar:

usuario logado
role = admin


Fase 13 — Editor de texto
Adicionar editor:

Tiptap

Para:

descrição de projetos


Fase 14 — Performance
Adicionar:
Next Image
caching
lazy loading

Fase 15 — SEO
Adicionar:
metadata
open graph
sitemap

3️⃣ Ordem REALISTA de construção
A sequência ideal:

1 setup projeto
2 banco
3 layout
4 página projetos
5 página projeto
6 login
7 dashboard
8 apresentações
9 upload imagens
10 admin
11 segurança
12 SEO
