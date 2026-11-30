-- =============================================================================
-- Sensus | Testes de RLS, sigilo e workflow (executar em banco descartável)
-- Uso: psql -v ON_ERROR_STOP=1 -f supabase/tests/rls_sigilo.sql
-- Cada bloco lança exceção se a regra for violada.
-- =============================================================================
begin;
set search_path = sensus, extensions;

-- Identidades fixas para o teste
\set admin  '''00000000-0000-0000-0000-0000000000a1'''
\set psi    '''00000000-0000-0000-0000-0000000000b1'''
\set gestA  '''00000000-0000-0000-0000-0000000000c1'''
\set gestB  '''00000000-0000-0000-0000-0000000000c2'''

insert into auth.users values (:admin), (:psi), (:gestA), (:gestB);
insert into clinicas_parceiras (id, razao_social, cnpj) values
  ('10000000-0000-0000-0000-000000000001', 'Clínica Parceira Teste', '11111111000111');
insert into tenants (id, razao_social, cnpj, cnae, grau_risco, clinica_parceira_id, codigo_acolhimento) values
  ('20000000-0000-0000-0000-00000000000a', 'Empresa A', '22222222000122', '4711301', 2, '10000000-0000-0000-0000-000000000001', 'cod-a'),
  ('20000000-0000-0000-0000-00000000000b', 'Empresa B', '33333333000133', '6201501', 1, null, 'cod-b');
insert into users (id, tenant_id, clinica_id, role, nome, email, crp_registro) values
  (:admin, null, null, 'SUPER_ADMIN', 'Admin', 'admin@t', null),
  (:psi,   null, '10000000-0000-0000-0000-000000000001', 'PSICOLOGO', 'Psi', 'psi@t', '12/13022'),
  (:gestA, '20000000-0000-0000-0000-00000000000a', null, 'GESTOR_RH', 'Gestor A', 'a@t', null),
  (:gestB, '20000000-0000-0000-0000-00000000000b', null, 'GESTOR_RH', 'Gestor B', 'b@t', null);
insert into ghes (id, tenant_id, nome_setor, total_colaboradores_ativos) values
  ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-00000000000a', 'Operação', 10);
insert into campanhas_avaliacao (id, tenant_id, titulo, instrumento_base, data_inicio, data_fim, status) values
  ('40000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-00000000000a', 'Diagnóstico 2026',
   'SENSUS-FPT-v1', current_date - 1, current_date + 10, 'EM_COLETA');
insert into convites_disparo (tenant_id, campanha_id, ghe_id, email_ou_telefone, status_envio, token_acesso_hash, expira_em)
select '20000000-0000-0000-0000-00000000000a', '40000000-0000-0000-0000-000000000001',
       '30000000-0000-0000-0000-000000000001', 'pessoa' || i || '@a', 'ENVIADO',
       extensions.digest('tok' || i, 'sha256'), current_date + 10
from generate_series(1, 6) i;

-- 1. Colaborador (anon) responde 6 vezes com tokens distintos
set local role anon;
set local search_path = sensus, extensions;
select count(*) as abre_ok from abrir_questionario('tok1');
select registrar_respostas('tok' || i, true,
  (select jsonb_agg(jsonb_build_object('pergunta_id', p.id, 'valor', (i + p.ordem) % 5)) from perguntas p))
from generate_series(1, 6) i;
select solicitar_acolhimento('cod-a', 'Fulano', '48999990000', 'Preciso conversar');

-- 2. Token reutilizado é recusado
do $$ begin
  perform registrar_respostas('tok1', true, '[]'::jsonb);
  raise exception 'FALHA: token reutilizado foi aceito';
exception when others then
  if sqlerrm like 'FALHA%' then raise; end if;
end $$;

-- 3. anon não lê respostas
do $$ begin
  perform 1 from respostas_anonimas limit 1;
  raise exception 'FALHA: anon leu respostas';
exception when insufficient_privilege then null; end $$;
reset role;

-- 4. Gestor RH da empresa A
set local role authenticated;
set local search_path = sensus, extensions;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1';
do $$ begin
  if (select count(*) from respostas_anonimas) <> 0 then raise exception 'FALHA: RH leu respostas brutas'; end if;
  if (select count(*) from solicitacoes_acolhimento) <> 0 then raise exception 'FALHA: RH leu acolhimento'; end if;
  if (select count(*) from campanhas_avaliacao) <> 1 then raise exception 'FALHA: RH não vê a própria campanha'; end if;
  if (select sum(respondentes) from adesao_campanha('40000000-0000-0000-0000-000000000001')) <> 6 then
    raise exception 'FALHA: adesão incorreta'; end if;
end $$;
do $$ begin
  perform utilizado_em from convites_disparo limit 1;
  raise exception 'FALHA: RH leu data de uso do convite';
exception when insufficient_privilege then null; end $$;
do $$ begin
  update users set role = 'SUPER_ADMIN' where id = auth.uid();
  raise exception 'FALHA: escalada de papel permitida';
exception when others then
  if sqlerrm like 'FALHA%' then raise; end if;
end $$;
reset role;

