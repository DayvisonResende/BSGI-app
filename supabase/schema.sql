-- =====================================================================
--  Calendário de atividades — SETUP COMPLETO do Supabase (PostgreSQL)
--
--  Este arquivo é a ÚNICA fonte de verdade do backend. Pode ser rodado
--  mais de uma vez sem quebrar nada (é idempotente). Para replicar o
--  app em outro projeto Supabase, siga os passos abaixo.
--
--  PASSO A PASSO
--  1. Crie um projeto em https://supabase.com (gratuito).
--  2. Abra este arquivo, troque 'seu-email@exemplo.com' (lá no final,
--     seção "ADMINISTRADOR") pelo e-mail que será o administrador.
--  3. Supabase → SQL Editor → New query → cole TUDO → Run.
--  4. Supabase → Project Settings → API: copie "Project URL" e a chave
--     "anon public" para o arquivo config.js do app.
--  5. Supabase → Authentication → URL Configuration:
--       • Site URL: o endereço onde o app será publicado
--         (ex.: https://seusite.netlify.app). Para testar no
--         computador use http://localhost:5500 (ou a porta que usar).
--       • Redirect URLs: adicione o mesmo endereço (usado nos e-mails
--         de confirmação e de recuperação de senha).
--  6. (Opcional) Authentication → Providers → Email: desligue
--     "Confirm email" se quiser que as pessoas entrem logo após criar
--     a conta, sem precisar clicar no link do e-mail.
--  7. Abra o app, clique em "Entrar → Criar conta" usando o e-mail do
--     administrador. Pronto: aparece a aba "Administração".
--  8. Na Administração: crie distritos e células, cadastre as pessoas
--     (nome + e-mail) e marque quais calendários cada uma pode editar.
--     Cada pessoa cria a própria conta no app com o MESMO e-mail.
--
--  SEGURANÇA: a chave "anon" pode ficar no front-end porque todas as
--  tabelas usam Row Level Security. Visitantes só LEEM; escrever exige
--  login e permissão. NUNCA coloque a chave "service_role" no app.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- Tabelas --------------------------------------------------

-- Sede, distritos e células (cada um tem seu próprio calendário)
create table if not exists public.unidades (
  id         uuid primary key default gen_random_uuid(),
  nome       text not null check (length(trim(nome)) > 0),
  tipo       text not null check (tipo in ('geral','distrito','celula')),
  pai_id     uuid references public.unidades(id) on delete restrict,
  ordem      int  not null default 0,
  created_at timestamptz not null default now(),
  check ((tipo = 'celula') = (pai_id is not null))
);

-- Tipos de atividade (nome + cor), editáveis pelo administrador
create table if not exists public.tipos (
  id         uuid primary key default gen_random_uuid(),
  nome       text not null check (length(trim(nome)) > 0),
  cor        text not null default '#4b5563' check (cor ~ '^#[0-9a-fA-F]{6}$'),
  ordem      int  not null default 0,
  created_at timestamptz not null default now()
);

-- Atividades
create table if not exists public.atividades (
  id          uuid primary key default gen_random_uuid(),
  unidade_id  uuid not null references public.unidades(id) on delete cascade,
  tipo_id     uuid references public.tipos(id) on delete set null,
  titulo      text not null check (length(trim(titulo)) > 0),
  data        date not null,
  hora_inicio time not null,
  hora_fim    time,
  local       text,
  responsavel text,
  descricao   text,
  serie_id    uuid,                       -- atividades repetidas compartilham o mesmo serie_id
  criado_por  uuid default auth.uid(),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  check (hora_fim is null or hora_fim > hora_inicio)
);
create index if not exists atividades_data_idx  on public.atividades (data);
create index if not exists atividades_serie_idx on public.atividades (serie_id) where serie_id is not null;
create index if not exists atividades_un_idx    on public.atividades (unidade_id);

-- Pessoas autorizadas (pelo e-mail). A pessoa cria a conta com este e-mail e já entra com acesso.
create table if not exists public.membros (
  email      text primary key check (email = lower(email)),
  nome       text not null,
  papel      text not null default 'editor' check (papel in ('admin','editor')),
  created_at timestamptz not null default now()
);

-- Quais calendários cada editor pode alterar (marcar um distrito libera também as células dele)
create table if not exists public.permissoes (
  email      text not null references public.membros(email) on delete cascade on update cascade,
  unidade_id uuid not null references public.unidades(id) on delete cascade,
  primary key (email, unidade_id)
);

-- ---------- Funções de segurança ------------------------------------

create or replace function public.meu_email() returns text
language sql stable as $$
  select lower(coalesce(auth.jwt() ->> 'email', ''))
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from membros where email = meu_email() and papel = 'admin')
$$;

