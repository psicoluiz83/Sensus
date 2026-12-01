-- =============================================================================
-- Sensus | Migração 0002b
-- Etapa 1: acesso (solicitação e aprovação), links de QR Code, convites,
--          consolidação pela clínica.
-- Etapa 2: Dossiê do Auditor, Ciclo de Eficácia, coleta parcial (pulsos).
-- Etapa 4: Líder de equipe, pulso contínuo, ações de liderança.
-- =============================================================================
set search_path = sensus, extensions;

-- -----------------------------------------------------------------------------
-- 1. Líder de equipe
-- -----------------------------------------------------------------------------
alter table users add column if not exists ghes_liderados uuid[] not null default '{}';
alter table users drop constraint if exists users_vinculo_por_papel;
alter table users add constraint users_vinculo_por_papel check (
     (role = 'SUPER_ADMIN' and tenant_id is null and clinica_id is null)
  or (role in ('GESTOR_RH', 'LIDER') and tenant_id is not null and clinica_id is null)
  or (role = 'PSICOLOGO' and clinica_id is not null and tenant_id is null and crp_registro ~ '^\d{2}/\d{3,6}$')
);

create or replace function trg_users_protege_papel() returns trigger
language plpgsql security definer set search_path = sensus, extensions as $$
begin
  if (new.role, new.tenant_id, new.clinica_id, new.email, new.ativo, new.crp_registro, new.ghes_liderados)
     is distinct from (old.role, old.tenant_id, old.clinica_id, old.email, old.ativo, old.crp_registro, old.ghes_liderados)
     and not is_super_admin() and auth.uid() is not null then
    raise exception 'Somente o Super Admin altera papel, vínculo, e-mail, CRP, equipes ou situação do usuário';
  end if;
  return new;
end $$;

create or replace function is_lider_do_tenant(p_tenant uuid) returns boolean
language sql stable security definer set search_path = sensus, extensions as $$
  select exists (select 1 from users where id = auth.uid() and ativo and role = 'LIDER' and tenant_id = p_tenant)
$$;

create or replace function ghes_do_lider() returns uuid[]
language sql stable security definer set search_path = sensus, extensions as $$
  select coalesce((select ghes_liderados from users where id = auth.uid() and ativo and role = 'LIDER'), '{}')
$$;

-- O líder vê só os resultados agregados que incluem a sua equipe, e o geral da empresa
create policy avaliacoes_lider on avaliacoes_risco_consolidadas for select to authenticated using (
  (select is_lider_do_tenant(tenant_id))
  and (escopo = 'EMPRESA' or ghes_incluidos && (select ghes_do_lider()))
);
create policy campanhas_lider on campanhas_avaliacao for select to authenticated
  using ((select is_lider_do_tenant(tenant_id)));
create policy ghes_lider on ghes for select to authenticated
  using ((select is_lider_do_tenant(tenant_id)));
create policy tenants_lider on tenants for select to authenticated
  using ((select is_lider_do_tenant(id)));

-- Ações práticas para a liderança, por dimensão
create table acoes_lideranca (
  id          uuid primary key default gen_random_uuid(),
  dimensao_id uuid not null references questionarios_dimensoes(id) on delete cascade,
  texto       text not null,
  ordem       smallint not null default 0
);
alter table acoes_lideranca enable row level security;
create policy acoes_lideranca_leitura on acoes_lideranca for select to authenticated using (true);
create policy acoes_lideranca_admin on acoes_lideranca for all to authenticated
  using ((select is_super_admin())) with check ((select is_super_admin()));

-- -----------------------------------------------------------------------------
-- 2. Solicitação e aprovação de acesso
-- -----------------------------------------------------------------------------
create table solicitacoes_acesso (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null unique references auth.users(id) on delete cascade,
  email            text not null,
  nome             text not null,
  perfil_desejado  text not null check (perfil_desejado in ('GESTOR_RH', 'PSICOLOGO', 'LIDER', 'OUTRO')),
  organizacao      text,
  cnpj             text,
  crp              text,
  telefone         text,
  mensagem         text,
  status           text not null default 'PENDENTE' check (status in ('PENDENTE', 'APROVADA', 'RECUSADA')),
  created_at       timestamptz not null default now(),
  decidido_em      timestamptz
);
alter table solicitacoes_acesso enable row level security;
create policy solicitacoes_proprio on solicitacoes_acesso for select to authenticated
  using (user_id = auth.uid() or (select is_super_admin()));

