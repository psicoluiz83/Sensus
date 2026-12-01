begin;
-- =============================================================================
-- Sensus | Migração 0005: planos Base, Profissional e Integral com módulos
-- O plano da empresa define os módulos liberados. O bloqueio é feito também no
-- banco (gatilhos), não só na tela. Empresa sem plano = contrato personalizado,
-- com todos os módulos.
-- =============================================================================
set search_path = sensus, extensions;

alter table planos add column if not exists codigo text unique;
alter table planos add column if not exists modulos text[] not null default '{}';
alter table planos add column if not exists recursos jsonb not null default '{}';
alter table planos add column if not exists ordem smallint not null default 0;

-- Reaproveita as linhas existentes (mantém os vínculos das empresas)
update planos set codigo = 'BASE', nome = 'Base' where nome = 'Essencial' and codigo is null;
update planos set codigo = 'PROFISSIONAL' where nome = 'Profissional' and codigo is null;
update planos set codigo = 'INTEGRAL', nome = 'Integral' where nome = 'Corporativo' and codigo is null;
insert into planos (codigo, nome) select v.c, v.n from (values ('BASE','Base'), ('PROFISSIONAL','Profissional'), ('INTEGRAL','Integral')) v(c, n)
where not exists (select 1 from planos p where p.codigo = v.c);

update planos set ordem = 1, preco_mensal = 349, preco_por_colaborador = 5.90, limite_colaboradores = 150,
  descricao = 'Diagnóstico anual com inventário assinado, plano de ação e canal de escuta.',
  modulos = array['jornada','setores','campanhas','resultados','plano','participacao','escuta','ajuda'],
  recursos = '{"incluidos": 50, "avaliacoes_ano": 1, "pulsos_ano": 0, "gestores": 2, "lideres": 0, "acolhimentos_mes": 2, "suporte": "E-mail"}'
where codigo = 'BASE';
update planos set ordem = 2, preco_mensal = 790, preco_por_colaborador = 4.90, limite_colaboradores = 500,
  descricao = 'Tudo do Base, mais denúncias, pulsos de eficácia, dossiê do auditor, cursos, painel da liderança e integração com o PGR.',
  modulos = array['jornada','setores','campanhas','resultados','plano','participacao','escuta','ajuda','pulsos','dossie','denuncias','capacita','lider','integracoes'],
  recursos = '{"incluidos": 150, "avaliacoes_ano": 2, "pulsos_ano": 4, "gestores": 5, "lideres": 15, "acolhimentos_mes": 6, "suporte": "WhatsApp em horário comercial"}'
where codigo = 'PROFISSIONAL';
update planos set ordem = 3, preco_mensal = 1690, preco_por_colaborador = 3.90, limite_colaboradores = null,
  descricao = 'Tudo do Profissional, mais custo e previdência, retorno ao trabalho, Selo Sensus e gestão de várias unidades.',
  modulos = array['jornada','setores','campanhas','resultados','plano','participacao','escuta','ajuda','pulsos','dossie','denuncias','capacita','lider','integracoes','custos','retorno','selo'],
  recursos = '{"incluidos": 400, "avaliacoes_ano": null, "pulsos_ano": null, "gestores": null, "lideres": null, "acolhimentos_mes": 15, "suporte": "Gerente de conta dedicado"}'
where codigo = 'INTEGRAL';

-- -----------------------------------------------------------------------------
-- Funções de verificação
-- -----------------------------------------------------------------------------
create or replace function tenant_tem_modulo(p_tenant uuid, p_modulo text) returns boolean
language sql stable security definer set search_path = sensus, extensions as $$
  select coalesce((select p_modulo = any(p.modulos) from tenants t join planos p on p.id = t.plano_id where t.id = p_tenant), true)
$$;

create or replace function trg_exige_modulo() returns trigger
language plpgsql security definer set search_path = sensus, extensions as $$
declare v_mod text := tg_argv[0];
begin
  if tg_table_name = 'campanhas_avaliacao' and to_jsonb(new)->>'tipo' = 'COMPLETA' then return new; end if;
  if not tenant_tem_modulo(new.tenant_id, v_mod) then
    raise exception 'Recurso não incluído no plano da empresa (%). Fale com a Sagitas para mudar de plano.', v_mod
      using errcode = 'P0001';
  end if;
  return new;
end $$;

drop trigger if exists plano_denuncias on denuncias;
create trigger plano_denuncias before insert on denuncias for each row execute function trg_exige_modulo('denuncias');
drop trigger if exists plano_capacitacoes on capacitacoes;
create trigger plano_capacitacoes before insert on capacitacoes for each row execute function trg_exige_modulo('capacita');
drop trigger if exists plano_selos on selos;
create trigger plano_selos before insert on selos for each row execute function trg_exige_modulo('selo');
drop trigger if exists plano_afastamentos on afastamentos;
create trigger plano_afastamentos before insert on afastamentos for each row execute function trg_exige_modulo('custos');
drop trigger if exists plano_retorno on planos_retorno;
create trigger plano_retorno before insert on planos_retorno for each row execute function trg_exige_modulo('retorno');
drop trigger if exists plano_dossie on dossie_links;
create trigger plano_dossie before insert on dossie_links for each row execute function trg_exige_modulo('dossie');
drop trigger if exists plano_pulsos on campanhas_avaliacao;
create trigger plano_pulsos before insert on campanhas_avaliacao for each row execute function trg_exige_modulo('pulsos');

-- Módulos públicos da empresa (para as páginas de denúncia e cursos)
create or replace function modulos_empresa(p_codigo text) returns text[]
language sql stable security definer set search_path = sensus, extensions as $$
  select coalesce(p.modulos, array['*']) from tenants t left join planos p on p.id = t.plano_id
  where t.codigo_acolhimento = p_codigo and t.plano_ativo
$$;

-- Uso do plano (para a tela "Meu plano")
create or replace function uso_plano(p_tenant uuid) returns jsonb
language plpgsql stable security definer set search_path = sensus, extensions as $$
begin
  if not tem_acesso_tenant(p_tenant) then raise exception 'Sem permissão'; end if;
  return jsonb_build_object(
    'trabalhadores', (select coalesce(sum(total_colaboradores_ativos), 0) from ghes where tenant_id = p_tenant and ativo),
    'avaliacoes_ano', (select count(*) from campanhas_avaliacao where tenant_id = p_tenant and tipo = 'COMPLETA'
                        and status <> 'CANCELADA' and created_at >= date_trunc('year', now())),
    'pulsos_ano', (select count(*) from campanhas_avaliacao where tenant_id = p_tenant and tipo <> 'COMPLETA'
                        and status <> 'CANCELADA' and created_at >= date_trunc('year', now())),
    'gestores', (select count(*) from users where tenant_id = p_tenant and role = 'GESTOR_RH' and ativo),
    'lideres', (select count(*) from users where tenant_id = p_tenant and role = 'LIDER' and ativo));
end $$;

revoke all on function tenant_tem_modulo(uuid, text), modulos_empresa(text), uso_plano(uuid) from public, anon;
grant execute on function modulos_empresa(text) to anon, authenticated;
grant execute on function tenant_tem_modulo(uuid, text), uso_plano(uuid) to authenticated;
grant execute on all functions in schema sensus to service_role;

notify pgrst, 'reload schema';
commit;
