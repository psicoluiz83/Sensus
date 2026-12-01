-- =============================================================================
-- Sensus | Testes da migração 0004 (produtos). Banco descartável, tudo em rollback.
-- =============================================================================
begin;
set search_path = sensus, extensions;

insert into auth.users values
 ('00000000-0000-0000-0000-0000000000b9','psi9@t'), ('00000000-0000-0000-0000-0000000000c9','rh9@t'),
 ('00000000-0000-0000-0000-0000000000c8','rh8@t');
insert into clinicas_parceiras (id, razao_social, cnpj) values ('10000000-0000-0000-0000-000000000009','Clínica 9','99999999000199');
insert into tenants (id, razao_social, cnpj, cnae, grau_risco, clinica_parceira_id, codigo_acolhimento) values
 ('20000000-0000-0000-0000-000000000009','Empresa 9','99999999000109','4711301',2,'10000000-0000-0000-0000-000000000009','cod9'),
 ('20000000-0000-0000-0000-000000000008','Empresa 8','88888888000108','4711301',2,null,'cod8');
insert into users (id, tenant_id, clinica_id, role, nome, email, crp_registro) values
 ('00000000-0000-0000-0000-0000000000b9', null,'10000000-0000-0000-0000-000000000009','PSICOLOGO','Psi','psi9@t','12/13022'),
 ('00000000-0000-0000-0000-0000000000c9','20000000-0000-0000-0000-000000000009', null,'GESTOR_RH','RH','rh9@t',null),
 ('00000000-0000-0000-0000-0000000000c8','20000000-0000-0000-0000-000000000008', null,'GESTOR_RH','RH8','rh8@t',null);

create temp table t_den (protocolo text, senha text);
grant all on t_den to anon, authenticated;

-- 1. Denúncia anônima, consulta e mensagens
set local role anon; set local search_path = sensus, extensions;
insert into t_den select * from registrar_denuncia('cod9','ASSEDIO_MORAL','O gestor grita com a equipe em reuniões todos os dias.','Expedição',null,null,null,null);
do $$ declare v jsonb; begin
  v := consultar_denuncia((select protocolo from t_den), (select senha from t_den));
  if v->>'status' <> 'RECEBIDA' then raise exception 'FALHA: consulta da denúncia'; end if;
  begin perform consultar_denuncia((select protocolo from t_den), 'errada'); raise exception 'FALHA: senha errada aceita';
  exception when others then if sqlerrm like 'FALHA%' then raise; end if; end;
  begin perform 1 from denuncias; raise exception 'FALHA: anon leu denúncias';
  exception when insufficient_privilege then null; end;
  perform mensagem_denunciante((select protocolo from t_den), (select senha from t_den), 'Aconteceu de novo ontem.');
end $$;
reset role;

-- 2. Operador CLINICA: psicólogo lê, RH não lê o conteúdo, mas vê indicadores
set local role authenticated; set local search_path = sensus, extensions;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c9';
do $$ begin
  if (select count(*) from denuncias) <> 0 then raise exception 'FALHA: RH leu denúncia operada pela clínica'; end if;
  if (select sum(total) from indicadores_denuncias('20000000-0000-0000-0000-000000000009')) <> 1 then raise exception 'FALHA: indicadores para RH'; end if;
end $$;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b9';
do $$ declare v uuid; begin
  select id into v from denuncias;
  if v is null then raise exception 'FALHA: psicólogo não leu a denúncia'; end if;
  if (select count(*) from denuncia_mensagens) <> 1 then raise exception 'FALHA: psicólogo não leu a mensagem'; end if;
  perform responder_denuncia(v, 'Recebemos e iniciamos a apuração.');
  update denuncias set conclusao = 'Procedente; gestor afastado da função e treinado.', status = 'CONCLUIDA_PROCEDENTE' where id = v;
  begin perform senha_hash from denuncias; raise exception 'FALHA: leu hash da senha';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
set local role anon; set local search_path = sensus, extensions;
do $$ declare v jsonb; begin
  v := consultar_denuncia((select protocolo from t_den), (select senha from t_den));
  if v->>'status' <> 'CONCLUIDA_PROCEDENTE' or v->>'conclusao' is null or jsonb_array_length(v->'mensagens') <> 2 then
    raise exception 'FALHA: denunciante não vê retorno: %', v; end if;
end $$;
reset role;