-- E-mails autorizados a virar Super Admin no primeiro acesso (preenchido direto no banco, nunca no repositório)
create table admins_pre_autorizados (email text primary key);
alter table admins_pre_autorizados enable row level security;
revoke all on admins_pre_autorizados from anon, authenticated;

create or replace function solicitar_acesso(p_nome text, p_perfil text, p_organizacao text, p_cnpj text,
                                            p_crp text, p_telefone text, p_mensagem text)
returns void language plpgsql security definer set search_path = sensus, extensions as $$
declare v_email text;
begin
  if auth.uid() is null then raise exception 'Entre na sua conta primeiro'; end if;
  select email into v_email from auth.users where id = auth.uid();
  insert into solicitacoes_acesso (user_id, email, nome, perfil_desejado, organizacao, cnpj, crp, telefone, mensagem)
  values (auth.uid(), v_email, trim(p_nome), p_perfil, p_organizacao, regexp_replace(coalesce(p_cnpj, ''), '\D', '', 'g'),
          p_crp, p_telefone, left(p_mensagem, 1000))
  on conflict (user_id) do update set nome = excluded.nome, perfil_desejado = excluded.perfil_desejado,
    organizacao = excluded.organizacao, cnpj = excluded.cnpj, crp = excluded.crp, telefone = excluded.telefone,
    mensagem = excluded.mensagem, status = 'PENDENTE', decidido_em = null;
  if exists (select 1 from admins_pre_autorizados where lower(email) = lower(v_email)) then
    insert into users (id, role, nome, email) values (auth.uid(), 'SUPER_ADMIN', trim(p_nome), v_email)
    on conflict (id) do update set role = 'SUPER_ADMIN', tenant_id = null, clinica_id = null, ativo = true;
    update solicitacoes_acesso set status = 'APROVADA', decidido_em = now() where user_id = auth.uid();
  end if;
end $$;

create or replace function aprovar_acesso(p_solicitacao uuid, p_role papel_usuario, p_tenant uuid, p_clinica uuid,
                                          p_crp text, p_ghes uuid[])
returns void language plpgsql security definer set search_path = sensus, extensions as $$
declare s solicitacoes_acesso%rowtype;
begin
  if not is_super_admin() then raise exception 'Apenas o Super Admin aprova acessos'; end if;
  select * into s from solicitacoes_acesso where id = p_solicitacao for update;
  if not found then raise exception 'Solicitação não encontrada'; end if;
  insert into users (id, tenant_id, clinica_id, role, nome, email, crp_registro, ghes_liderados)
  values (s.user_id, p_tenant, p_clinica, p_role, s.nome, s.email, p_crp, coalesce(p_ghes, '{}'))
  on conflict (id) do update set tenant_id = excluded.tenant_id, clinica_id = excluded.clinica_id, role = excluded.role,
    nome = excluded.nome, crp_registro = excluded.crp_registro, ghes_liderados = excluded.ghes_liderados, ativo = true;
  update solicitacoes_acesso set status = 'APROVADA', decidido_em = now() where id = p_solicitacao;
end $$;

create or replace function recusar_acesso(p_solicitacao uuid) returns void
language plpgsql security definer set search_path = sensus, extensions as $$
begin
  if not is_super_admin() then raise exception 'Apenas o Super Admin decide acessos'; end if;
  update solicitacoes_acesso set status = 'RECUSADA', decidido_em = now() where id = p_solicitacao;
end $$;

-- -----------------------------------------------------------------------------
-- 3. Campanhas completas e pulsos (coleta parcial de dimensões)
-- -----------------------------------------------------------------------------
alter table campanhas_avaliacao add column if not exists tipo text not null default 'COMPLETA'
  check (tipo in ('COMPLETA', 'PULSO', 'EFICACIA'));
