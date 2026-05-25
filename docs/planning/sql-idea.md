Schema SQL (Supabase / PostgreSQL)
Esse schema já considera:
projetos reutilizáveis
execuções por cliente
apresentações
métricas
autenticação via Supabase
relacionamento cliente ↔ projeto
⚠️ No Supabase, usuários ficam em auth.users, então usamos referência a essa tabela.

Extensões úteis

create extension if not exists "uuid-ossp";


Tabela de Categorias

create table categories (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  slug text unique not null,
  created_at timestamp default now()
);

Exemplo de categorias:
educação
sustentabilidade
tecnologia

Tabela de Projetos (modelo)
Representa o conceito do projeto.

create table projects (
  id uuid primary key default uuid_generate_v4(),
  title text not null,
  slug text unique not null,
  description text,
  category_id uuid references categories(id),
  cover_image text,
  is_available boolean default true,
  created_at timestamp default now()
);

Exemplo:

Educação Ambiental nas Escolas

Esse projeto pode ser executado várias vezes.

Tabela de Clientes

create table clients (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  company text,
  email text,
  created_at timestamp default now()
);

Exemplo:

Petrobras
Instituto Natura
Prefeitura de Campinas


Relação Usuário ↔ Cliente
Para que vários usuários possam acessar uma empresa.

create table client_users (
  id uuid primary key default uuid_generate_v4(),
  client_id uuid references clients(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  role text default 'client',
  created_at timestamp default now()
);

Roles possíveis:

client
admin


Instâncias de Projeto (execuções)
Cada contratação gera uma instância.

create table project_instances (
  id uuid primary key default uuid_generate_v4(),
  project_id uuid references projects(id) on delete cascade,
  client_id uuid references clients(id) on delete cascade,
  sponsor_name text,
  sponsor_logo text,
  start_date date,
  end_date date,
  status text default 'running',
  created_at timestamp default now()
);

Status:

running
completed
planned

Exemplo:

Projeto Educação Ambiental
Cliente: Petrobras
Ano: 2026


Apresentações
Cada apresentação dentro do projeto.

create table presentations (
  id uuid primary key default uuid_generate_v4(),
  project_instance_id uuid references project_instances(id) on delete cascade,
  title text,
  location_name text,
  address text,
  city text,
  audience integer,
  presentation_date timestamp,
  status text default 'scheduled',
  image text,
  created_at timestamp default now()
);

Status:

scheduled
completed
rescheduled
cancelled


Métricas do Projeto
Opcional (pode ser calculado automaticamente).

create table project_metrics (
  id uuid primary key default uuid_generate_v4(),
  project_instance_id uuid references project_instances(id) on delete cascade,
  people_impacted integer default 0,
  cities_count integer default 0,
  presentations_count integer default 0,
  updated_at timestamp default now()
);


Índices importantes
Para performance.

create index idx_projects_slug on projects(slug);
create index idx_project_instances_project on project_instances(project_id);
create index idx_project_instances_client on project_instances(client_id);
create index idx_presentations_instance on presentations(project_instance_id);


Exemplo de consulta (dashboard)
Buscar projetos de um cliente:

select 
  pi.id,
  p.title,
  pi.sponsor_name,
  pi.status
from project_instances pi
join projects p on pi.project_id = p.id
where pi.client_id = 'CLIENT_ID';


Exemplo de consulta (apresentações)

select *
from presentations
where project_instance_id = 'INSTANCE_ID'
order by presentation_date desc;
