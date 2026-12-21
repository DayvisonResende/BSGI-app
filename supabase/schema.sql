-- =====================================================================
--  Nittei (calendário de atividades) — SETUP COMPLETO do Supabase (PostgreSQL)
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
--  6. CONTAS POR CONVITE (funciona no plano gratuito, sem enviar e-mail):
--       • Authentication → Sign In / Providers: deixe "Allow new users to
--         sign up" LIGADO e "Confirm email" DESLIGADO. O banco só aceita
--         cadastro com e-mail + código de convite (ver MIGRAÇÃO v4), então
--         ninguém consegue criar conta sem ter sido convidado.
--       • Rode este arquivo e depois:
--             select email, convite from public.membros where convite is not null;
--         Abra o app com ?convite=CODIGO (ou "Primeiro acesso") e crie a
--         conta DEV e a do administrador com a senha que você escolher.
--       • Depois disso, o administrador cadastra as pessoas em Administração →
--         Pessoas e envia o convite (link + código) pelo WhatsApp.
--       • Em config.js deixe PERMITIR_CADASTRO: true.
--  2b. Troque também o e-mail da conta DEV (seção "CONTA DEV").
--  7. Abra o app e entre com o e-mail e a senha do administrador (ou da conta
--     DEV). Pronto: aparece a aba "Administração".
--  8. Na Administração: crie distritos e células, cadastre as pessoas
--     (nome + e-mail) e marque quais calendários cada uma pode editar.
--     Cada pessoa cria a conta pelo convite, com o MESMO e-mail cadastrado aqui.
--
--  ESTRUTURA DO ARQUIVO
--    • Versão 1  (início): tabelas, segurança e dados básicos.
--    • Versão 2  (MIGRAÇÃO v2): hierarquia flexível, atividades de dia
--      inteiro / vários dias, divisões, períodos e feriados, datas
--      anuais e orientações do mês. Roda por cima da versão 1, tanto
--      em projeto novo quanto em um que já tinha dados.
--    • Versão 3  (MIGRAÇÃO v3): conta DEV de manutenção (invisível).
--    • Versão 4  (MIGRAÇÃO v4): convites para criar contas pelo app.
--    • Versão 5  (MIGRAÇÃO v5): zerar dados (somente DEV).
--    • Versão 6  (MIGRAÇÃO v6): redefinir senha pelo administrador.
--    • Versão 7  (MIGRAÇÃO v7): histórico de alterações.
--    Novas mudanças no banco devem entrar como "MIGRAÇÃO v8" etc.,
--    no fim do arquivo (antes de ADMINISTRADOR).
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
where not exists (select 1 from public.unidades);

-- =====================================================================
--  MIGRAÇÃO v2
-- =====================================================================

-- ---------- Níveis da hierarquia (nomes livres) ----------------------
create table if not exists public.niveis (
  id         uuid primary key default gen_random_uuid(),
  nome       text not null check (length(trim(nome)) > 0),
  ordem      int  not null default 0,
  created_at timestamptz not null default now()
);
-- Padrão inicial (renomeie/crie outros na tela de Administração)
insert into public.niveis (nome, ordem)
select * from (values ('Sede', 0), ('Distrito', 1), ('Célula', 2)) v(nome, ordem)
where not exists (select 1 from public.niveis);

-- ---------- Unidades: qualquer profundidade --------------------------
alter table public.unidades add column if not exists nivel_id uuid references public.niveis(id) on delete set null;

-- remove as regras antigas (tipo fixo: geral/distrito/celula)
do $$
declare c record;
begin
  for c in select conname from pg_constraint
            where conrelid = 'public.unidades'::regclass and contype = 'c'
  loop
    execute format('alter table public.unidades drop constraint %I', c.conname);
  end loop;
end $$;

do $$
begin
  if exists (select 1 from information_schema.columns
              where table_schema = 'public' and table_name = 'unidades' and column_name = 'tipo') then
    alter table public.unidades alter column tipo drop not null;   -- coluna antiga, só histórico
    update public.unidades u
       set nivel_id = (select n.id from public.niveis n
                        where n.nome = case u.tipo when 'geral' then 'Sede' when 'distrito' then 'Distrito' else 'Célula' end
                        order by n.ordem limit 1)
     where u.nivel_id is null and u.tipo is not null;
  end if;