alter table campanhas_avaliacao add column if not exists dimensoes uuid[];           -- null = todas
alter table campanhas_avaliacao add column if not exists ghes_alvo uuid[];           -- null = todos
alter table campanhas_avaliacao add column if not exists plano_acao_id uuid references planos_acao(id) on delete set null;

-- Token do QR Code coletivo fica visível ao gestor (é impresso em cartaz público)
alter table links_coleta add column if not exists token text unique;

drop function if exists abrir_questionario(text);
create function abrir_questionario(p_token text)
returns table (campanha_id uuid, titulo text, instrumento text, versao_termo text,
               empresa text, setor text, codigo_acolhimento text, tipo text, dimensoes uuid[], coletivo boolean)
language plpgsql stable security definer set search_path = sensus, extensions as $$
declare v_hash bytea := extensions.digest(p_token, 'sha256');
begin
  return query
  select c.id, c.titulo, c.instrumento_base, c.versao_termo,
         coalesce(t.nome_fantasia, t.razao_social), g.nome_setor, t.codigo_acolhimento, c.tipo, c.dimensoes,
         exists (select 1 from links_coleta l where l.token_hash = v_hash)
  from campanhas_avaliacao c
  join tenants t on t.id = c.tenant_id
  join ghes g on g.tenant_id = t.id
  where c.status = 'EM_COLETA' and current_date between c.data_inicio and c.data_fim
    and (
      exists (select 1 from convites_disparo cv where cv.token_acesso_hash = v_hash
              and cv.campanha_id = c.id and cv.ghe_id = g.id and cv.expira_em >= current_date)
      or exists (select 1 from links_coleta l where l.token_hash = v_hash and l.ativo
              and l.campanha_id = c.id and l.ghe_id = g.id and l.respostas_usadas < l.max_respostas)
    );
end $$;

create or replace function registrar_respostas(p_token text, p_consentimento boolean, p_respostas jsonb)
returns void
language plpgsql security definer set search_path = sensus, extensions as $$
declare
  v_hash     bytea := extensions.digest(p_token, 'sha256');
  v_convite  convites_disparo%rowtype;
  v_link     links_coleta%rowtype;
  v_camp     campanhas_avaliacao%rowtype;
  v_ghe      uuid;
  v_anon     uuid := gen_random_uuid();
  v_qtd      integer;
begin
  if not coalesce(p_consentimento, false) then
    raise exception 'É necessário aceitar o termo de consentimento';
  end if;
  select * into v_convite from convites_disparo where token_acesso_hash = v_hash for update;
  if found then
    if v_convite.expira_em < current_date then raise exception 'Convite expirado'; end if;
    v_ghe := v_convite.ghe_id;
    select * into v_camp from campanhas_avaliacao where id = v_convite.campanha_id;
    update convites_disparo set token_acesso_hash = null, utilizado_em = current_date where id = v_convite.id;
  else
    select * into v_link from links_coleta where token_hash = v_hash and ativo for update;
    if not found then raise exception 'Link inválido ou já utilizado'; end if;
    if v_link.respostas_usadas >= v_link.max_respostas then raise exception 'Limite de respostas deste link atingido'; end if;
    v_ghe := v_link.ghe_id;
    select * into v_camp from campanhas_avaliacao where id = v_link.campanha_id;
    update links_coleta set respostas_usadas = respostas_usadas + 1 where id = v_link.id;
  end if;
  if v_camp.status <> 'EM_COLETA' or current_date not between v_camp.data_inicio and v_camp.data_fim then
    raise exception 'Campanha fora do período de coleta';
  end if;
  insert into respostas_anonimas (tenant_id, campanha_id, ghe_id, token_anonimo, pergunta_id, valor_resposta)
  select v_camp.tenant_id, v_camp.id, v_ghe, v_anon, (r->>'pergunta_id')::uuid, (r->>'valor')::smallint
  from jsonb_array_elements(p_respostas) r
  join perguntas p on p.id = (r->>'pergunta_id')::uuid and p.ativa
  join questionarios_dimensoes d on d.id = p.dimensao_id and d.instrumento = v_camp.instrumento_base
  where v_camp.dimensoes is null or p.dimensao_id = any(v_camp.dimensoes);
  get diagnostics v_qtd = row_count;
  if v_qtd = 0 then raise exception 'Nenhuma resposta válida enviada'; end if;
  insert into consentimentos_anonimos (campanha_id, token_anonimo, versao_termo) values (v_camp.id, v_anon, v_camp.versao_termo);