-- 3. Operador EMPRESA: RH passa a ler; psicólogo deixa de ler; outra empresa nunca
set local role authenticated; set local search_path = sensus, extensions;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c9';
select configurar_canal_denuncia('20000000-0000-0000-0000-000000000009','EMPRESA');
do $$ begin if (select count(*) from denuncias) <> 1 then raise exception 'FALHA: RH operador não lê'; end if; end $$;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b9';
do $$ begin if (select count(*) from denuncias) <> 0 then raise exception 'FALHA: psicólogo lê com operador EMPRESA'; end if; end $$;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c8';
do $$ begin
  if (select count(*) from denuncias) <> 0 then raise exception 'FALHA: outra empresa leu'; end if;
  begin perform configurar_canal_denuncia('20000000-0000-0000-0000-000000000009','CLINICA'); raise exception 'FALHA: outra empresa configurou';
  exception when others then if sqlerrm like 'FALHA%' then raise; end if; end;
end $$;
reset role;

-- 4. Afastamentos e custo: RH grava; outra empresa não vê
set local role authenticated; set local search_path = sensus, extensions;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c9';
insert into afastamentos (tenant_id, competencia, especie, grupo_cid, quantidade, dias)
values ('20000000-0000-0000-0000-000000000009','2026-10-01','B31','F',2,60);
insert into parametros_custo (tenant_id, folha_mensal, rat_aliquota, fap, custo_dia_afastamento)
values ('20000000-0000-0000-0000-000000000009', 400000, 2, 1.1, 250);
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c8';
do $$ begin
  if (select count(*) from afastamentos) + (select count(*) from parametros_custo) <> 0 then raise exception 'FALHA: outra empresa viu custos'; end if;
end $$;
reset role;

-- 5. Capacita: reprovado não gera certificado; aprovado gera e é verificável
set local role anon; set local search_path = sensus, extensions;
do $$ declare c text; v jsonb; begin
  begin perform concluir_curso('cod9','ASSEDIO','Maria Silva','Vendas',2,5); raise exception 'FALHA: reprovado certificado';
  exception when others then if sqlerrm like 'FALHA%' then raise; end if; end;
  c := concluir_curso('cod9','ASSEDIO','Maria Silva','Vendas',4,5);
  v := verificar_certificado(c);
  if v->>'nome' <> 'Maria Silva' or (v->>'nota')::numeric <> 80 then raise exception 'FALHA: certificado %', v; end if;
end $$;
reset role;

-- 6. Retorno: RH cria pedido; não lê observações clínicas; clínica registra
set local role authenticated; set local search_path = sensus, extensions;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c9';
insert into planos_retorno (tenant_id, nome_colaborador, setor, data_retorno, adaptacoes)
values ('20000000-0000-0000-0000-000000000009','João Souza','Expedição', current_date + 7, 'Jornada reduzida nas duas primeiras semanas');
do $$ begin
  begin insert into planos_retorno (tenant_id, nome_colaborador, data_retorno, observacoes_clinicas)
        values ('20000000-0000-0000-0000-000000000009','Ana Lima', current_date, 'x'); raise exception 'FALHA: RH gravou nota clínica';
  exception when insufficient_privilege then null; end;
  if (select count(*) from planos_retorno) <> 0 then raise exception 'FALHA: RH leu tabela clínica'; end if;
  if (select count(*) from retornos_empresa('20000000-0000-0000-0000-000000000009')) <> 1 then raise exception 'FALHA: RH não vê retorno'; end if;
end $$;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000b9';
update planos_retorno set observacoes_clinicas = 'Boa adesão.', status = 'EM_ACOMPANHAMENTO';
do $$ begin if (select count(*) from planos_retorno where status = 'EM_ACOMPANHAMENTO') <> 1 then raise exception 'FALHA: clínica não atualizou'; end if; end $$;
reset role;

-- 7. Selo: sem inventário vigente não emite
set local role authenticated; set local search_path = sensus, extensions;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c9';
do $$ declare v jsonb; begin
  v := criterios_selo('20000000-0000-0000-0000-000000000009');
  if (v->>'apto')::boolean or (v->>'capacitacoes')::int <> 1 then raise exception 'FALHA: critérios %', v; end if;
  begin perform emitir_selo('20000000-0000-0000-0000-000000000009'); raise exception 'FALHA: selo sem inventário';
  exception when others then if sqlerrm like 'FALHA%' then raise; end if; end;
end $$;
reset role;

-- 8. Escuta: contagens 1 e 2 suprimidas
insert into solicitacoes_acolhimento (tenant_id, nome_colaborador, contato) values ('20000000-0000-0000-0000-000000000009','A','99999-0000');
set local role authenticated; set local search_path = sensus, extensions;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c9';
do $$ begin
  if (select pedidos from indicadores_escuta('20000000-0000-0000-0000-000000000009') limit 1) is not null then raise exception 'FALHA: contagem 1 exposta'; end if;
end $$;
reset role;

select 'OK: todos os testes da migração 0004 passaram' as resultado;
rollback;