end $$;

alter table public.unidades add constraint unidades_nome_ck check (length(trim(nome)) > 0);
alter table public.unidades add constraint unidades_pai_ck  check (pai_id is distinct from id);

-- impede ciclos (A dentro de B dentro de A)
create or replace function public.unidades_sem_ciclo() returns trigger
language plpgsql as $$
begin
  if new.pai_id is not null then
    if exists (
      with recursive anc(id, pai_id) as (
        select id, pai_id from public.unidades where id = new.pai_id
        union
        select u.id, u.pai_id from public.unidades u join anc a on u.id = a.pai_id
      ) select 1 from anc where id = new.id
    ) then
      raise exception 'Uma unidade não pode ficar dentro dela mesma (ciclo).';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists unidades_ciclo on public.unidades;
create trigger unidades_ciclo before insert or update of pai_id on public.unidades
for each row execute function public.unidades_sem_ciclo();

-- unidade + todas as de cima
create or replace function public.ancestrais(un uuid) returns setof uuid
language sql stable as $$
  with recursive anc(id, pai_id) as (
    select id, pai_id from public.unidades where id = un
    union
    select u.id, u.pai_id from public.unidades u join anc a on u.id = a.pai_id
  ) select id from anc
$$;

-- quem tem permissão em qualquer unidade da cadeia para cima pode editar
create or replace function public.pode_editar(un uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select is_admin() or exists (
    select 1
      from public.ancestrais(un) a
      join public.permissoes p on p.unidade_id = a
     where p.email = meu_email()
  )
$$;

-- ---------- Divisões (DF, DS, JS...) -- cadastráveis ------------------
create table if not exists public.divisoes (
  id         uuid primary key default gen_random_uuid(),
  sigla      text not null check (length(trim(sigla)) > 0),
  nome       text,
  cor        text not null default '#6b7280' check (cor ~ '^#[0-9a-fA-F]{6}$'),
  ordem      int  not null default 0,
  created_at timestamptz not null default now()
);

-- ---------- Atividades: dia inteiro, vários dias e mais campos -------
alter table public.atividades alter column hora_inicio drop not null;
alter table public.atividades add column if not exists data_fim   date;
alter table public.atividades add column if not exists hora_status text not null default 'definido';
alter table public.atividades add column if not exists modalidade  text;
alter table public.atividades add column if not exists realizacao  text;   -- ex.: "Cada RM realiza na sua"
alter table public.atividades add column if not exists divisoes    uuid[] not null default '{}';

alter table public.atividades drop constraint if exists atividades_hora_status_ck;
alter table public.atividades drop constraint if exists atividades_hora_ck;
alter table public.atividades drop constraint if exists atividades_data_fim_ck;
alter table public.atividades drop constraint if exists atividades_modalidade_ck;
alter table public.atividades add constraint atividades_hora_status_ck check (hora_status in ('definido','dia_inteiro','a_definir'));
alter table public.atividades add constraint atividades_hora_ck        check (hora_status <> 'definido' or hora_inicio is not null);
alter table public.atividades add constraint atividades_data_fim_ck    check (data_fim is null or data_fim >= data);
alter table public.atividades add constraint atividades_modalidade_ck  check (modalidade is null or modalidade in ('presencial','online','hibrido'));
create index if not exists atividades_data_fim_idx on public.atividades (data_fim) where data_fim is not null;

-- ---------- Períodos e feriados (faixas coloridas no calendário) -----
-- unidade_id nulo = vale para todos os calendários (só administrador grava)
create table if not exists public.periodos (
  id         uuid primary key default gen_random_uuid(),
  unidade_id uuid references public.unidades(id) on delete cascade,
  titulo     text not null check (length(trim(titulo)) > 0),
  categoria  text not null default 'periodo' check (categoria in ('periodo','feriado')),
  data_ini   date not null,
  data_fim   date not null,
  cor        text not null default '#f2b300' check (cor ~ '^#[0-9a-fA-F]{6}$'),
  criado_por uuid default auth.uid(),
  created_at timestamptz not null default now(),
  check (data_fim >= data_ini)
);
create index if not exists periodos_data_idx on public.periodos (data_ini, data_fim);

-- ---------- Datas anuais (repetem todo ano) --------------------------
create table if not exists public.comemorativas (
  id         uuid primary key default gen_random_uuid(),
  unidade_id uuid references public.unidades(id) on delete cascade,
  mes        int  not null check (mes between 1 and 12),
  dia        int  not null check (dia between 1 and 31),
  titulo     text not null check (length(trim(titulo)) > 0),
  categoria  text not null default 'comemorativa' check (categoria in ('comemorativa','feriado')),
  criado_por uuid default auth.uid(),
  created_at timestamptz not null default now()
);

-- ---------- Orientações do mês (texto, valem de um mês a outro) ------
create table if not exists public.orientacoes (
  id         uuid primary key default gen_random_uuid(),
  unidade_id uuid references public.unidades(id) on delete cascade,
  texto      text not null check (length(trim(texto)) > 0),
  ano        int  not null,
  mes_ini    int  not null check (mes_ini between 1 and 12),
  mes_fim    int  not null check (mes_fim between 1 and 12),
  ordem      int  not null default 0,
  criado_por uuid default auth.uid(),
  created_at timestamptz not null default now(),
  check (mes_fim >= mes_ini)
);
create index if not exists orientacoes_ano_idx on public.orientacoes (ano);

-- ---------- Segurança das tabelas novas ------------------------------
alter table public.niveis        enable row level security;
alter table public.divisoes      enable row level security;
alter table public.periodos      enable row level security;
alter table public.comemorativas enable row level security;
alter table public.orientacoes   enable row level security;

drop policy if exists niveis_ler          on public.niveis;
drop policy if exists niveis_admin        on public.niveis;
drop policy if exists divisoes_ler        on public.divisoes;
drop policy if exists divisoes_admin      on public.divisoes;
drop policy if exists periodos_ler        on public.periodos;
drop policy if exists periodos_editar     on public.periodos;
drop policy if exists comemorativas_ler   on public.comemorativas;
drop policy if exists comemorativas_editar on public.comemorativas;
drop policy if exists orientacoes_ler     on public.orientacoes;
drop policy if exists orientacoes_editar  on public.orientacoes;

create policy niveis_ler     on public.niveis     for select using (true);
create policy divisoes_ler   on public.divisoes   for select using (true);
create policy periodos_ler        on public.periodos      for select using (true);
create policy comemorativas_ler   on public.comemorativas for select using (true);
create policy orientacoes_ler     on public.orientacoes   for select using (true);

create policy niveis_admin   on public.niveis   for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy divisoes_admin on public.divisoes for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- unidade_id nulo => pode_editar(null) é falso => só administrador
create policy periodos_editar on public.periodos for all to authenticated
  using (public.pode_editar(unidade_id)) with check (public.pode_editar(unidade_id));
create policy comemorativas_editar on public.comemorativas for all to authenticated
  using (public.pode_editar(unidade_id)) with check (public.pode_editar(unidade_id));
create policy orientacoes_editar on public.orientacoes for all to authenticated
  using (public.pode_editar(unidade_id)) with check (public.pode_editar(unidade_id));

grant select on public.niveis, public.divisoes, public.periodos, public.comemorativas, public.orientacoes to anon, authenticated;
grant insert, update, delete on public.niveis, public.divisoes, public.periodos, public.comemorativas, public.orientacoes to authenticated;

-- tempo real
do $$ begin
  begin alter publication supabase_realtime add table public.niveis;        exception when others then null; end;
  begin alter publication supabase_realtime add table public.divisoes;      exception when others then null; end;
  begin alter publication supabase_realtime add table public.periodos;      exception when others then null; end;
  begin alter publication supabase_realtime add table public.comemorativas; exception when others then null; end;
  begin alter publication supabase_realtime add table public.orientacoes;   exception when others then null; end;
end $$;

-- ---------- Feriados (conferidos no Calendário 2027) -----------------
-- Datas FIXAS (repetem todo ano)
insert into public.comemorativas (mes, dia, titulo, categoria)
select v.mes, v.dia, v.titulo, 'feriado'
from (values
  (1, 1,  'Confraternização Universal'),
  (4, 21, 'Dia do Tiradentes / Dia da Família'),
  (5, 1,  'Dia do Trabalho / Dia da Família'),
  (7, 9,  'Dia da Revolução Constitucionalista de 1932 / Dia da Família'),
  (9, 7,  'Dia da Independência do Brasil / Dia da Família'),
  (10, 12,'Dia da Nossa Sra. Aparecida / Dia da Família'),
  (11, 2, 'Dia de Finados / Dia da Família'),
  (11, 15,'Dia da Proclamação da República / Dia da Família'),
  (11, 20,'Dia da Consciência Negra / Dia da Família'),
  (12, 25,'Natal')
) v(mes, dia, titulo)
where not exists (select 1 from public.comemorativas c where c.mes = v.mes and c.dia = v.dia and c.categoria = 'feriado' and c.unidade_id is null);

-- Datas MÓVEIS de 2027 (mudam todo ano: cadastre as do ano seguinte pelo app)
insert into public.periodos (unidade_id, titulo, categoria, data_ini, data_fim, cor)
select null, v.titulo, 'feriado', v.ini::date, v.fim::date, '#ffe600'
from (values
  ('Carnaval / Dia da Família',            '2027-02-06', '2027-02-10'),
  ('Feriado Sexta-feira Santa / Dia da Família', '2027-03-26', '2027-03-26'),
  ('Feriado Páscoa / Dia da Família',      '2027-03-28', '2027-03-28'),
  ('Dia das Mães / Dia da Família',        '2027-05-09', '2027-05-09'),
  ('Feriado Corpus Christi / Dia da Família','2027-05-27', '2027-05-27'),
  ('Dia dos Pais / Dia da Família',        '2027-08-08', '2027-08-08')
) v(titulo, ini, fim)
where not exists (select 1 from public.periodos p where p.titulo = v.titulo and p.data_ini = v.ini::date and p.unidade_id is null);

-- =====================================================================
--  MIGRAÇÃO v3 — conta DEV (manutenção)
--  Papel 'dev': poder total (igual a administrador), mas INVISÍVEL:
--    • não aparece na lista de pessoas para ninguém (nem para admins);
--    • administradores não conseguem editar, remover nem criar uma conta dev.
--  Só uma conta dev existente enxerga e gerencia contas dev.
-- =====================================================================

-- aceita o papel 'dev' (remove a regra antiga do campo papel)
do $$
declare c record;
begin
  for c in select conname from pg_constraint
            where conrelid = 'public.membros'::regclass and contype = 'c'
              and pg_get_constraintdef(oid) ilike '%papel%'
  loop
    execute format('alter table public.membros drop constraint %I', c.conname);
  end loop;
end $$;
alter table public.membros add constraint membros_papel_ck check (papel in ('admin','editor','dev'));

create or replace function public.is_dev() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from membros where email = meu_email() and papel = 'dev')
$$;