end $$;

-- -----------------------------------------------------------------------------
-- 4. Geração de links (QR Code) e convites no servidor
-- -----------------------------------------------------------------------------
create or replace function criar_link_coleta(p_campanha uuid, p_ghe uuid, p_max integer)
returns text language plpgsql security definer set search_path = sensus, extensions as $$
declare v_tenant uuid; v_token text;
begin
  select tenant_id into v_tenant from campanhas_avaliacao where id = p_campanha;
  if v_tenant is null or not is_gestor_do_tenant(v_tenant) then raise exception 'Sem acesso a esta campanha'; end if;
  if not exists (select 1 from ghes where id = p_ghe and tenant_id = v_tenant) then raise exception 'Setor inválido'; end if;
  update links_coleta set ativo = false where campanha_id = p_campanha and ghe_id = p_ghe;
  v_token := encode(extensions.gen_random_bytes(12), 'hex');
  insert into links_coleta (tenant_id, campanha_id, ghe_id, token_hash, token, max_respostas)
  values (v_tenant, p_campanha, p_ghe, extensions.digest(v_token, 'sha256'), v_token, greatest(coalesce(p_max, 1), 1));
  return v_token;
end $$;

create or replace function criar_convites(p_campanha uuid, p_ghe uuid, p_contatos text[], p_validade_dias integer)
returns table (contato text, token text)
language plpgsql security definer set search_path = sensus, extensions as $$
declare v_tenant uuid; v_fim date; c text; v_token text;
begin
  select tenant_id, data_fim into v_tenant, v_fim from campanhas_avaliacao where id = p_campanha;
  if v_tenant is null or not is_gestor_do_tenant(v_tenant) then raise exception 'Sem acesso a esta campanha'; end if;
  if not exists (select 1 from ghes where id = p_ghe and tenant_id = v_tenant) then raise exception 'Setor inválido'; end if;
  foreach c in array p_contatos loop
    c := trim(c);
    continue when c = '';
    v_token := encode(extensions.gen_random_bytes(12), 'hex');
    insert into convites_disparo (tenant_id, campanha_id, ghe_id, email_ou_telefone, status_envio, token_acesso_hash, expira_em)
    values (v_tenant, p_campanha, p_ghe, c, 'PENDENTE', extensions.digest(v_token, 'sha256'),
            least(v_fim, current_date + greatest(coalesce(p_validade_dias, 30), 1)));
    contato := c; token := v_token;
    return next;
  end loop;
end $$;

-- -----------------------------------------------------------------------------
-- 5. Consolidação pela clínica (o psicólogo lê as respostas e grava a consolidação)
-- -----------------------------------------------------------------------------
create policy avaliacoes_psicologo_ins on avaliacoes_risco_consolidadas for insert to authenticated
  with check ((select is_psicologo_do_tenant(tenant_id)));
create policy avaliacoes_psicologo_del on avaliacoes_risco_consolidadas for delete to authenticated
  using ((select is_psicologo_do_tenant(tenant_id)));

