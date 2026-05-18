-- Índices de performance para queries das páginas públicas e admin.
-- Idempotente: pode rodar várias vezes.
-- Rode no Supabase SQL Editor.

-- projects: filtros das listagens públicas
CREATE INDEX IF NOT EXISTS idx_projects_is_realized
  ON projects(is_realized) WHERE is_realized = true;

CREATE INDEX IF NOT EXISTS idx_projects_is_available
  ON projects(is_available) WHERE is_available = true;

CREATE INDEX IF NOT EXISTS idx_projects_slug
  ON projects(slug);

CREATE INDEX IF NOT EXISTS idx_projects_category_id
  ON projects(category_id);

-- project_instances: filtros e joins
CREATE INDEX IF NOT EXISTS idx_project_instances_status
  ON project_instances(status);

CREATE INDEX IF NOT EXISTS idx_project_instances_project_id
  ON project_instances(project_id);

CREATE INDEX IF NOT EXISTS idx_project_instances_client_id
  ON project_instances(client_id);

-- presentations: join + filtro por instância
CREATE INDEX IF NOT EXISTS idx_presentations_instance_id
  ON presentations(project_instance_id);

CREATE INDEX IF NOT EXISTS idx_presentations_date
  ON presentations(presentation_date DESC);

-- project_metrics: join 1:1 por instância
CREATE INDEX IF NOT EXISTS idx_project_metrics_instance_id
  ON project_metrics(project_instance_id);

-- client_users: middleware checa role por user_id em todo request /admin/*
CREATE INDEX IF NOT EXISTS idx_client_users_user_id
  ON client_users(user_id);

-- clients: lookup por slug em /acompanhamento/[slug]
CREATE INDEX IF NOT EXISTS idx_clients_slug
  ON clients(slug);