-- dev também é administrador: todas as regras que usam is_admin() valem para ele
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from membros where email = meu_email() and papel in ('admin','dev'))
$$;

-- a conta dev some da lista para os demais
drop policy if exists membros_ler   on public.membros;
drop policy if exists membros_admin on public.membros;
create policy membros_ler on public.membros for select to authenticated
  using (email = public.meu_email() or public.is_dev() or (public.is_admin() and papel <> 'dev'));
create policy membros_admin on public.membros for all to authenticated
  using      (public.is_dev() or (public.is_admin() and papel <> 'dev'))
  with check (public.is_dev() or (public.is_admin() and papel <> 'dev'));

-- limpeza: remove o administrador de exemplo caso tenha ficado de execuções anteriores
delete from public.membros where email = 'seu-email@exemplo.com';

-- =====================================================================
--  MIGRAÇÃO v4 — convites (criar contas pelo app, sem e-mail)
--  O administrador cadastra a pessoa em Administração → Pessoas; o app gera
--  um código. A pessoa abre o link do convite, escolhe a própria senha e
--  entra. O banco só aceita cadastro (auth.users) com e-mail + código válidos
--  (uso único, vale 7 dias). Exige: "Allow new users to sign up" LIGADO e
--  "Confirm email" DESLIGADO no Supabase (o trigger é quem protege).
--  Contas criadas pelo painel do Supabase (Add user) NÃO passam por este
--  trigger: use o convite. Se precisar desligar a regra:
--     drop trigger if exists exigir_convite on auth.users;
-- =====================================================================
alter table public.membros add column if not exists convite        text;
alter table public.membros add column if not exists convite_expira timestamptz;