-- 5. Gestor RH da empresa B não enxerga a empresa A
set local role authenticated;
set local search_path = sensus, extensions;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c2';
do $$ begin
  if (select count(*) from campanhas_avaliacao) <> 0 then raise exception 'FALHA: vazamento entre empresas'; end if;
  if (select count(*) from ghes) <> 0 then raise exception 'FALHA: vazamento de GHE'; end if;
end $$;
reset role;

-- 6. Super Admin também não lê acolhimento nem respostas
set local role authenticated;
set local search_path = sensus, extensions;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a1';
do $$ begin
  if (select count(*) from solicitacoes_acolhimento) <> 0 then raise exception 'FALHA: admin leu acolhimento'; end if;
  if (select count(*) from respostas_anonimas) <> 0 then raise exception 'FALHA: admin leu respostas'; end if;
end $$;
reset role;

-- 7. Psicólogo da clínica vinculada lê respostas e acolhimento
set local role authenticated;
set local search_path = sensus, extensions;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b1';
do $$ begin
  if (select count(distinct token_anonimo) from respostas_anonimas) <> 6 then raise exception 'FALHA: psicólogo sem acesso às respostas'; end if;
  if (select count(*) from solicitacoes_acolhimento) <> 1 then raise exception 'FALHA: psicólogo sem acesso ao acolhimento'; end if;
end $$;
reset role;

-- 8. k-anonimato no banco: resultado com n < 5 é recusado (mesmo pelo service role)
do $$ declare v_dim uuid; begin
  select id into v_dim from questionarios_dimensoes limit 1;
  begin
    insert into avaliacoes_risco_consolidadas (tenant_id, campanha_id, escopo, ghe_id, rotulo_grupo, dimensao_id,
      n_respondentes, media_score, prevalencia_alta, probabilidade_calculada, severidade_calculada,
      probabilidade, severidade, nivel_risco_calculado, nivel_risco)
    values ('20000000-0000-0000-0000-00000000000a', '40000000-0000-0000-0000-000000000001', 'GHE',
      '30000000-0000-0000-0000-000000000001', 'Operação', v_dim, 4, 2, 10, 3, 3, 3, 3, 'MEDIO', 'MEDIO');
    raise exception 'FALHA: grupo com 4 respondentes foi gravado';
  exception when others then if sqlerrm like 'FALHA%' then raise; end if; end;

  insert into avaliacoes_risco_consolidadas (tenant_id, campanha_id, escopo, ghe_id, rotulo_grupo, dimensao_id,
    n_respondentes, media_score, prevalencia_alta, probabilidade_calculada, severidade_calculada,
    probabilidade, severidade, nivel_risco_calculado, nivel_risco, revisado_em)
  values ('20000000-0000-0000-0000-00000000000a', '40000000-0000-0000-0000-000000000001', 'GHE',
    '30000000-0000-0000-0000-000000000001', 'Operação', v_dim, 6, 2, 10, 3, 3, 3, 3, 'MEDIO', 'MEDIO', now());
  insert into inventarios_risco (id, tenant_id, campanha_id) values
    ('50000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-00000000000a', '40000000-0000-0000-0000-000000000001');
  update campanhas_avaliacao set status = 'EM_ANALISE_CLINICA' where id = '40000000-0000-0000-0000-000000000001';
end $$;

-- 9. RH não vê o inventário antes da assinatura
set local role authenticated;
set local search_path = sensus, extensions;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1';
do $$ begin
  if (select count(*) from inventarios_risco) <> 0 then raise exception 'FALHA: RH viu inventário não assinado'; end if;
end $$;
reset role;

-- 10. Psicólogo assina
set local role authenticated;
set local search_path = sensus, extensions;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b1';
select assinar_inventario('50000000-0000-0000-0000-000000000001', repeat('a', 64),
  '20000000-0000-0000-0000-00000000000a/40000000-0000-0000-0000-000000000001/v1.pdf');
reset role;

-- 11. RH agora vê; avaliação fica travada
set local role authenticated;
set local search_path = sensus, extensions;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1';
do $$ begin
  if (select count(*) from inventarios_risco where status = 'VALIDADO_E_ASSINADO') <> 1 then
    raise exception 'FALHA: RH não vê inventário assinado'; end if;
end $$;
reset role;
do $$ begin
  update avaliacoes_risco_consolidadas set severidade = 5, justificativa_ajuste = 'tentativa após assinatura do documento';
  raise exception 'FALHA: avaliação alterada após assinatura';
exception when others then if sqlerrm like 'FALHA%' then raise; end if; end $$;

-- 12. Resposta não guarda vínculo com convite nem horário
do $$ begin
  if exists (select 1 from information_schema.columns where table_name = 'respostas_anonimas'
             and column_name in ('convite_id', 'colaborador_id', 'user_id')) then
    raise exception 'FALHA: respostas com coluna de identificação'; end if;
  if (select data_type from information_schema.columns where table_name = 'respostas_anonimas'
      and column_name = 'created_at') <> 'date' then raise exception 'FALHA: horário gravado'; end if;
end $$;

select 'TODOS OS TESTES DE RLS PASSARAM' as resultado;
rollback;