create or replace function public.pode_editar(un uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select is_admin() or exists (
    select 1
      from permissoes p
      join unidades u on u.id = un
     where p.email = meu_email()
       and (p.unidade_id = u.id or p.unidade_id = u.pai_id)
  )
$$;

create or replace function public.tocar_updated_at() returns trigger
language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

drop trigger if exists atividades_updated on public.atividades;
create trigger atividades_updated before update on public.atividades
for each row execute function public.tocar_updated_at();

-- ---------- Row Level Security --------------------------------------

alter table public.unidades   enable row level security;
alter table public.tipos      enable row level security;
alter table public.atividades enable row level security;
alter table public.membros    enable row level security;
alter table public.permissoes enable row level security;

-- Leitura pública (visitantes veem tudo sem senha)
drop policy if exists unidades_ler   on public.unidades;
drop policy if exists tipos_ler      on public.tipos;
drop policy if exists atividades_ler on public.atividades;
create policy unidades_ler   on public.unidades   for select using (true);
create policy tipos_ler      on public.tipos      for select using (true);
create policy atividades_ler on public.atividades for select using (true);

-- Unidades e tipos: só administrador altera
drop policy if exists unidades_admin on public.unidades;
drop policy if exists tipos_admin    on public.tipos;
create policy unidades_admin on public.unidades for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy tipos_admin on public.tipos for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Atividades: quem tem permissão naquele calendário
drop policy if exists atividades_inserir on public.atividades;
drop policy if exists atividades_editar  on public.atividades;
drop policy if exists atividades_apagar  on public.atividades;
create policy atividades_inserir on public.atividades for insert to authenticated
  with check (public.pode_editar(unidade_id));
create policy atividades_editar on public.atividades for update to authenticated
  using (public.pode_editar(unidade_id)) with check (public.pode_editar(unidade_id));
create policy atividades_apagar on public.atividades for delete to authenticated
  using (public.pode_editar(unidade_id));

-- Membros e permissões: cada um vê os próprios; administrador vê e altera todos
drop policy if exists membros_ler    on public.membros;
drop policy if exists membros_admin  on public.membros;
drop policy if exists perms_ler      on public.permissoes;
drop policy if exists perms_admin    on public.permissoes;
create policy membros_ler on public.membros for select to authenticated
  using (email = public.meu_email() or public.is_admin());
create policy membros_admin on public.membros for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy perms_ler on public.permissoes for select to authenticated
  using (email = public.meu_email() or public.is_admin());
create policy perms_admin on public.permissoes for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

grant usage on schema public to anon, authenticated;
grant select on public.unidades, public.tipos, public.atividades to anon, authenticated;
grant insert, update, delete on public.unidades, public.tipos, public.atividades to authenticated;
grant select, insert, update, delete on public.membros, public.permissoes to authenticated;

-- ---------- Tempo real (atualiza a tela de todos quando algo muda) ----
do $$ begin
  begin alter publication supabase_realtime add table public.atividades; exception when others then null; end;
  begin alter publication supabase_realtime add table public.unidades;   exception when others then null; end;
  begin alter publication supabase_realtime add table public.tipos;      exception when others then null; end;
end $$;

-- ---------- Dados iniciais -------------------------------------------

insert into public.tipos (nome, cor, ordem)
select * from (values
  ('Celebração',     '#1f5fbf', 1),
  ('Oração',         '#7b3fb2', 2),
  ('Estudo',         '#2e7d32', 3),
  ('Jovens',         '#d35400', 4),
  ('Ação social',    '#c0392b', 5),
  ('Festa / Evento', '#8a6d00', 6),
  ('Reunião',        '#4b5563', 7)
) v(nome, cor, ordem)
where not exists (select 1 from public.tipos);

insert into public.unidades (nome, tipo, ordem)
select 'Sede', 'geral', 0
where not exists (select 1 from public.unidades where tipo = 'geral');

-- ---------- ADMINISTRADOR --------------------------------------------
-- >>> TROQUE pelo SEU e-mail. Depois crie a conta no app com este mesmo e-mail. <<<
insert into public.membros (email, nome, papel)
values (lower('seu-email@exemplo.com'), 'Administrador', 'admin')
on conflict (email) do update set papel = 'admin';

-- ---------- DADOS DE EXEMPLO (OPCIONAL) ------------------------------
-- Remova os "--" do bloco abaixo se quiser começar com distritos e
-- células de exemplo. Você também pode criar tudo pela tela de
-- Administração do app.
--
-- do $$
-- declare d1 uuid; d2 uuid;
-- begin
--   insert into public.unidades (nome, tipo) values ('Distrito Norte','distrito') returning id into d1;
--   insert into public.unidades (nome, tipo) values ('Distrito Sul','distrito')   returning id into d2;
--   insert into public.unidades (nome, tipo, pai_id) values
--     ('Célula Esperança','celula',d1), ('Célula Vida Nova','celula',d1),
--     ('Célula Fé','celula',d2),        ('Célula Graça','celula',d2);
-- end $$;

-- ---------- VERIFICAÇÃO ----------------------------------------------
-- Deve listar as 5 tabelas, todas com rls_ativo = true.
select c.relname as tabela, c.relrowsecurity as rls_ativo
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname in ('unidades','tipos','atividades','membros','permissoes')
order by 1;
