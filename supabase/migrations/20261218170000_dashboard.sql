-- =============================================================================
-- Funções do dashboard: as somas são feitas no banco, não no navegador.
--
-- Decisões:
-- * security invoker: a função roda com a permissão de quem chama, então a
--   RLS continua valendo e cada usuário só soma as próprias transações.
-- * search_path vazio e nomes qualificados (public.x) evitam sequestro de
--   funções por objetos com o mesmo nome em outro schema.
-- * stable: só lê dados; o Postgres pode otimizar chamadas repetidas.
-- * Somas viram bigint (centavos). sum(bigint) devolve numeric; o cast mantém
--   o tipo inteiro que o resto do app espera.
-- * A data de "hoje" vem do cliente (p_today), para respeitar o fuso horário
--   do usuário em vez do relógio do servidor (UTC).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Receitas e despesas de um intervalo de datas (inclusive nas duas pontas)
-- -----------------------------------------------------------------------------
create function public.period_totals(p_from date, p_to date)
returns table (income_cents bigint, expense_cents bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    coalesce(sum(t.amount_cents) filter (where t.type = 'income'), 0)::bigint,
    coalesce(sum(t.amount_cents) filter (where t.type = 'expense'), 0)::bigint
  from public.transactions t
  where t.occurred_on between p_from and p_to;
$$;

-- -----------------------------------------------------------------------------
-- Totais por mês dos últimos p_months meses, terminando no mês de p_today.
-- generate_series garante uma linha por mês, mesmo sem nenhuma transação.
-- -----------------------------------------------------------------------------
create function public.monthly_totals(p_today date, p_months int default 12)
returns table (month date, income_cents bigint, expense_cents bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  with months as (
    select generate_series(
      date_trunc('month', p_today) - make_interval(months => greatest(p_months, 1) - 1),
      date_trunc('month', p_today),
      interval '1 month'
    )::date as month
  )
  select
    m.month,
    coalesce(sum(t.amount_cents) filter (where t.type = 'income'), 0)::bigint,
    coalesce(sum(t.amount_cents) filter (where t.type = 'expense'), 0)::bigint
  from months m
  left join public.transactions t
    on t.occurred_on >= m.month
   and t.occurred_on < (m.month + interval '1 month')::date
   and t.occurred_on <= p_today
  group by m.month
  order by m.month;
$$;

-- -----------------------------------------------------------------------------
-- Saldo atual de cada conta ativa: saldo inicial + receitas - despesas,
-- contando só transações até hoje (lançamentos futuros não entram).
-- -----------------------------------------------------------------------------
create function public.account_balances(p_today date)
returns table (id uuid, name text, type public.account_type, balance_cents bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    a.id,
    a.name,
    a.type,
    (a.initial_balance_cents
      + coalesce(sum(case when t.type = 'income' then t.amount_cents else -t.amount_cents end), 0))::bigint
  from public.accounts a
  left join public.transactions t
    on t.account_id = a.id
   and t.occurred_on <= p_today
  where not a.archived
  group by a.id
  order by a.name;
$$;

-- -----------------------------------------------------------------------------
-- Orçamentos de um mês com o quanto já foi gasto em cada categoria,
-- contando só despesas até hoje (lançamentos futuros ainda não foram gastos).
-- -----------------------------------------------------------------------------
create function public.budget_progress(p_month date, p_today date)
returns table (
  budget_id uuid,
  category_id uuid,
  category_name text,
  category_icon text,
  category_color text,
  limit_cents bigint,
  spent_cents bigint
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    b.id,
    c.id,
    c.name,
    c.icon,
    c.color,
    b.limit_cents,
    coalesce(sum(t.amount_cents), 0)::bigint
  from public.budgets b
  join public.categories c on c.id = b.category_id
  left join public.transactions t
    on t.category_id = b.category_id
   and t.type = 'expense'
   and t.occurred_on >= date_trunc('month', p_month)::date
   and t.occurred_on < (date_trunc('month', p_month) + interval '1 month')::date
   and t.occurred_on <= p_today
  where b.month = date_trunc('month', p_month)::date
  group by b.id, c.id
  order by c.name;
$$;

-- Só usuários logados chamam; anônimos não.
revoke execute on function
  public.period_totals(date, date),
  public.monthly_totals(date, int),
  public.account_balances(date),
  public.budget_progress(date, date)
from public, anon;

grant execute on function
  public.period_totals(date, date),
  public.monthly_totals(date, int),
  public.account_balances(date),
  public.budget_progress(date, date)
to authenticated;
