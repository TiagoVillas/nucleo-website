# PDR — Plataforma de Projetos e Acompanhamento de Clientes

## 1. Visão Geral do Projeto

O projeto consiste no desenvolvimento de um website institucional com área autenticada para acompanhamento de projetos por clientes e patrocinadores.

A plataforma terá dois grandes objetivos:

1. Apresentar os projetos publicamente para fins institucionais e comerciais.
2. Permitir que clientes acompanhem o andamento dos projetos em que participam.

O sistema será construído e mantido por um único desenvolvedor e deverá priorizar:

- simplicidade de manutenção
- performance
- SEO
- escalabilidade moderada
- flexibilidade de interface
- facilidade de atualização de conteúdo

O conteúdo dos projetos será atualizado com frequência, principalmente na área de acompanhamento, onde novas apresentações ocorrerão diariamente.

---

# 2. Estrutura Geral da Plataforma

A aplicação será dividida em três grandes áreas:

## 2.1 Site Público

Responsável por marketing, SEO e apresentação institucional.

Páginas principais:

- Landing Page
- Projetos Realizados
- Projetos Disponíveis
- Página individual de cada projeto

Estrutura:

/
 /projetos
 /projetos/[slug]
 /disponiveis

---

## 2.2 Área de Cliente (Dashboard)

Área acessível apenas por login.

Clientes poderão visualizar os projetos em que participam e acompanhar o andamento das apresentações.

Estrutura:

/login  
/dashboard  
/dashboard/projeto/[id]

Conteúdo exibido:

- imagem de capa do projeto
- logo do patrocinador
- métricas do projeto
- lista de apresentações realizadas ou agendadas

---

## 2.3 Painel Administrativo

Área interna para gerenciamento da plataforma.

Somente usuários administradores terão acesso.

Estrutura:

/admin  
/admin/projects  
/admin/projects/new  
/admin/projects/[id]  
/admin/projects/[id]/presentations  
/admin/clients  

Funções principais:

- criar projetos
- editar projetos
- criar execuções de projeto
- associar clientes
- adicionar apresentações
- subir imagens
- atualizar métricas

---

# 3. Arquitetura Tecnológica (Tech Stack)

## 3.1 Frontend

Framework:

Next.js

Motivos:

- excelente SEO
- ótimo suporte para aplicações híbridas (site + app)
- renderização estática e dinâmica
- integração simples com Vercel
- alto desempenho

---

## 3.2 UI Framework

Tailwind CSS

Motivos:

- controle total de design
- alta customização
- rapidez de desenvolvimento

Possível complemento:

shadcn/ui

Motivos:

- componentes prontos
- fácil customização
- consistência visual

---

## 3.3 Backend e Banco de Dados

Plataforma:

Supabase

Serviços utilizados:

- PostgreSQL Database
- Supabase Auth
- Supabase Storage

Motivos:

- backend completo
- autenticação pronta
- storage integrado
- baixo custo inicial
- simplicidade de implementação

---

## 3.4 Upload de Imagens

Sistema:

Supabase Storage

Fluxo:

Admin → upload imagem → armazenamento no storage → URL salva no banco

---

## 3.5 Autenticação

Sistema:

Supabase Auth

Tipos de usuários:

- admin
- client

Campo de controle:

users.role

---

## 3.6 Hospedagem

Plataforma:

Vercel

Motivos:

- otimizado para Next.js
- deploy automático
- CDN global
- ótima performance

Fluxo de deploy:

GitHub → Vercel → produção

---

## 3.7 Domínio

Domínio comprado na Hostinger.

Fluxo final:

Domínio (Hostinger) → DNS → Vercel → aplicação Next.js

---

# 4. Modelagem de Dados

Para permitir flexibilidade e escalabilidade, o sistema separa:

Projeto (modelo)  
Execução do projeto (instância)

---

# 4.1 Projects (Modelo de Projeto)

Representa o projeto em si.

Tabela:

projects

Campos:

