-- =============================================================================
-- Schema inicial: contas, categorias, transações, recorrências e orçamentos.
--
-- Decisões:
-- * Dinheiro em CENTAVOS (bigint). Nunca float: 0.1 + 0.2 != 0.3.
-- * Toda tabela tem user_id e RLS: cada usuário só enxerga as próprias linhas.
-- * Chaves estrangeiras COMPOSTAS (id, user_id) impedem que uma transação
--   aponte para a conta ou categoria de OUTRO usuário, mesmo que alguém
--   descubra o id. A RLS protege a leitura; a FK composta protege a escrita.
-- * A FK (category_id, user_id, type) -> categories(id, user_id, kind) garante
--   no banco que despesa só usa categoria de despesa.
-- =============================================================================

create type public.account_type as enum ('checking', 'savings', 'credit_card', 'cash', 'investment');
create type public.entry_type as enum ('income', 'expense');
create type public.recurrence_frequency as enum ('weekly', 'monthly', 'yearly');

-- -----------------------------------------------------------------------------
-- Contas / carteiras
-- -----------------------------------------------------------------------------
create table public.accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  type public.account_type not null,
  initial_balance_cents bigint not null default 0,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  unique (id, user_id),
  unique (user_id, name)
);

-- -----------------------------------------------------------------------------
-- Categorias
-- -----------------------------------------------------------------------------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  kind public.entry_type not null,
  icon text not null default 'circle' check (char_length(icon) <= 40),
  color text not null default '#64748b' check (color ~ '^#[0-9a-fA-F]{6}$'),
  created_at timestamptz not null default now(),
  unique (id, user_id),
  unique (id, user_id, kind),
  unique (user_id, name, kind)
);

-- -----------------------------------------------------------------------------
-- Regras de recorrência (geram transações futuras)
-- -----------------------------------------------------------------------------
create table public.recurring_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  account_id uuid not null,
  category_id uuid not null,
  type public.entry_type not null,
  amount_cents bigint not null check (amount_cents > 0),
  description text not null default '' check (char_length(description) <= 200),
  frequency public.recurrence_frequency not null,
  start_on date not null,
  end_on date check (end_on is null or end_on >= start_on),
  next_run_on date not null,
  created_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (account_id, user_id) references public.accounts (id, user_id) on delete cascade,
  foreign key (category_id, user_id, type) references public.categories (id, user_id, kind) on delete restrict
);

-- -----------------------------------------------------------------------------
-- Transações
-- -----------------------------------------------------------------------------
create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  account_id uuid not null,
  category_id uuid not null,
  type public.entry_type not null,
  amount_cents bigint not null check (amount_cents > 0),
  occurred_on date not null,
  description text not null default '' check (char_length(description) <= 200),
  tags text[] not null default '{}' check (cardinality(tags) <= 10),
  recurring_rule_id uuid,
  import_hash text,
  created_at timestamptz not null default now(),
  foreign key (account_id, user_id) references public.accounts (id, user_id) on delete cascade,
  foreign key (category_id, user_id, type) references public.categories (id, user_id, kind) on delete restrict,
  foreign key (recurring_rule_id, user_id) references public.recurring_rules (id, user_id) on delete set null (recurring_rule_id),
  -- detecção de duplicatas na importação de CSV
  unique (user_id, import_hash)
);

-- -----------------------------------------------------------------------------
-- Orçamentos mensais por categoria
-- -----------------------------------------------------------------------------
create table public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  category_id uuid not null,
  month date not null check (extract(day from month) = 1),
  limit_cents bigint not null check (limit_cents > 0),
  created_at timestamptz not null default now(),
  -- orçamento só faz sentido para categoria de despesa
  kind public.entry_type not null default 'expense' check (kind = 'expense'),
  foreign key (category_id, user_id, kind) references public.categories (id, user_id, kind) on delete cascade,
  unique (user_id, category_id, month)
);

-- -----------------------------------------------------------------------------
-- Índices (colunas usadas em filtros, ordenação e FKs)
-- -----------------------------------------------------------------------------
create extension if not exists pg_trgm with schema extensions;

create index transactions_user_date_idx on public.transactions (user_id, occurred_on desc);
create index transactions_user_category_date_idx on public.transactions (user_id, category_id, occurred_on);
create index transactions_user_account_date_idx on public.transactions (user_id, account_id, occurred_on);
create index transactions_recurring_rule_idx on public.transactions (recurring_rule_id) where recurring_rule_id is not null;
create index transactions_tags_idx on public.transactions using gin (tags);
create index transactions_description_trgm_idx on public.transactions using gin (description extensions.gin_trgm_ops);
create index categories_user_idx on public.categories (user_id);
create index accounts_user_idx on public.accounts (user_id);
create index budgets_user_month_idx on public.budgets (user_id, month);
create index budgets_category_idx on public.budgets (category_id, user_id, kind);
create index recurring_rules_user_next_idx on public.recurring_rules (user_id, next_run_on);
create index recurring_rules_account_idx on public.recurring_rules (account_id, user_id);
create index recurring_rules_category_idx on public.recurring_rules (category_id, user_id, type);

-- -----------------------------------------------------------------------------
-- Row Level Security: o dono é quem está autenticado.
-- (select auth.uid()) entre parênteses é avaliado uma vez por consulta,
-- não uma vez por linha: bem mais rápido em tabelas grandes.
-- -----------------------------------------------------------------------------
alter table public.accounts enable row level security;
alter table public.categories enable row level security;
alter table public.recurring_rules enable row level security;
alter table public.transactions enable row level security;
alter table public.budgets enable row level security;

create policy "dono gerencia suas contas" on public.accounts
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "dono gerencia suas categorias" on public.categories
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "dono gerencia suas recorrencias" on public.recurring_rules
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "dono gerencia suas transacoes" on public.transactions
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "dono gerencia seus orcamentos" on public.budgets
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Usuários anônimos não acessam nada.
revoke all on public.accounts, public.categories, public.recurring_rules,
  public.transactions, public.budgets from anon;

-- -----------------------------------------------------------------------------
-- Novo usuário já começa com categorias e uma conta padrão.
-- security definer: roda com permissão do dono da função (precisa inserir
-- para o novo usuário). search_path vazio evita sequestro de funções.
-- -----------------------------------------------------------------------------
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.accounts (user_id, name, type) values
    (new.id, 'Conta corrente', 'checking');

  insert into public.categories (user_id, name, kind, icon, color) values
    (new.id, 'Salário',      'income',  'briefcase',      '#16a34a'),
    (new.id, 'Freelance',    'income',  'laptop',         '#0d9488'),
    (new.id, 'Rendimentos',  'income',  'trending-up',    '#0891b2'),
    (new.id, 'Moradia',      'expense', 'home',           '#7c3aed'),
    (new.id, 'Alimentação',  'expense', 'utensils',       '#ea580c'),
    (new.id, 'Transporte',   'expense', 'car',            '#2563eb'),
    (new.id, 'Saúde',        'expense', 'heart-pulse',    '#dc2626'),
    (new.id, 'Lazer',        'expense', 'gamepad-2',      '#db2777'),
    (new.id, 'Educação',     'expense', 'graduation-cap', '#4f46e5'),
    (new.id, 'Assinaturas',  'expense', 'repeat',         '#9333ea'),
    (new.id, 'Compras',      'expense', 'shopping-bag',   '#ca8a04'),
    (new.id, 'Outros',       'expense', 'circle',         '#64748b');

  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