create or replace function public.validar_convite() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  m   public.membros%rowtype;
  cod text := upper(regexp_replace(coalesce(new.raw_user_meta_data ->> 'convite', ''), '[^A-Za-z0-9]', '', 'g'));
begin
  select * into m from public.membros where email = lower(new.email) for update;
  if not found or cod = '' or m.convite is null or m.convite <> cod
     or (m.convite_expira is not null and m.convite_expira < now()) then
    raise exception 'Convite inválido ou expirado.';
  end if;
  update public.membros set convite = null, convite_expira = null where email = m.email;  -- uso único
  return new;
end $$;

drop trigger if exists exigir_convite on auth.users;
create trigger exigir_convite before insert on auth.users
for each row execute function public.validar_convite();

-- quais e-mails já têm conta (só administradores conseguem listar)
create or replace function public.membros_com_conta() returns setof text
language sql stable security definer set search_path = public as $$
  select lower(u.email)::text from auth.users u where public.is_admin() and u.email is not null
$$;
revoke all on function public.membros_com_conta() from public, anon;
grant execute on function public.membros_com_conta() to authenticated;

-- =====================================================================
--  MIGRAÇÃO v5 — zerar dados (SOMENTE conta DEV)
--  A função confere no banco se quem chamou é DEV, então nem um
--  administrador comum nem alguém mexendo no navegador consegue usá-la.
--  Escopo 'conteudo': atividades, períodos/feriados, datas anuais e orientações.
--  Escopo 'tudo'    : o de cima + unidades, níveis, tipos e divisões.
--  NUNCA apaga pessoas (membros) nem contas de login.
--  Obs.: rodar este arquivo de novo recria tipos, a unidade "Sede" e os
--  feriados padrão se as tabelas estiverem vazias.
-- =====================================================================
create or replace function public.zerar_dados(escopo text, confirmacao text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_dev() then
    raise exception 'Apenas a conta DEV pode zerar os dados.';
  end if;
  if confirmacao is distinct from 'ZERAR' then
    raise exception 'Confirmação inválida.';
  end if;
  if escopo not in ('conteudo', 'tudo') then
    raise exception 'Escopo inválido.';
  end if;

  delete from public.atividades    where true;
  delete from public.periodos      where true;
  delete from public.comemorativas where true;
  delete from public.orientacoes   where true;
  if escopo = 'tudo' then
    delete from public.permissoes where true;
    delete from public.unidades   where true;
    delete from public.niveis     where true;
    delete from public.divisoes   where true;
    delete from public.tipos      where true;
  end if;
end $$;
revoke all on function public.zerar_dados(text, text) from public, anon;
grant execute on function public.zerar_dados(text, text) to authenticated;

-- =====================================================================
--  MIGRAÇÃO v6 — redefinir senha pelo administrador (sem e-mail)
--  O administrador gera uma senha temporária para quem já tem conta.
--  A pessoa entra com ela e o app pede para criar uma nova (marca
--  "trocar_senha" nos dados da conta). Só administradores e DEV podem
--  chamar; ninguém redefine a própria senha por aqui (use "Trocar senha");
--  só o DEV redefine a senha de uma conta DEV.
--  Atenção: a função grava a senha direto em auth.users (bcrypt via pgcrypto).
--  Funciona, mas não é uma API oficial do Supabase; se um dia falhar, a
--  alternativa oficial é uma Edge Function com a chave de serviço.
-- =====================================================================
create or replace function public.redefinir_senha(alvo text, nova text) returns void
language plpgsql security definer set search_path = public, extensions, auth as $$
declare
  uid uuid;
  papel_alvo text;
begin
  if not public.is_admin() then
    raise exception 'Apenas administradores podem redefinir senhas.';
  end if;
  alvo := lower(trim(coalesce(alvo, '')));
  if alvo = public.meu_email() then
    raise exception 'Para a sua própria conta use "Trocar senha".';
  end if;
  if length(coalesce(nova, '')) < 6 then
    raise exception 'A senha precisa ter pelo menos 6 caracteres.';
  end if;
  select papel into papel_alvo from public.membros where email = alvo;
  if not found or (papel_alvo = 'dev' and not public.is_dev()) then
    raise exception 'Pessoa não encontrada.';
  end if;
  select id into uid from auth.users where lower(email) = alvo;
  if uid is null then
    raise exception 'Esta pessoa ainda não criou a conta (envie o convite).';
  end if;
  update auth.users
     set encrypted_password = crypt(nova, gen_salt('bf')),
         raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || jsonb_build_object('trocar_senha', true),
         updated_at = now()
   where id = uid;
  delete from auth.sessions where user_id = uid;   -- desconecta onde estiver logada
end $$;
revoke all on function public.redefinir_senha(text, text) from public, anon;
grant execute on function public.redefinir_senha(text, text) to authenticated;

-- =====================================================================
--  MIGRAÇÃO v7 — histórico de alterações (quem mudou o quê e quando)
--  Um gatilho (trigger) em cada tabela de conteúdo grava uma linha em
--  "historico" a cada criar / alterar / excluir. Só administradores leem.
--  A conta DEV continua invisível: aparece como "Manutenção do sistema",
--  sem e-mail. Registros com mais de 1 ano são apagados aos poucos.
-- =====================================================================
create table if not exists public.historico (
  id           bigint generated always as identity primary key,
  criado_em    timestamptz not null default now(),
  quem         text,
  quem_email   text,
  tabela       text not null,
  acao         text not null,
  titulo       text,
  unidade_nome text,
  data_ref     text,
  mudancas     jsonb
);
create index if not exists historico_criado_idx on public.historico (criado_em desc, id desc);

alter table public.historico enable row level security;
drop policy if exists historico_ler on public.historico;
create policy historico_ler on public.historico for select to authenticated using (public.is_admin());
grant select on public.historico to authenticated;

create or replace function public.registrar_historico() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  j jsonb; velho jsonb; k text; mud jsonb := '{}'::jsonb;
  em text := public.meu_email(); nome_ text; papel_ text; un uuid; unnome text;
begin
  if current_setting('app.sem_historico', true) = '1' then return null; end if;
  if TG_OP = 'DELETE' then j := to_jsonb(OLD); else j := to_jsonb(NEW); end if;
  if TG_OP = 'UPDATE' then
    velho := to_jsonb(OLD);
    for k in select jsonb_object_keys(j) loop
      if k not in ('updated_at', 'created_at', 'criado_por') and (j -> k) is distinct from (velho -> k) then
        mud := mud || jsonb_build_object(k, jsonb_build_array(velho -> k, j -> k));
      end if;
    end loop;
    if mud = '{}'::jsonb then return null; end if;     -- nada mudou de fato
  end if;
  select m.nome, m.papel into nome_, papel_ from public.membros m where m.email = em;
  un := case when TG_TABLE_NAME = 'unidades' then (j ->> 'id')::uuid else nullif(j ->> 'unidade_id', '')::uuid end;
  select u.nome into unnome from public.unidades u where u.id = un;
  insert into public.historico (quem, quem_email, tabela, acao, titulo, unidade_nome, data_ref, mudancas)
  values (
    case when papel_ = 'dev' then 'Manutenção do sistema' else coalesce(nome_, nullif(em, ''), 'Sistema') end,
    case when papel_ = 'dev' then null else nullif(em, '') end,
    TG_TABLE_NAME, TG_OP,
    coalesce(j ->> 'titulo', j ->> 'texto', j ->> 'nome', j ->> 'sigla'),
    unnome,
    coalesce(j ->> 'data', j ->> 'data_ini',
             case when j ? 'mes' and j ? 'dia' then lpad(j ->> 'dia', 2, '0') || '/' || lpad(j ->> 'mes', 2, '0') end,
             j ->> 'ano'),
    case when mud = '{}'::jsonb then null else mud end
  );
  if random() < 0.02 then
    delete from public.historico where criado_em < now() - interval '1 year';
  end if;
  return null;
end $$;

do $$
declare t text;
begin
  foreach t in array array['atividades','periodos','comemorativas','orientacoes','unidades','niveis','tipos','divisoes']
  loop
    execute format('drop trigger if exists historico_%1$s on public.%1$s', t);
    execute format('create trigger historico_%1$s after insert or update or delete on public.%1$s for each row execute function public.registrar_historico()', t);
  end loop;
end $$;

-- zerar dados agora grava UMA linha no histórico (em vez de uma por item apagado)
create or replace function public.zerar_dados(escopo text, confirmacao text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_dev() then
    raise exception 'Apenas a conta DEV pode zerar os dados.';
  end if;
  if confirmacao is distinct from 'ZERAR' then
    raise exception 'Confirmação inválida.';
  end if;
  if escopo not in ('conteudo', 'tudo') then
    raise exception 'Escopo inválido.';
  end if;
  perform set_config('app.sem_historico', '1', true);
  delete from public.atividades    where true;
  delete from public.periodos      where true;
  delete from public.comemorativas where true;
  delete from public.orientacoes   where true;
  if escopo = 'tudo' then
    delete from public.permissoes where true;
    delete from public.unidades   where true;
    delete from public.niveis     where true;
    delete from public.divisoes   where true;
    delete from public.tipos      where true;
  end if;
  insert into public.historico (quem, tabela, acao, titulo)
  values ('Manutenção do sistema', 'sistema', 'ZERAR',
          case when escopo = 'tudo' then 'Todos os dados foram apagados' else 'O conteúdo do calendário foi apagado' end);
end $$;
revoke all on function public.zerar_dados(text, text) from public, anon;
grant execute on function public.zerar_dados(text, text) to authenticated;

-- ---------- ADMINISTRADOR --------------------------------------------
-- >>> TROQUE pelo SEU e-mail. Depois crie a conta no app com este mesmo e-mail. <<<
insert into public.membros (email, nome, papel)
select lower('seu-email@exemplo.com'), 'Administrador', 'admin'
where lower('seu-email@exemplo.com') not like '%@exemplo.com'   -- só grava se você trocou o e-mail
on conflict (email) do update set papel = 'admin';

-- ---------- CONTA DEV (manutenção, invisível) -------------------------
-- >>> TROQUE pelo e-mail da SUA conta de manutenção. Se for a mesma conta de cima, ela
-- >>> vira dev (e deixa de aparecer na lista). Crie a conta no app com este e-mail. <<<
insert into public.membros (email, nome, papel)
select lower('dev@exemplo.com'), 'Manutenção', 'dev'
where lower('dev@exemplo.com') not like '%@exemplo.com'      -- só grava se você trocou o e-mail
on conflict (email) do update set papel = 'dev';

-- ---------- CONVITES INICIAIS ----------------------------------------
-- Quem está cadastrado em "membros" mas ainda não tem conta recebe um código.
-- Veja os códigos com:   select email, convite from public.membros where convite is not null;
-- e abra o app com  ?convite=CODIGO  (ou use "Primeiro acesso" e digite o código).
update public.membros m
   set convite = upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)),
       convite_expira = now() + interval '7 days'
 where m.convite is null
   and not exists (select 1 from auth.users u where lower(u.email) = m.email);

