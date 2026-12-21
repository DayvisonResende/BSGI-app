-- =====================================================================
--  DESFAZER o Nittei num projeto Supabase onde ele NÃO deveria ter sido rodado
--
--  LEIA ANTES. Rode UM PASSO POR VEZ (selecione só o trecho e clique em Run).
--  O plano gratuito do Supabase NÃO tem backup: o que for apagado aqui não volta.
--
--  PASSO 0  — Diagnóstico (só lê, não muda nada). Rode primeiro.
--  PASSO 1  — Libera os cadastros de novos usuários. SEGURO. Rode já.
--  PASSO 2  — Remove as funções do Nittei. Seguro, EXCETO se o seu app já
--             tinha funções com estes nomes (veja o resultado do passo 0).
--  PASSO 3  — APAGA as tabelas do Nittei e os dados delas. Só rode se o passo 0
--             mostrar que o seu app NÃO tinha tabelas com esses nomes antes.
--  PASSO 4  — Remove as funções de segurança (is_admin, meu_email...). Só se
--             o seu app não usava funções com esses nomes.
-- =====================================================================


-- ---------------------------------------------------------------------
-- PASSO 0 — DIAGNÓSTICO (somente leitura)
-- ---------------------------------------------------------------------

-- 0a) Todas as tabelas do seu projeto (as do Nittei e as SUAS):
select table_name
from information_schema.tables
where table_schema = 'public' and table_type = 'BASE TABLE'
order by 1;

-- 0b) Quantas linhas têm as tabelas com nome igual ao do Nittei.
--     Se alguma tiver MUITAS linhas e não for do Nittei, ela já existia no seu app!
select table_name,
       (xpath('/row/c/text()', query_to_xml(format('select count(*) as c from public.%I', table_name), false, true, '')))[1]::text::int as linhas
from information_schema.tables
where table_schema = 'public'
  and table_name in ('unidades','tipos','atividades','membros','permissoes','niveis',
                     'divisoes','periodos','comemorativas','orientacoes','historico')
order by 1;

-- 0c) Políticas das SUAS tabelas que dependem de funções que o Nittei sobrescreveu:
select schemaname, tablename, policyname
from pg_policies
where schemaname = 'public'
  and (coalesce(qual, '') ilike any (array['%is_admin%','%meu_email%','%pode_editar%','%is_dev%'])
    or coalesce(with_check, '') ilike any (array['%is_admin%','%meu_email%','%pode_editar%','%is_dev%']))
  and tablename not in ('unidades','tipos','atividades','membros','permissoes','niveis',
                        'divisoes','periodos','comemorativas','orientacoes','historico');

-- 0c-2) Funções/gatilhos do SEU app que usam as funções sobrescritas:
select p.proname as funcao_sua
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.prosrc ilike any (array['%is_admin%','%meu_email%','%pode_editar%','%is_dev%'])
  and p.proname not in ('is_admin','meu_email','pode_editar','is_dev','ancestrais','zerar_dados',
                        'redefinir_senha','membros_com_conta','registrar_historico','unidades_sem_ciclo',
                        'validar_convite','tocar_updated_at');

-- 0d) Existe algum gatilho do Nittei na tabela de usuários? (deve aparecer 1 linha)
select tgname from pg_trigger where tgrelid = 'auth.users'::regclass and not tgisinternal;


-- ---------------------------------------------------------------------
-- PASSO 1 — LIBERAR NOVOS CADASTROS  (rode já; é o ponto mais urgente)
--   O Nittei instala um gatilho que RECUSA qualquer cadastro sem "código de convite".
--   Se o seu app de barbearia cria contas de clientes, elas estão sendo bloqueadas.
-- ---------------------------------------------------------------------
drop trigger if exists exigir_convite on auth.users;
drop function if exists public.validar_convite();


-- ---------------------------------------------------------------------
-- PASSO 2 — REMOVER FUNÇÕES DO NITTEI QUE NÃO FAZEM PARTE DO SEU APP
-- ---------------------------------------------------------------------
drop function if exists public.zerar_dados(text, text);
drop function if exists public.redefinir_senha(text, text);
drop function if exists public.membros_com_conta();
drop function if exists public.registrar_historico() cascade;   -- leva junto os gatilhos de histórico
drop function if exists public.unidades_sem_ciclo() cascade;


-- ---------------------------------------------------------------------
-- PASSO 3 — APAGAR AS TABELAS DO NITTEI  (DESTRUTIVO!)
--   Só rode se o passo 0b mostrou que essas tabelas SÓ têm dados do Nittei
--   (poucas linhas: tipos, a unidade "Sede", feriados) e o seu app nunca as usou.
-- ---------------------------------------------------------------------
-- drop table if exists public.historico, public.orientacoes, public.comemorativas, public.periodos,
--                      public.permissoes, public.atividades, public.divisoes, public.tipos,
--                      public.niveis, public.unidades, public.membros cascade;


-- ---------------------------------------------------------------------
-- PASSO 4 — FUNÇÕES DE SEGURANÇA  (só se o seu app NÃO usava estes nomes)
-- ---------------------------------------------------------------------
--   SEM "cascade" de propósito: se alguma política ou função do SEU app depender destas
--   funções, o Supabase vai RECUSAR a remoção (e nada é apagado). Não troque por cascade.
-- drop function if exists public.pode_editar(uuid), public.ancestrais(uuid), public.is_dev(),
--                         public.is_admin(), public.meu_email(), public.tocar_updated_at();