-- -----------------------------------------------------------------------------
-- 6. Resultado agregado de pulsos e campanhas de eficácia (sem passar pela clínica)
--    Mesmas regras: n >= k por grupo, supressão complementar, dimensões
--    condicionais só no geral.
-- -----------------------------------------------------------------------------
create or replace function resultado_pulso(p_campanha uuid)
returns table (escopo text, ghe_id uuid, dimensao_id uuid, n integer, media numeric)
language plpgsql stable security definer set search_path = sensus, extensions as $$
declare v_tenant uuid; v_k integer; v_total integer; v_mostrar uuid[] := '{}'; v_res integer; r record;
begin
  select c.tenant_id into v_tenant from campanhas_avaliacao c where c.id = p_campanha;
  if v_tenant is null or not (tem_acesso_tenant(v_tenant) or is_lider_do_tenant(v_tenant)) then
    raise exception 'Sem acesso a esta campanha';
  end if;
  select greatest(k_minimo, 5) into v_k from tenants where id = v_tenant;
  select count(distinct token_anonimo) into v_total from respostas_anonimas where campanha_id = p_campanha;
  if v_total < v_k then return; end if;

  for r in select ra.ghe_id as g, count(distinct ra.token_anonimo)::int as qtd
           from respostas_anonimas ra where ra.campanha_id = p_campanha group by ra.ghe_id
           having count(distinct ra.token_anonimo) >= v_k order by 2 asc loop
    v_mostrar := v_mostrar || r.g;
  end loop;
  select v_total - coalesce(sum(x.qtd), 0) into v_res from (
    select count(distinct ra.token_anonimo) qtd from respostas_anonimas ra
    where ra.campanha_id = p_campanha and ra.ghe_id = any(v_mostrar) group by ra.ghe_id) x;
  while v_res > 0 and v_res < v_k and array_length(v_mostrar, 1) > 0 loop
    v_res := v_res + (select count(distinct ra.token_anonimo) from respostas_anonimas ra
                      where ra.campanha_id = p_campanha and ra.ghe_id = v_mostrar[1]);
    v_mostrar := v_mostrar[2:];
  end loop;

  return query
  with item as (
    select ra.token_anonimo, ra.ghe_id, p.dimensao_id, d.pergunta_filtro,
           case when d.polaridade = 'POSITIVA'
                then 4 - (case when p.invertida then 4 - ra.valor_resposta else ra.valor_resposta end)
                else (case when p.invertida then 4 - ra.valor_resposta else ra.valor_resposta end) end::numeric as e
    from respostas_anonimas ra
    join perguntas p on p.id = ra.pergunta_id
    join questionarios_dimensoes d on d.id = p.dimensao_id
    where ra.campanha_id = p_campanha
  ), ind as (
    select token_anonimo, item.ghe_id, item.dimensao_id, bool_or(pergunta_filtro is not null) as condicional, avg(e) as e
    from item group by 1, 2, 3
  )
  select 'GHE'::text, ind.ghe_id, ind.dimensao_id, count(*)::int, round(avg(ind.e), 2)
  from ind where ind.ghe_id = any(v_mostrar) and not ind.condicional
  group by ind.ghe_id, ind.dimensao_id having count(*) >= v_k
  union all
  select 'GERAL'::text, null::uuid, ind.dimensao_id, count(*)::int, round(avg(ind.e), 2)
  from ind group by ind.dimensao_id having count(*) >= v_k;
end $$;

-- -----------------------------------------------------------------------------
-- 7. Ciclo de Eficácia no plano de ação
-- -----------------------------------------------------------------------------
alter table planos_acao add column if not exists dimensao_id uuid references questionarios_dimensoes(id);
alter table planos_acao add column if not exists linha_base numeric(4,2);
alter table planos_acao add column if not exists pulso_campanha_id uuid references campanhas_avaliacao(id) on delete set null;
alter table planos_acao add column if not exists resultado_afericao_media numeric(4,2);
alter table planos_acao add column if not exists eficacia text not null default 'PENDENTE'
  check (eficacia in ('PENDENTE', 'EFICAZ', 'PARCIAL', 'INEFICAZ'));
alter table planos_acao add column if not exists afericao_em date;

-- -----------------------------------------------------------------------------
-- 8. Dossiê do Auditor: link temporário de leitura para fiscal ou perito
-- -----------------------------------------------------------------------------
create table dossie_links (
  id          uuid primary key default gen_random_uuid(),
  tenant_id   uuid not null references tenants(id) on delete cascade,
  token_hash  bytea not null unique,
  destinatario text,
  expira_em   timestamptz not null,
  revogado    boolean not null default false,
  acessos     integer not null default 0,
  criado_por  uuid references users(id),
  created_at  timestamptz not null default now()
);
alter table dossie_links enable row level security;
create policy dossie_links_gestor on dossie_links for all to authenticated
  using ((select is_gestor_do_tenant(tenant_id))) with check ((select is_gestor_do_tenant(tenant_id)));
