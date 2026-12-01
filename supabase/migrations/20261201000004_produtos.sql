begin;
-- =============================================================================
-- Sensus | Migração 0004: produtos e serviços complementares
--   Canal de Denúncias (Lei 14.457/2022), Custo e Previdência (afastamentos
--   agregados), Sensus Capacita (cursos e certificados), Sensus Retorno (plano
--   de retorno ao trabalho), estatísticas do canal de escuta e Selo Sensus.
-- Sigilo: denúncias só são lidas por quem apura (clínica ou empresa, conforme
-- a escolha da empresa); datas gravadas sem horário; afastamentos só agregados.
-- =============================================================================
set search_path = sensus, extensions;

-- -----------------------------------------------------------------------------
-- 1. Configuração por empresa
-- -----------------------------------------------------------------------------
alter table tenants add column if not exists canal_denuncia_operador text not null default 'CLINICA'
  check (canal_denuncia_operador in ('CLINICA', 'EMPRESA'));
comment on column tenants.canal_denuncia_operador is 'Quem recebe e apura as denúncias: CLINICA (recomendado, independência) ou EMPRESA (comissão interna/CIPA).';

create table if not exists parametros_custo (
  tenant_id              uuid primary key references tenants(id) on delete cascade,
  folha_mensal           numeric(14,2) check (folha_mensal >= 0),
  rat_aliquota           numeric(3,1) check (rat_aliquota in (1, 2, 3)),
  fap                    numeric(5,4) check (fap between 0.5 and 2.0),
  custo_dia_afastamento  numeric(10,2) check (custo_dia_afastamento >= 0),
  atualizado_em          timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 2. Canal de Denúncias
-- -----------------------------------------------------------------------------
create table if not exists denuncias (
  id               uuid primary key default gen_random_uuid(),
  tenant_id        uuid not null references tenants(id) on delete cascade,
  protocolo        text not null unique,
  senha_hash       bytea not null,
  categoria        text not null check (categoria in ('ASSEDIO_MORAL', 'ASSEDIO_SEXUAL', 'DISCRIMINACAO', 'VIOLENCIA', 'CONDUTA_LIDERANCA', 'OUTRO')),
  relato           text not null check (length(relato) between 20 and 8000),
  local_setor      text check (length(local_setor) <= 200),
  quando_ocorreu   text check (length(quando_ocorreu) <= 200),
  envolvidos       text check (length(envolvidos) <= 1000),
  testemunhas      text check (length(testemunhas) <= 1000),
  contato          text check (length(contato) <= 200),       -- só se a pessoa quiser se identificar
  status           text not null default 'RECEBIDA'
                   check (status in ('RECEBIDA', 'EM_APURACAO', 'CONCLUIDA_PROCEDENTE', 'CONCLUIDA_IMPROCEDENTE', 'ARQUIVADA')),
  prazo_resposta   date not null default (current_date + 30),
  conclusao        text,
  medidas_adotadas text,
  created_at       date not null default current_date,         -- sem horário, por sigilo
  updated_at       timestamptz not null default now()
);
create index if not exists denuncias_tenant_idx on denuncias(tenant_id, status);

create table if not exists denuncia_mensagens (
  id           uuid primary key default gen_random_uuid(),
  denuncia_id  uuid not null references denuncias(id) on delete cascade,
  autor        text not null check (autor in ('DENUNCIANTE', 'APURACAO')),
  texto        text not null check (length(texto) between 2 and 4000),
  created_at   date not null default current_date
);

create or replace function pode_apurar_denuncia(p_tenant uuid) returns boolean
language sql stable security definer set search_path = sensus, extensions as $$
  select is_super_admin() or exists (
    select 1 from tenants t where t.id = p_tenant and (
      (t.canal_denuncia_operador = 'CLINICA' and is_psicologo_do_tenant(t.id)) or
      (t.canal_denuncia_operador = 'EMPRESA' and is_gestor_do_tenant(t.id))))
$$;

-- -----------------------------------------------------------------------------
-- 3. Afastamentos agregados (sem nome, sem CID individual)
-- -----------------------------------------------------------------------------
create table if not exists afastamentos (
  id           uuid primary key default gen_random_uuid(),
  tenant_id    uuid not null references tenants(id) on delete cascade,
  competencia  date not null check (extract(day from competencia) = 1),
  especie      text not null check (especie in ('ATESTADO', 'B31', 'B91')),
  grupo_cid    text not null check (grupo_cid in ('F', 'M', 'OUTROS')),
  quantidade   integer not null check (quantidade > 0),
  dias         integer not null check (dias >= 0),
  ghe_id       uuid references ghes(id) on delete set null,
  created_at   timestamptz not null default now()
);
create index if not exists afastamentos_tenant_idx on afastamentos(tenant_id, competencia);
comment on table afastamentos is 'Somente totais por mês, espécie e grupo CID (F: transtornos mentais; M: osteomusculares). Nunca dados individuais.';

-- -----------------------------------------------------------------------------
-- 4. Sensus Capacita
-- -----------------------------------------------------------------------------
create table if not exists capacitacoes (
  id                  uuid primary key default gen_random_uuid(),
  tenant_id           uuid not null references tenants(id) on delete cascade,
  curso               text not null check (curso in ('ASSEDIO', 'LIDERANCA', 'NR1_PSICOSSOCIAL', 'SAUDE_MENTAL')),
  nome_participante   text not null check (length(nome_participante) between 3 and 120),
  setor               text check (length(setor) <= 120),
  nota                numeric(5,2) not null check (nota between 0 and 100),
  concluido_em        date not null default current_date,
  codigo_certificado  text not null unique default upper(encode(extensions.gen_random_bytes(6), 'hex'))
);
create index if not exists capacitacoes_tenant_idx on capacitacoes(tenant_id, curso);

-- -----------------------------------------------------------------------------
-- 5. Sensus Retorno (plano de retorno ao trabalho, conduzido pela clínica)
-- -----------------------------------------------------------------------------
create table if not exists planos_retorno (
  id                    uuid primary key default gen_random_uuid(),
  tenant_id             uuid not null references tenants(id) on delete cascade,
  nome_colaborador      text not null check (length(nome_colaborador) between 3 and 120),
  setor                 text,
  data_afastamento      date,
  data_retorno          date not null,
  adaptacoes            text,           -- combinados com a gestão (jornada, tarefas, apoio); visível ao RH
  observacoes_clinicas  text,           -- só clínica
  acompanhamentos       jsonb not null default '[]',  -- [{data, resumo}] só clínica
  proximo_contato       date,
  status                text not null default 'PLANEJADO' check (status in ('PLANEJADO', 'EM_ACOMPANHAMENTO', 'CONCLUIDO')),
  psicologo_id          uuid references users(id),
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);
create index if not exists retorno_tenant_idx on planos_retorno(tenant_id, status);

-- -----------------------------------------------------------------------------
-- 6. Selo Sensus
-- -----------------------------------------------------------------------------
create table if not exists selos (
  id          uuid primary key default gen_random_uuid(),
  tenant_id   uuid not null references tenants(id) on delete cascade,
  ano         smallint not null,
  pontuacao   smallint not null check (pontuacao between 0 and 100),
  criterios   jsonb not null,
  codigo      text not null unique default upper(encode(extensions.gen_random_bytes(5), 'hex')),
  emitido_em  date not null default current_date,
  valido_ate  date not null default (current_date + 365),
  unique (tenant_id, ano)
);

-- -----------------------------------------------------------------------------
-- 7. Gatilhos
-- -----------------------------------------------------------------------------
drop trigger if exists denuncias_updated on denuncias;
create trigger denuncias_updated before update on denuncias for each row execute function trg_set_updated_at();
drop trigger if exists retorno_updated on planos_retorno;
create trigger retorno_updated before update on planos_retorno for each row execute function trg_set_updated_at();
drop trigger if exists aud_afastamentos on afastamentos;
create trigger aud_afastamentos after insert or update or delete on afastamentos for each row execute function trg_auditoria();
drop trigger if exists aud_selos on selos;
create trigger aud_selos after insert or update or delete on selos for each row execute function trg_auditoria();

-- -----------------------------------------------------------------------------
-- 8. RLS
-- -----------------------------------------------------------------------------
alter table parametros_custo   enable row level security;
alter table denuncias          enable row level security;
alter table denuncia_mensagens enable row level security;
alter table afastamentos       enable row level security;
alter table capacitacoes       enable row level security;
alter table planos_retorno     enable row level security;
alter table selos              enable row level security;

create policy custo_rw on parametros_custo for all to authenticated
  using (is_super_admin() or is_gestor_do_tenant(tenant_id))
  with check (is_super_admin() or is_gestor_do_tenant(tenant_id));

create policy denuncias_apuracao_ler on denuncias for select to authenticated using (pode_apurar_denuncia(tenant_id));
create policy denuncias_apuracao_atualizar on denuncias for update to authenticated
  using (pode_apurar_denuncia(tenant_id)) with check (pode_apurar_denuncia(tenant_id));
create policy denuncia_msg_ler on denuncia_mensagens for select to authenticated
  using (exists (select 1 from denuncias d where d.id = denuncia_id and pode_apurar_denuncia(d.tenant_id)));

create policy afast_gestor on afastamentos for all to authenticated
  using (is_super_admin() or is_gestor_do_tenant(tenant_id))
  with check (is_super_admin() or is_gestor_do_tenant(tenant_id));
create policy afast_psi on afastamentos for select to authenticated using (is_psicologo_do_tenant(tenant_id));

create policy capac_ler on capacitacoes for select to authenticated using (tem_acesso_tenant(tenant_id));
create policy capac_apagar on capacitacoes for delete to authenticated using (is_super_admin() or is_gestor_do_tenant(tenant_id));

create policy retorno_clinica on planos_retorno for all to authenticated
  using (is_super_admin() or is_psicologo_do_tenant(tenant_id))
  with check (is_super_admin() or is_psicologo_do_tenant(tenant_id));
create policy retorno_gestor_cria on planos_retorno for insert to authenticated
  with check (is_gestor_do_tenant(tenant_id) and observacoes_clinicas is null and acompanhamentos = '[]'::jsonb);

create policy selos_ler on selos for select to authenticated using (tem_acesso_tenant(tenant_id));

-- -----------------------------------------------------------------------------
-- 9. Funções públicas (anon)
-- -----------------------------------------------------------------------------

-- 9.1 Dados mínimos da empresa a partir do código público (cartazes)
create or replace function empresa_publica(p_codigo text)
returns table (empresa text, operador_denuncia text)
language sql stable security definer set search_path = sensus, extensions as $$
  select coalesce(nome_fantasia, razao_social), canal_denuncia_operador
  from tenants where codigo_acolhimento = p_codigo and plano_ativo
$$;

-- 9.2 Registrar denúncia: devolve protocolo e senha (a senha só existe nesta resposta)
create or replace function registrar_denuncia(p_codigo text, p_categoria text, p_relato text, p_local text,
  p_quando text, p_envolvidos text, p_testemunhas text, p_contato text)
returns table (protocolo text, senha text)
language plpgsql security definer set search_path = sensus, extensions as $$
declare v_tenant uuid; v_prot text; v_senha text;
begin
  select id into v_tenant from tenants where codigo_acolhimento = p_codigo and plano_ativo;
  if v_tenant is null then raise exception 'Código inválido'; end if;
  if length(trim(coalesce(p_relato, ''))) < 20 then raise exception 'Descreva o ocorrido com pelo menos 20 caracteres'; end if;
  loop
    v_prot := 'SNS-' || upper(encode(gen_random_bytes(4), 'hex'));
    exit when not exists (select 1 from denuncias d where d.protocolo = v_prot);
  end loop;
  v_senha := translate(encode(gen_random_bytes(8), 'base64'), '+/=lIO0', 'XYZkmnp');
  insert into denuncias (tenant_id, protocolo, senha_hash, categoria, relato, local_setor, quando_ocorreu, envolvidos, testemunhas, contato)
  values (v_tenant, v_prot, digest(v_senha, 'sha256'), p_categoria, trim(p_relato), nullif(trim(p_local), ''),
          nullif(trim(p_quando), ''), nullif(trim(p_envolvidos), ''), nullif(trim(p_testemunhas), ''), nullif(trim(p_contato), ''));
  return query select v_prot, v_senha;
end $$;

-- 9.3 Acompanhar denúncia com protocolo e senha
create or replace function consultar_denuncia(p_protocolo text, p_senha text)
returns jsonb
language plpgsql stable security definer set search_path = sensus, extensions as $$
declare d denuncias;
begin
  select * into d from denuncias where protocolo = upper(trim(p_protocolo)) and senha_hash = digest(coalesce(p_senha, ''), 'sha256');
  if d.id is null then raise exception 'Protocolo ou senha incorretos'; end if;
  return jsonb_build_object('protocolo', d.protocolo, 'categoria', d.categoria, 'status', d.status, 'recebida_em', d.created_at,
    'prazo', d.prazo_resposta, 'conclusao', case when d.status like 'CONCLUIDA%' or d.status = 'ARQUIVADA' then d.conclusao end,
    'mensagens', coalesce((select jsonb_agg(jsonb_build_object('autor', m.autor, 'texto', m.texto, 'data', m.created_at) order by m.created_at, m.id)
                          from denuncia_mensagens m where m.denuncia_id = d.id), '[]'));
end $$;

create or replace function mensagem_denunciante(p_protocolo text, p_senha text, p_texto text)
returns void
language plpgsql security definer set search_path = sensus, extensions as $$
declare v uuid;
begin
  select id into v from denuncias where protocolo = upper(trim(p_protocolo)) and senha_hash = digest(coalesce(p_senha, ''), 'sha256');
  if v is null then raise exception 'Protocolo ou senha incorretos'; end if;
  insert into denuncia_mensagens (denuncia_id, autor, texto) values (v, 'DENUNCIANTE', trim(p_texto));
end $$;

-- 9.4 Sensus Capacita: registra a conclusão (só aprovados) e devolve o código do certificado
create or replace function concluir_curso(p_codigo text, p_curso text, p_nome text, p_setor text, p_acertos integer, p_total integer)
returns text
language plpgsql security definer set search_path = sensus, extensions as $$
declare v_tenant uuid; v_nota numeric; v_cod text;
begin
  select id into v_tenant from tenants where codigo_acolhimento = p_codigo and plano_ativo;
  if v_tenant is null then raise exception 'Código inválido'; end if;
  if p_total is null or p_total < 5 or p_acertos < 0 or p_acertos > p_total then raise exception 'Avaliação inválida'; end if;
  v_nota := round(100.0 * p_acertos / p_total, 2);
  if v_nota < 70 then raise exception 'Aproveitamento abaixo de 70%%. Revise o conteúdo e tente de novo.'; end if;
  insert into capacitacoes (tenant_id, curso, nome_participante, setor, nota)
  values (v_tenant, p_curso, trim(p_nome), nullif(trim(p_setor), ''), v_nota)
  returning codigo_certificado into v_cod;
  return v_cod;
end $$;

create or replace function verificar_certificado(p_codigo text)
returns jsonb
language sql stable security definer set search_path = sensus, extensions as $$
  select jsonb_build_object('nome', c.nome_participante, 'curso', c.curso, 'nota', c.nota, 'concluido_em', c.concluido_em,
                            'empresa', coalesce(t.nome_fantasia, t.razao_social), 'codigo', c.codigo_certificado)
  from capacitacoes c join tenants t on t.id = c.tenant_id where c.codigo_certificado = upper(trim(p_codigo))
$$;

create or replace function verificar_selo(p_codigo text)
returns jsonb
language sql stable security definer set search_path = sensus, extensions as $$
  select jsonb_build_object('empresa', coalesce(t.nome_fantasia, t.razao_social), 'ano', s.ano, 'pontuacao', s.pontuacao,
                            'criterios', s.criterios, 'emitido_em', s.emitido_em, 'valido_ate', s.valido_ate,
                            'vigente', s.valido_ate >= current_date, 'codigo', s.codigo)
  from selos s join tenants t on t.id = s.tenant_id where s.codigo = upper(trim(p_codigo))
$$;

-- -----------------------------------------------------------------------------
-- 10. Funções autenticadas
-- -----------------------------------------------------------------------------

-- 10.1 Empresa escolhe quem opera o canal de denúncias
create or replace function configurar_canal_denuncia(p_tenant uuid, p_operador text)
returns void
language plpgsql security definer set search_path = sensus, extensions as $$
begin
  if not (is_super_admin() or is_gestor_do_tenant(p_tenant)) then raise exception 'Sem permissão'; end if;
  update tenants set canal_denuncia_operador = p_operador where id = p_tenant;
end $$;

-- 10.2 Resposta da apuração ao denunciante
create or replace function responder_denuncia(p_denuncia uuid, p_texto text)
returns void
language plpgsql security definer set search_path = sensus, extensions as $$
declare v_tenant uuid;
begin
  select tenant_id into v_tenant from denuncias where id = p_denuncia;
  if v_tenant is null or not pode_apurar_denuncia(v_tenant) then raise exception 'Sem permissão'; end if;
  insert into denuncia_mensagens (denuncia_id, autor, texto) values (p_denuncia, 'APURACAO', trim(p_texto));
  update denuncias set status = 'EM_APURACAO' where id = p_denuncia and status = 'RECEBIDA';
end $$;

-- 10.3 Indicadores do canal para a empresa, sem conteúdo (vale para qualquer operador)
create or replace function indicadores_denuncias(p_tenant uuid)
returns table (categoria text, status text, total bigint, vencidas bigint)
language plpgsql stable security definer set search_path = sensus, extensions as $$
begin
  if not tem_acesso_tenant(p_tenant) then raise exception 'Sem permissão'; end if;
  return query select d.categoria, d.status, count(*),
    count(*) filter (where d.prazo_resposta < current_date and d.status in ('RECEBIDA', 'EM_APURACAO'))
  from denuncias d where d.tenant_id = p_tenant group by 1, 2;
end $$;

-- 10.4 Canal de escuta: totais por mês, com supressão de contagens 1 e 2
create or replace function indicadores_escuta(p_tenant uuid)
returns table (mes date, pedidos integer, atendidos integer)
language plpgsql stable security definer set search_path = sensus, extensions as $$
begin
  if not tem_acesso_tenant(p_tenant) then raise exception 'Sem permissão'; end if;
  return query select x.mes, case when x.p between 1 and 2 then null else x.p end, case when x.a between 1 and 2 then null else x.a end
  from (select date_trunc('month', s.created_at)::date mes, count(*)::int p,
               count(*) filter (where s.status_atendimento in ('ATENDIDA', 'ENCAMINHADA', 'ENCERRADA'))::int a
        from solicitacoes_acolhimento s where s.tenant_id = p_tenant group by 1) x
  order by x.mes desc limit 12;
end $$;

-- 10.5 Retornos visíveis ao RH (sem observações clínicas)
create or replace function retornos_empresa(p_tenant uuid)
returns table (id uuid, nome_colaborador text, setor text, data_retorno date, adaptacoes text, proximo_contato date, status text)
language plpgsql stable security definer set search_path = sensus, extensions as $$
begin
  if not tem_acesso_tenant(p_tenant) then raise exception 'Sem permissão'; end if;
  return query select r.id, r.nome_colaborador, r.setor, r.data_retorno, r.adaptacoes, r.proximo_contato, r.status
  from planos_retorno r where r.tenant_id = p_tenant order by r.data_retorno desc;
end $$;

-- 10.6 Critérios do Selo Sensus (calculados no servidor)
create or replace function criterios_selo(p_tenant uuid)
returns jsonb
language plpgsql stable security definer set search_path = sensus, extensions as $$
declare v_inv boolean; v_acoes int; v_concl int; v_efic int; v_part int; v_cap int; v_canal boolean; v_pts int;
begin
  if not tem_acesso_tenant(p_tenant) then raise exception 'Sem permissão'; end if;
  select exists (select 1 from inventarios_risco where tenant_id = p_tenant and status = 'VALIDADO_E_ASSINADO'
                 and coalesce(revisar_ate, current_date) >= current_date) into v_inv;
  select count(*), count(*) filter (where status = 'CONCLUIDO'), count(*) filter (where eficacia is not null)
    into v_acoes, v_concl, v_efic from planos_acao where tenant_id = p_tenant;
  select count(*) into v_part from registros_participacao where tenant_id = p_tenant and data_registro >= current_date - 365;
  select count(*) into v_cap from capacitacoes where tenant_id = p_tenant and concluido_em >= current_date - 365;
  select plano_ativo into v_canal from tenants where id = p_tenant;
  v_pts := (case when v_inv then 30 else 0 end) + (case when v_acoes > 0 then 15 else 0 end)
         + (case when v_acoes > 0 and v_concl * 2 >= v_acoes then 15 else 0 end) + (case when v_efic > 0 then 15 else 0 end)
         + (case when v_part >= 2 then 10 else 0 end) + (case when v_cap >= 1 then 10 else 0 end) + (case when v_canal then 5 else 0 end);
  return jsonb_build_object('inventario_vigente', v_inv, 'acoes', v_acoes, 'acoes_concluidas', v_concl, 'eficacia_aferida', v_efic,
    'registros_participacao', v_part, 'capacitacoes', v_cap, 'canal_escuta', coalesce(v_canal, false), 'pontuacao', v_pts,
    'apto', v_inv and v_pts >= 70);
end $$;

create or replace function emitir_selo(p_tenant uuid)
returns text
language plpgsql security definer set search_path = sensus, extensions as $$
declare v jsonb; v_cod text;
begin
  if not (is_super_admin() or is_gestor_do_tenant(p_tenant)) then raise exception 'Sem permissão'; end if;
  v := criterios_selo(p_tenant);
  if not (v->>'apto')::boolean then raise exception 'Critérios do Selo ainda não atendidos (pontuação %, mínimo 70 com inventário vigente)', v->>'pontuacao'; end if;
  insert into selos (tenant_id, ano, pontuacao, criterios)
  values (p_tenant, extract(year from current_date)::smallint, (v->>'pontuacao')::smallint, v)
  on conflict (tenant_id, ano) do update set pontuacao = excluded.pontuacao, criterios = excluded.criterios,
    emitido_em = current_date, valido_ate = current_date + 365
  returning codigo into v_cod;
  return v_cod;
end $$;

-- -----------------------------------------------------------------------------
-- 11. Privilégios
-- -----------------------------------------------------------------------------
revoke all on parametros_custo, denuncias, denuncia_mensagens, afastamentos, capacitacoes, planos_retorno, selos from anon;
grant select, insert, update, delete on parametros_custo, afastamentos, planos_retorno to authenticated;
grant select, update on denuncias to authenticated;
revoke update on denuncias from authenticated;
grant update (status, conclusao, medidas_adotadas, prazo_resposta) on denuncias to authenticated;
revoke select on denuncias from authenticated;
grant select (id, tenant_id, protocolo, categoria, relato, local_setor, quando_ocorreu, envolvidos, testemunhas, contato, status,
              prazo_resposta, conclusao, medidas_adotadas, created_at, updated_at) on denuncias to authenticated;
grant select on denuncia_mensagens to authenticated;
grant select, delete on capacitacoes to authenticated;
grant select on selos to authenticated;
grant all on parametros_custo, denuncias, denuncia_mensagens, afastamentos, capacitacoes, planos_retorno, selos to service_role;

revoke all on function pode_apurar_denuncia(uuid), empresa_publica(text), registrar_denuncia(text, text, text, text, text, text, text, text),
  consultar_denuncia(text, text), mensagem_denunciante(text, text, text), concluir_curso(text, text, text, text, integer, integer),
  verificar_certificado(text), verificar_selo(text), configurar_canal_denuncia(uuid, text), responder_denuncia(uuid, text),
  indicadores_denuncias(uuid), indicadores_escuta(uuid), retornos_empresa(uuid), criterios_selo(uuid), emitir_selo(uuid) from public, anon;
grant execute on function empresa_publica(text), registrar_denuncia(text, text, text, text, text, text, text, text),
  consultar_denuncia(text, text), mensagem_denunciante(text, text, text), concluir_curso(text, text, text, text, integer, integer),
  verificar_certificado(text), verificar_selo(text) to anon, authenticated;
grant execute on function pode_apurar_denuncia(uuid), configurar_canal_denuncia(uuid, text), responder_denuncia(uuid, text),
  indicadores_denuncias(uuid), indicadores_escuta(uuid), retornos_empresa(uuid), criterios_selo(uuid), emitir_selo(uuid) to authenticated;
grant execute on all functions in schema sensus to service_role;

notify pgrst, 'reload schema';
commit;