-- ---------- DADOS DE EXEMPLO (OPCIONAL) ------------------------------
-- Remova os "--" do bloco abaixo para criar uma estrutura de exemplo.
-- Você também pode criar tudo pela tela de Administração do app.
--
-- do $$
-- declare sede uuid; dist uuid; cel uuid; d1 uuid; d2 uuid;
-- begin
--   select id into sede from public.unidades where pai_id is null order by created_at limit 1;
--   select id into dist from public.niveis where nome = 'Distrito' limit 1;
--   select id into cel  from public.niveis where nome = 'Célula'   limit 1;
--   insert into public.unidades (nome, nivel_id, pai_id) values ('Distrito Norte', dist, sede) returning id into d1;
--   insert into public.unidades (nome, nivel_id, pai_id) values ('Distrito Sul',   dist, sede) returning id into d2;
--   insert into public.unidades (nome, nivel_id, pai_id) values
--     ('Célula Esperança', cel, d1), ('Célula Vida Nova', cel, d1),
--     ('Célula Fé', cel, d2),        ('Célula Graça', cel, d2);
-- end $$;

-- ---------- VERIFICAÇÃO ----------------------------------------------
-- Deve listar 11 tabelas, todas com rls_ativo = true.
select c.relname as tabela, c.relrowsecurity as rls_ativo
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname in ('unidades','tipos','atividades','membros','permissoes',
                    'niveis','divisoes','periodos','comemorativas','orientacoes','historico')
order by 1;
