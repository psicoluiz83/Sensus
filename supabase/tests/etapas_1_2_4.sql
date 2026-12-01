-- =============================================================================
-- Sensus | Testes das etapas 1, 2 e 4 (migração 0002). Banco descartável.
-- =============================================================================
begin;
set search_path = sensus, extensions;

insert into auth.users values
 ('00000000-0000-0000-0000-0000000000a1','admin@t'), ('00000000-0000-0000-0000-0000000000b1','psi@t'),
 ('00000000-0000-0000-0000-0000000000c1','rh@t'), ('00000000-0000-0000-0000-0000000000d1','lider@t'),
 ('00000000-0000-0000-0000-0000000000e1','novo@t');
insert into clinicas_parceiras (id, razao_social, cnpj) values ('10000000-0000-0000-0000-000000000001','Clínica','11111111000111');
insert into tenants (id, razao_social, cnpj, cnae, grau_risco, clinica_parceira_id) values
 ('20000000-0000-0000-0000-00000000000a','Empresa A','22222222000122','4711301',2,'10000000-0000-0000-0000-000000000001');
insert into users (id, tenant_id, clinica_id, role, nome, email, crp_registro) values
 ('00000000-0000-0000-0000-0000000000a1', null, null, 'SUPER_ADMIN','Admin','admin@t',null),
 ('00000000-0000-0000-0000-0000000000b1', null,'10000000-0000-0000-0000-000000000001','PSICOLOGO','Psi','psi@t','12/13022'),
 ('00000000-0000-0000-0000-0000000000c1','20000000-0000-0000-0000-00000000000a', null,'GESTOR_RH','RH','rh@t',null);
insert into ghes (id, tenant_id, nome_setor, total_colaboradores_ativos) values
 ('30000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-00000000000a','Operação',20),
 ('30000000-0000-0000-0000-000000000002','20000000-0000-0000-0000-00000000000a','Vendas',10),
 ('30000000-0000-0000-0000-000000000003','20000000-0000-0000-0000-00000000000a','Diretoria',3);

-- 1. Solicitação e aprovação de acesso (líder da equipe Vendas)
set local role authenticated; set local search_path = sensus, extensions;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000d1';
select solicitar_acesso('Líder Vendas','LIDER','Empresa A',null,null,null,'sou líder');
do $$ begin
  if (select count(*) from solicitacoes_acesso) <> 1 then raise exception 'FALHA: solicitante não vê a própria solicitação'; end if;
  perform aprovar_acesso((select id from solicitacoes_acesso limit 1),'LIDER','20000000-0000-0000-0000-00000000000a',null,null,'{}');
  raise exception 'FALHA: não admin aprovou acesso';
exception when others then if sqlerrm like 'FALHA%' then raise; end if; end $$;
reset role;
set local role authenticated; set local search_path = sensus, extensions;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a1';
select aprovar_acesso((select id from solicitacoes_acesso limit 1),'LIDER','20000000-0000-0000-0000-00000000000a',null,null,
                      array['30000000-0000-0000-0000-000000000002']::uuid[]);
reset role;
do $$ begin
  if not exists (select 1 from users where id = '00000000-0000-0000-0000-0000000000d1' and role = 'LIDER') then
    raise exception 'FALHA: aprovação não criou o usuário'; end if;
end $$;

-- 2. Gestor cria campanha, link de QR e convites
set local role authenticated; set local search_path = sensus, extensions;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1';
insert into campanhas_avaliacao (id, tenant_id, titulo, instrumento_base, data_inicio, data_fim, status)
values ('40000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-00000000000a','Pulso','SENSUS-FPT-v1', current_date, current_date + 30, 'EM_COLETA');
select criar_link_coleta('40000000-0000-0000-0000-000000000001','30000000-0000-0000-0000-000000000001', 100) is not null as link_ok;
select count(*) = 2 as convites_ok from criar_convites('40000000-0000-0000-0000-000000000001','30000000-0000-0000-0000-000000000002', array['a@x','b@x'], 10);
do $$ begin
  if (select count(*) from links_coleta where token is not null) <> 1 then raise exception 'FALHA: gestor não vê o token do QR'; end if;
end $$;
reset role;
set local role authenticated; set local search_path = sensus, extensions;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000d1';
do $$ begin
  perform criar_link_coleta('40000000-0000-0000-0000-000000000001','30000000-0000-0000-0000-000000000001', 10);
  raise exception 'FALHA: líder gerou link';
exception when others then if sqlerrm like 'FALHA%' then raise; end if; end $$;
reset role;

-- 3. Respostas: 12 na Operação, 6 em Vendas, 3 na Diretoria (abaixo de k)
do $$ declare i int; g uuid; tok text; begin
  for i in 1..21 loop
    g := case when i <= 12 then '30000000-0000-0000-0000-000000000001'::uuid
              when i <= 18 then '30000000-0000-0000-0000-000000000002'::uuid
              else '30000000-0000-0000-0000-000000000003'::uuid end;
    tok := 't' || i;
    insert into links_coleta (tenant_id, campanha_id, ghe_id, token_hash, max_respostas)
    values ('20000000-0000-0000-0000-00000000000a','40000000-0000-0000-0000-000000000001', g, extensions.digest(tok,'sha256'), 1);
  end loop;