grant update (revogado) on dossie_links to authenticated;
grant select (id, tenant_id, destinatario, expira_em, revogado, acessos, criado_por, created_at) on dossie_links to authenticated;

create or replace function criar_link_dossie(p_tenant uuid, p_dias integer, p_destinatario text)
returns text language plpgsql security definer set search_path = sensus, extensions as $$
declare v_token text;
begin
  if not is_gestor_do_tenant(p_tenant) then raise exception 'Apenas o gestor da empresa gera o link'; end if;
  v_token := encode(extensions.gen_random_bytes(16), 'hex');
  insert into dossie_links (tenant_id, token_hash, destinatario, expira_em, criado_por)
  values (p_tenant, extensions.digest(v_token, 'sha256'), p_destinatario,
          now() + make_interval(days => least(greatest(coalesce(p_dias, 7), 1), 30)), auth.uid());
  return v_token;
end $$;

-- Retorna o dossiê consolidado. Só dados agregados e documentais: nunca respostas,
-- convites nem pedidos de acolhimento.
create or replace function abrir_dossie(p_token text)
returns jsonb language plpgsql security definer set search_path = sensus, extensions as $$
declare v_link dossie_links%rowtype; v_t tenants%rowtype; v jsonb;
begin
  select * into v_link from dossie_links where token_hash = extensions.digest(p_token, 'sha256');
  if not found or v_link.revogado or v_link.expira_em < now() then return null; end if;
  update dossie_links set acessos = acessos + 1 where id = v_link.id;
  insert into auditoria (tenant_id, usuario_id, tabela, registro_id, operacao, depois)
  values (v_link.tenant_id, null, 'dossie_links', v_link.id::text, 'ACESSO_DOSSIE', jsonb_build_object('destinatario', v_link.destinatario));
  select * into v_t from tenants where id = v_link.tenant_id;

  select jsonb_build_object(
    'gerado_em', now(),
    'expira_em', v_link.expira_em,
    'destinatario', v_link.destinatario,
    'empresa', jsonb_build_object('razao_social', v_t.razao_social, 'nome_fantasia', v_t.nome_fantasia, 'cnpj', v_t.cnpj,
                                  'cnae', v_t.cnae, 'grau_risco', v_t.grau_risco),
    'clinica', (select jsonb_build_object('razao_social', c.razao_social, 'cnpj', c.cnpj) from clinicas_parceiras c where c.id = v_t.clinica_parceira_id),
    'ghes', coalesce((select jsonb_agg(jsonb_build_object('nome', g.nome_setor, 'atividades', g.descricao_atividades,
                         'processos', g.descricao_processos_ambientes, 'medidas_existentes', g.medidas_prevencao_existentes,
                         'trabalhadores', g.total_colaboradores_ativos) order by g.nome_setor)
                      from ghes g where g.tenant_id = v_t.id and g.ativo), '[]'),
    'campanhas', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'titulo', c.titulo, 'tipo', c.tipo, 'inicio', c.data_inicio,
                         'fim', c.data_fim, 'status', c.status,
                         'respondentes', (select count(distinct r.token_anonimo) from respostas_anonimas r where r.campanha_id = c.id))
                         order by c.data_inicio desc)
                      from campanhas_avaliacao c where c.tenant_id = v_t.id), '[]'),
    'inventarios', coalesce((select jsonb_agg(jsonb_build_object('campanha_id', i.campanha_id, 'versao', i.versao, 'status', i.status,
                         'assinante', i.nome_assinante, 'crp', i.crp_assinatura, 'assinado_em', i.assinado_em,
                         'hash_documento', i.hash_documento, 'revisar_ate', i.revisar_ate, 'guardar_ate', i.guardar_ate,
                         'metodologia', i.metodologia, 'criterios', i.criterios_avaliacao, 'parecer', i.parecer_geral))
                      from inventarios_risco i where i.tenant_id = v_t.id and i.status <> 'EM_ANALISE_CLINICA'), '[]'),
    'riscos', coalesce((select jsonb_agg(jsonb_build_object('campanha_id', a.campanha_id, 'grupo', a.rotulo_grupo, 'escopo', a.escopo,
                         'fator', d.nome_dimensao, 'fator_mte', d.fator_guia_mte, 'n', a.n_respondentes, 'media', a.media_score,
                         'p', a.probabilidade, 's', a.severidade, 'nivel', a.nivel_risco, 'ajustado', a.ajustado_pelo_psicologo,
                         'justificativa', a.justificativa_ajuste, 'parecer', a.parecer_psicologo) order by a.probabilidade * a.severidade desc)
                      from avaliacoes_risco_consolidadas a join questionarios_dimensoes d on d.id = a.dimensao_id
                      join inventarios_risco i on i.campanha_id = a.campanha_id and i.status = 'VALIDADO_E_ASSINADO'
                      where a.tenant_id = v_t.id and d.tipo = 'FATOR_RISCO'), '[]'),
    'plano', coalesce((select jsonb_agg(jsonb_build_object('o_que', p.o_que_fazer, 'por_que', p.por_que, 'quem', p.quem_responsavel,
                         'quando', p.quando_prazo, 'como', p.como_executar, 'status', p.status, 'hierarquia', p.hierarquia,
                         'indicador', p.indicador_eficacia, 'eficacia', p.eficacia, 'linha_base', p.linha_base,
                         'resultado', p.resultado_afericao_media, 'afericao_em', p.afericao_em,
                         'evidencia', p.url_evidencia_storage is not null, 'concluido_em', p.concluido_em) order by p.quando_prazo)
                      from planos_acao p where p.tenant_id = v_t.id), '[]'),
    'participacao', coalesce((select jsonb_agg(jsonb_build_object('tipo', r.tipo, 'data', r.data_registro, 'descricao', r.descricao,
                         'participantes', r.qtd_participantes, 'evidencia', r.url_evidencia_storage is not null) order by r.data_registro desc)
                      from registros_participacao r where r.tenant_id = v_t.id), '[]'),
    'canal_escuta_ativo', v_t.plano_ativo,
    'trilha', coalesce((select jsonb_agg(jsonb_build_object('quando', x.criado_em, 'tabela', x.tabela, 'operacao', x.operacao) order by x.criado_em desc)
                      from (select criado_em, tabela, operacao from auditoria where tenant_id = v_t.id order by criado_em desc limit 60) x), '[]')
  ) into v;
  return v;
