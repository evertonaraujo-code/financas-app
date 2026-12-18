-- Usuário de demonstração (público de propósito: é a conta que recrutadores
-- usam para ver o dashboard). Rode no SQL Editor do Supabase.
--   e-mail: demo@financas.test
--   senha:  Demo-MbY00ueT
-- O trigger on_auth_user_created cria a conta e as categorias padrão.
do $$
declare
  demo_id uuid := gen_random_uuid();
begin
  if exists (select 1 from auth.users where email = 'demo@financas.test') then
    raise notice 'Usuário demo já existe';
    return;
  end if;

  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password,
    email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at, confirmation_token, recovery_token,
    email_change, email_change_token_new
  ) values (
    '00000000-0000-0000-0000-000000000000', demo_id, 'authenticated', 'authenticated',
    'demo@financas.test', extensions.crypt('Demo-MbY00ueT', extensions.gen_salt('bf')),
    now(), '{"provider":"email","providers":["email"]}', '{}',
    now(), now(), '', '', '', ''
  );

  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (
    gen_random_uuid(), demo_id, demo_id::text,
    jsonb_build_object('sub', demo_id::text, 'email', 'demo@financas.test', 'email_verified', true),
    'email', now(), now(), now()
  );
end;
$$;