end $$;
set local role anon; set local search_path = sensus, extensions;
select registrar_respostas('t' || i, true,
  (select jsonb_agg(jsonb_build_object('pergunta_id', p.id, 'valor', (i % 5))) from perguntas p
   join questionarios_dimensoes d on d.id = p.dimensao_id where d.codigo in ('SOB','CON')))
from generate_series(1, 21) i;
reset role;

-- 4. Resultado de pulso: Diretoria (3) não aparece; resíduo de 3 força a supressão do menor grupo (Vendas)
set local role authenticated; set local search_path = sensus, extensions;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1';
do $$ begin
  if exists (select 1 from resultado_pulso('40000000-0000-0000-0000-000000000001') where ghe_id = '30000000-0000-0000-0000-000000000003') then
    raise exception 'FALHA: grupo com 3 respostas exibido'; end if;
  if exists (select 1 from resultado_pulso('40000000-0000-0000-0000-000000000001') where ghe_id = '30000000-0000-0000-0000-000000000002') then
    raise exception 'FALHA: sem supressão complementar (Diretoria seria descoberta por subtração)'; end if;
  if not exists (select 1 from resultado_pulso('40000000-0000-0000-0000-000000000001') where escopo = 'GERAL' and n = 21) then
    raise exception 'FALHA: geral ausente'; end if;
end $$;
reset role;

-- 5. Psicólogo consolida; líder vê só o grupo que inclui a sua equipe e o geral
set local role authenticated; set local search_path = sensus, extensions;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b1';
insert into avaliacoes_risco_consolidadas (tenant_id, campanha_id, escopo, ghe_id, ghes_incluidos, rotulo_grupo, dimensao_id,
  n_respondentes, media_score, prevalencia_alta, probabilidade_calculada, severidade_calculada, probabilidade, severidade,
  nivel_risco_calculado, nivel_risco)
select '20000000-0000-0000-0000-00000000000a','40000000-0000-0000-0000-000000000001', e, g, inc, rot,
       (select id from questionarios_dimensoes where codigo='SOB'), n, 2, 10, 3, 3, 3, 3, 'MEDIO', 'MEDIO'
from (values
  ('GHE'::escopo_resultado, '30000000-0000-0000-0000-000000000001'::uuid, array['30000000-0000-0000-0000-000000000001']::uuid[], 'Operação', 12),
  ('DEMAIS_SETORES'::escopo_resultado, null::uuid, array['30000000-0000-0000-0000-000000000002','30000000-0000-0000-0000-000000000003']::uuid[], 'Demais', 9),
  ('EMPRESA'::escopo_resultado, null::uuid, array[]::uuid[], 'Geral', 21)) v(e, g, inc, rot, n);
reset role;
set local role authenticated; set local search_path = sensus, extensions;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000d1';
do $$ begin
  if (select count(*) from avaliacoes_risco_consolidadas) <> 2 then
    raise exception 'FALHA: líder deveria ver 2 linhas (grupo da equipe e geral), viu %', (select count(*) from avaliacoes_risco_consolidadas); end if;
  if exists (select 1 from avaliacoes_risco_consolidadas where rotulo_grupo = 'Operação') then raise exception 'FALHA: líder viu outra equipe'; end if;
  if (select count(*) from respostas_anonimas) <> 0 then raise exception 'FALHA: líder leu respostas'; end if;
end $$;
reset role;

-- 6. Dossiê: só gestor gera; anon abre com o token; expira; não traz respostas
set local role authenticated; set local search_path = sensus, extensions;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1';
create temp table _tok as select criar_link_dossie('20000000-0000-0000-0000-00000000000a', 7, 'Auditor fiscal') as t;
reset role;
grant select on _tok to anon;
set local role anon; set local search_path = sensus, extensions;
do $$ declare j jsonb; begin
  j := abrir_dossie((select t from _tok));
  if j is null then raise exception 'FALHA: dossiê não abriu'; end if;
  if j::text ilike '%token_anonimo%' or j::text ilike '%valor_resposta%' or j::text ilike '%acolhimento%' then
    raise exception 'FALHA: dossiê com dado sensível'; end if;
  if abrir_dossie('token-invalido') is not null then raise exception 'FALHA: token inválido abriu'; end if;
end $$;
reset role;
update dossie_links set expira_em = now() - interval '1 minute';
set local role anon; set local search_path = sensus, extensions;
do $$ begin
  if abrir_dossie((select t from _tok)) is not null then raise exception 'FALHA: dossiê expirado abriu'; end if;
end $$;
reset role;

select 'TESTES DAS ETAPAS 1, 2 E 4 PASSARAM' as resultado;
rollback;