end $$;

-- -----------------------------------------------------------------------------
-- 9. Privilégios das novas funções
-- -----------------------------------------------------------------------------
revoke all on function abrir_questionario(text), registrar_respostas(text, boolean, jsonb), solicitar_acesso(text, text, text, text, text, text, text),
  aprovar_acesso(uuid, papel_usuario, uuid, uuid, text, uuid[]), recusar_acesso(uuid), criar_link_coleta(uuid, uuid, integer),
  criar_convites(uuid, uuid, text[], integer), resultado_pulso(uuid), criar_link_dossie(uuid, integer, text), abrir_dossie(text),
  is_lider_do_tenant(uuid), ghes_do_lider() from public, anon;
grant execute on function abrir_questionario(text), registrar_respostas(text, boolean, jsonb), abrir_dossie(text) to anon, authenticated;
grant execute on function solicitar_acesso(text, text, text, text, text, text, text), aprovar_acesso(uuid, papel_usuario, uuid, uuid, text, uuid[]),
  recusar_acesso(uuid), criar_link_coleta(uuid, uuid, integer), criar_convites(uuid, uuid, text[], integer), resultado_pulso(uuid),
  criar_link_dossie(uuid, integer, text), is_lider_do_tenant(uuid), ghes_do_lider() to authenticated;
grant select, insert, update, delete on acoes_lideranca, solicitacoes_acesso to authenticated;
revoke insert, update, delete on solicitacoes_acesso from authenticated;
grant all on acoes_lideranca, solicitacoes_acesso, dossie_links to service_role;
grant select (id, tenant_id, campanha_id, ghe_id, max_respostas, respostas_usadas, ativo, created_at, token) on links_coleta to authenticated;