id  
title  
slug  
description  
category_id  
cover_image  
is_available  
created_at  

---

# 4.2 Project Instances (Execução do Projeto)

Cada vez que um cliente contrata um projeto, uma nova instância é criada.

Tabela:

project_instances

Campos:

id  
project_id  
client_id  
sponsor_name  
sponsor_logo  
start_date  
end_date  
status  

Status possíveis:

running  
completed  
planned  

---

# 4.3 Presentations (Apresentações)

Representa cada apresentação realizada dentro de um projeto.

Tabela:

presentations

Campos:

id  
project_instance_id  
title  
location_name  
address  
city  
audience  
presentation_date  
status  
image  

Status possíveis:

scheduled  
completed  
rescheduled  
cancelled  

---

# 4.4 Clients

Empresas ou patrocinadores.

Tabela:

clients

Campos:

id  
name  
company  
email  

---

# 4.5 Categories

Categorias de projetos para organização e SEO.

Tabela:

categories

Campos:

id  
name  
slug  

---

# 4.6 Métricas do Projeto

Podem ser calculadas automaticamente ou armazenadas.

Tabela opcional:

project_instance_metrics

Campos:

id  
project_instance_id  
people_impacted  
cities_count  
presentations_count  

---

# 5. Estrutura de Rotas do Next.js

/app

page.tsx  
/projetos/page.tsx  
/projetos/[slug]/page.tsx  
/disponiveis/page.tsx  

/login/page.tsx  
/dashboard/page.tsx  
/dashboard/projeto/[id]/page.tsx  

/admin/page.tsx  
/admin/projects/page.tsx  
/admin/projects/new/page.tsx  
/admin/projects/[id]/page.tsx  
/admin/projects/[id]/presentations/page.tsx  
/admin/clients/page.tsx  

---

# 6. Estrutura de Pastas do Projeto

src/

app/  
components/  
lib/  
services/  
types/  
utils/  

Descrição:

app → rotas Next.js  
components → componentes reutilizáveis  
lib → configuração Supabase  
services → lógica de dados  
types → tipos TypeScript  
utils → funções auxiliares  

---

# 7. Página de Acompanhamento do Projeto

Layout da página:

Imagem de capa  
Logo do patrocinador  

Informações:

- pessoas impactadas
- número de cidades
- número de apresentações

Lista de apresentações:

Cada apresentação exibida como card contendo:

- foto
- nome do local
- endereço
- cidade
- público
- data
- horário
- status

---

# 8. Página Pública de Projeto

URL:

/projetos/[slug]

Conteúdo inicial:

- título
- imagem
- descrição
- categoria
- cidades
- pessoas impactadas

Conteúdo futuro:

- galeria
- vídeos
- notícias
- depoimentos
- materiais de imprensa

---

# 9. Editor de Texto

Editor visual para descrição de projetos.

Opções consideradas:

Tiptap  
Lexical

Recomendação:

Tiptap

Motivos:

- flexível
- moderno
- integração com React

---

# 10. Segurança

O acesso ao admin será protegido por autenticação.

Middleware do Next.js verificará:

1. usuário logado
2. role do usuário

Fluxo:

acesso /admin → verifica sessão → verifica role → permite ou bloqueia acesso

---

# 11. Escalabilidade Esperada

Sistema projetado inicialmente para:

- aproximadamente 100 clientes
- centenas de projetos
- milhares de apresentações
- milhares de imagens

Supabase Storage + Next Image Optimization serão utilizados para garantir performance.

---

# 12. Fluxo de Atualização de Conteúdo

Processo operacional:

1. Admin recebe informações das apresentações.
2. Admin entra no painel administrativo.
3. Admin cria ou atualiza uma apresentação.
4. Admin faz upload da imagem.
5. Sistema salva dados no banco.
6. Cliente visualiza atualização no dashboard.

---

# 13. Evoluções Futuras Possíveis

- upload de arquivos por clientes
- comentários
- relatórios automáticos
- automação de atualizações
- notificações
- integração com APIs externas