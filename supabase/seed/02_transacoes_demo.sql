-- Dados de demonstração: 12 meses de transações realistas para o usuário demo.
-- Pode rodar de novo quando quiser: apaga as transações do demo e recria,
-- sempre terminando no mês atual (o dashboard nunca fica "velho").
-- setseed deixa os valores aleatórios iguais a cada execução.
do $$
declare
  demo uuid;
  corrente uuid;
  cartao uuid;
  poupanca uuid;
  cat jsonb;
  mes date;
  dia date;
  hoje date := current_date;
  i int;
  faturas_pagas bigint;
begin
  select id into demo from auth.users where email = 'demo@financas.test';
  if demo is null then
    raise exception 'Rode antes o 01_usuario_demo.sql';
  end if;

  perform setseed(0.42);

  delete from public.transactions where user_id = demo;
  delete from public.budgets where user_id = demo;

  insert into public.accounts (user_id, name, type, initial_balance_cents) values
    (demo, 'Cartão de crédito', 'credit_card', 0),
    (demo, 'Poupança', 'savings', 500000)
  on conflict (user_id, name) do nothing;
  update public.accounts set initial_balance_cents = 320000 where user_id = demo and name = 'Conta corrente';

  select id into corrente from public.accounts where user_id = demo and name = 'Conta corrente';
  select id into cartao from public.accounts where user_id = demo and name = 'Cartão de crédito';
  select id into poupanca from public.accounts where user_id = demo and name = 'Poupança';
  select jsonb_object_agg(name, id) into cat from public.categories where user_id = demo;

  for i in 0..11 loop
    mes := (date_trunc('month', hoje) - make_interval(months => 11 - i))::date;

    -- Receitas
    insert into public.transactions (user_id, account_id, category_id, type, amount_cents, occurred_on, description, tags)
    select demo, corrente, (cat->>'Salário')::uuid, 'income', 650000 + (case when i >= 6 then 50000 else 0 end), mes + 4, 'Salário', '{}'
    where mes + 4 <= hoje;

    if random() < 0.6 then
      insert into public.transactions (user_id, account_id, category_id, type, amount_cents, occurred_on, description, tags)
      select demo, corrente, (cat->>'Freelance')::uuid, 'income', (80000 + random() * 170000)::bigint, x.d,
             (array['Site institucional', 'Landing page', 'Manutenção de sistema', 'Consultoria'])[1 + (random() * 3)::int], '{trabalho}'
      from (select mes + 14 + (random() * 10)::int as d) as x
      where x.d <= hoje;
    end if;

    insert into public.transactions (user_id, account_id, category_id, type, amount_cents, occurred_on, description, tags)
    select demo, poupanca, (cat->>'Rendimentos')::uuid, 'income', (3500 + random() * 1500)::bigint, mes + 27, 'Rendimento da poupança', '{}'
    where mes + 27 <= hoje;

    -- Despesas fixas
    insert into public.transactions (user_id, account_id, category_id, type, amount_cents, occurred_on, description, tags)
    select demo, corrente, (cat->>'Moradia')::uuid, 'expense', v.valor, mes + v.dia, v.descricao, v.tags
    from (values
      (180000::bigint, 9, 'Aluguel', '{casa,fixo}'::text[]),
      ((14000 + random() * 9000)::bigint, 14, 'Conta de luz', '{casa}'::text[]),
      ((6500 + random() * 3000)::bigint, 14, 'Conta de água', '{casa}'::text[]),
      (11990::bigint, 19, 'Internet', '{casa,fixo}'::text[])
    ) as v(valor, dia, descricao, tags)
    where mes + v.dia <= hoje;

    insert into public.transactions (user_id, account_id, category_id, type, amount_cents, occurred_on, description, tags)
    select demo, cartao, (cat->>'Assinaturas')::uuid, 'expense', v.valor, mes + v.dia, v.descricao, '{fixo}'
    from (values (5590::bigint, 2, 'Streaming de vídeo'), (2190::bigint, 7, 'Streaming de música'), (9990::bigint, 1, 'Academia')) as v(valor, dia, descricao)
    where mes + v.dia <= hoje;

    insert into public.transactions (user_id, account_id, category_id, type, amount_cents, occurred_on, description, tags)
    select demo, corrente, (cat->>'Educação')::uuid, 'expense', 19900, mes + 11, 'Curso online de programação', '{estudo}'
    where mes + 11 <= hoje;

    -- Despesas variáveis
    for dia in select generate_series(mes, (mes + interval '1 month' - interval '1 day')::date, interval '1 day')::date loop
      exit when dia > hoje;

      if extract(isodow from dia) = 6 then
        insert into public.transactions (user_id, account_id, category_id, type, amount_cents, occurred_on, description, tags)
        values (demo, cartao, (cat->>'Alimentação')::uuid, 'expense', (18000 + random() * 27000)::bigint, dia, 'Mercado', '{mercado}');
      end if;

      if random() < 0.18 then
        insert into public.transactions (user_id, account_id, category_id, type, amount_cents, occurred_on, description, tags)
        values (demo, cartao, (cat->>'Alimentação')::uuid, 'expense', (2500 + random() * 6500)::bigint, dia,
                (array['Restaurante', 'Delivery', 'Padaria', 'Lanchonete'])[1 + (random() * 3)::int], '{}');
      end if;

      if extract(isodow from dia) between 1 and 5 and random() < 0.3 then
        insert into public.transactions (user_id, account_id, category_id, type, amount_cents, occurred_on, description, tags)
        values (demo, corrente, (cat->>'Transporte')::uuid, 'expense', (1200 + random() * 3300)::bigint, dia,
                (array['Aplicativo de transporte', 'Ônibus', 'Combustível'])[1 + (random() * 2)::int], '{}');
      end if;

      if extract(isodow from dia) in (5, 6, 7) and random() < 0.25 then
        insert into public.transactions (user_id, account_id, category_id, type, amount_cents, occurred_on, description, tags)
        values (demo, cartao, (cat->>'Lazer')::uuid, 'expense', (4000 + random() * 16000)::bigint, dia,
                (array['Cinema', 'Bar com amigos', 'Show', 'Passeio'])[1 + (random() * 3)::int], '{lazer}');
      end if;

      if random() < 0.05 then
        insert into public.transactions (user_id, account_id, category_id, type, amount_cents, occurred_on, description, tags)
        values (demo, cartao, (cat->>'Compras')::uuid, 'expense', (6000 + random() * 44000)::bigint, dia,
                (array['Roupas', 'Eletrônicos', 'Casa e decoração', 'Presente'])[1 + (random() * 3)::int], '{}');
      end if;

      if random() < 0.04 then
        insert into public.transactions (user_id, account_id, category_id, type, amount_cents, occurred_on, description, tags)
        values (demo, corrente, (cat->>'Saúde')::uuid, 'expense', (5000 + random() * 25000)::bigint, dia,
                (array['Farmácia', 'Consulta médica', 'Exame'])[1 + (random() * 2)::int], '{saude}');
      end if;
    end loop;
  end loop;

  -- Picos que deixam os gráficos mais interessantes
  insert into public.transactions (user_id, account_id, category_id, type, amount_cents, occurred_on, description, tags)
  values
    (demo, cartao, (cat->>'Lazer')::uuid, 'expense', 240000, (date_trunc('month', hoje) - interval '5 months')::date + 20, 'Viagem de férias', '{viagem}'),
    (demo, cartao, (cat->>'Compras')::uuid, 'expense', 389900, (date_trunc('month', hoje) - interval '8 months')::date + 12, 'Notebook novo', '{trabalho}'),
    (demo, corrente, (cat->>'Salário')::uuid, 'income', 325000, (date_trunc('month', hoje) - interval '1 month')::date + 19, '13º salário', '{}');

  -- Orçamentos do mês atual
  insert into public.budgets (user_id, category_id, month, limit_cents)
  select demo, (cat->>v.nome)::uuid, date_trunc('month', hoje)::date, v.limite
  from (values ('Alimentação', 150000::bigint), ('Lazer', 50000::bigint), ('Transporte', 40000::bigint), ('Compras', 30000::bigint)) as v(nome, limite);

  -- Fatura do cartão paga todo mês pela conta corrente.
  -- O app ainda não tem transferência entre contas, e lançar o pagamento como
  -- despesa contaria o mesmo gasto duas vezes (a compra já é despesa no cartão).
  -- Então o pagamento entra pelos saldos iniciais: tudo o que foi comprado no
  -- cartão antes do mês atual saiu da conta corrente. Resultado:
  -- * cartão mostra só a fatura aberta (compras do mês atual);
  -- * conta corrente mostra o que sobrou depois de pagar as faturas;
  -- * receitas, despesas e o saldo total não mudam.
  select coalesce(sum(amount_cents), 0) into faturas_pagas
  from public.transactions
  where user_id = demo and account_id = cartao and type = 'expense'
    and occurred_on < date_trunc('month', hoje)::date;

  update public.accounts set initial_balance_cents = faturas_pagas where id = cartao;
  update public.accounts set initial_balance_cents = 320000 - faturas_pagas where id = corrente;
end;
$$;
