-- =============================================================================
-- Sensus | Gestão de Riscos Psicossociais (NR-1 / GRO / PGR)
-- Migração 0001: schema inicial, funções de apoio, RLS e storage
--
-- Princípios aplicados neste arquivo
--   1. Isolamento multiempresa por RLS em todas as tabelas de cliente.
--   2. Respostas brutas nunca são legíveis pelo perfil GESTOR_RH. O RH lê apenas
--      a tabela consolidada, que por construção só contém grupos com n >= k.
--   3. A resposta é gravada sem qualquer vínculo com o convite: token_anonimo é
--      gerado no momento do envio e não deriva do token de acesso.
--   4. Datas de resposta e de uso do convite são gravadas apenas com o dia, para
--      impedir a reidentificação por correlação de horário.
--   5. Solicitações de acolhimento são visíveis apenas ao perfil PSICOLOGO da
--      clínica parceira vinculada à empresa.
--   6. O inventário só pode ser baixado pelo RH após VALIDADO_E_ASSINADO; após a
--      assinatura, avaliações e inventário ficam travados (versão imutável).
--   7. Tudo fica no schema "sensus", para conviver com outros sistemas no mesmo
--      projeto Supabase (nomes como users e planos não colidem com o public).
--      No painel do Supabase: Settings > API > Exposed schemas, incluir "sensus".
-- =============================================================================

create schema if not exists sensus;
set search_path = sensus, extensions;

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

-- -----------------------------------------------------------------------------
-- 1. Tipos enumerados
-- -----------------------------------------------------------------------------
create type papel_usuario      as enum ('SUPER_ADMIN', 'PSICOLOGO', 'GESTOR_RH');
create type status_campanha    as enum ('RASCUNHO', 'EM_COLETA', 'COLETA_ENCERRADA',
                                        'EM_ANALISE_CLINICA', 'VALIDADO_E_ASSINADO', 'CANCELADA');
create type status_inventario  as enum ('EM_ANALISE_CLINICA', 'VALIDADO_E_ASSINADO', 'REVOGADO');
create type status_envio       as enum ('PENDENTE', 'ENVIADO', 'FALHOU', 'EXPIRADO');
create type nivel_risco        as enum ('BAIXO', 'MEDIO', 'ALTO', 'CRITICO');
create type tipo_dimensao      as enum ('FATOR_RISCO', 'INDICADOR_SAUDE');
create type hierarquia_medida  as enum ('ELIMINACAO', 'ORGANIZACIONAL', 'ADMINISTRATIVA', 'INDIVIDUAL');
create type tipo_participacao  as enum ('CONSULTA_PREVIA', 'COMUNICACAO_RESULTADOS', 'REUNIAO_CIPA',
                                        'GRUPO_FOCAL', 'ENTREVISTA_COLETIVA', 'TREINAMENTO', 'OUTRO');
create type escopo_resultado   as enum ('GHE', 'AGRUPADO', 'DEMAIS_SETORES', 'EMPRESA');
-- GHE: setor isolado (n >= k) | AGRUPADO: setor + subsetores pequenos | DEMAIS_SETORES: resíduo
-- agrupado no nível da empresa | EMPRESA: total geral
create type polaridade_dim     as enum ('NEGATIVA', 'POSITIVA'); -- NEGATIVA: escore alto = mais risco
create type status_plano_acao  as enum ('PENDENTE', 'EM_ANDAMENTO', 'CONCLUIDO');
create type status_acolhimento as enum ('NOVA', 'EM_TRIAGEM', 'AGENDADA', 'ATENDIDA', 'ENCAMINHADA', 'ENCERRADA');

-- -----------------------------------------------------------------------------
-- 2. Tabelas da plataforma (Super Admin)
-- -----------------------------------------------------------------------------
create table planos (
  id                    uuid primary key default gen_random_uuid(),
  nome                  text not null unique,
  descricao             text,
  preco_mensal          numeric(12,2) not null default 0 check (preco_mensal >= 0),
  preco_por_colaborador numeric(12,2) not null default 0 check (preco_por_colaborador >= 0),
  limite_colaboradores  integer check (limite_colaboradores is null or limite_colaboradores > 0),
  ativo                 boolean not null default true,
  created_at            timestamptz not null default now()
);

create table clinicas_parceiras (
  id                 uuid primary key default gen_random_uuid(),
  razao_social       text not null,
  nome_fantasia      text,
  cnpj               text not null unique check (cnpj ~ '^\d{14}$'),
  registro_crp_pj    text,                       -- inscrição da PJ no CRP, quando houver
  email_contato      text,
  telefone_contato   text,
  ativa              boolean not null default true,
  created_at         timestamptz not null default now()
);

create table tenants (
  id                    uuid primary key default gen_random_uuid(),
  razao_social          text not null,
  nome_fantasia         text,
  cnpj                  text not null unique check (cnpj ~ '^\d{14}$'),
  cnae                  text not null check (cnae ~ '^\d{7}$'),
  grau_risco            smallint not null check (grau_risco between 1 and 4), -- NR-4, Quadro I
  plano_id              uuid references planos(id),
  plano_ativo           boolean not null default true,
  clinica_parceira_id   uuid references clinicas_parceiras(id),
  k_minimo              smallint not null default 5 check (k_minimo >= 5), -- nunca abaixo de 5
  codigo_acolhimento    text not null unique default encode(extensions.gen_random_bytes(9), 'hex'),
  created_at            timestamptz not null default now()
);
comment on column tenants.k_minimo is 'Limite de anonimato por grupo. Pode ser elevado pela empresa, nunca reduzido abaixo de 5.';
comment on column tenants.codigo_acolhimento is 'Código público usado pelo colaborador para pedir acolhimento sem vínculo com a resposta.';

-- Parâmetros globais editáveis pelo Super Admin (ex.: faixas da matriz)
create table parametros_globais (
  chave       text primary key,
  valor       jsonb not null,
  descricao   text,
  updated_at  timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 3. Usuários (perfil de aplicação ligado a auth.users)
--    Colaborador respondente NÃO tem registro aqui: acessa por token.
-- -----------------------------------------------------------------------------
create table users (
  id            uuid primary key references auth.users(id) on delete cascade,
  tenant_id     uuid references tenants(id) on delete cascade,
  clinica_id    uuid references clinicas_parceiras(id) on delete cascade,
  role          papel_usuario not null,
  nome          text not null,
  email         text not null unique,
  crp_registro  text,  -- formato 12/34567
  ativo         boolean not null default true,
  created_at    timestamptz not null default now(),
  constraint users_vinculo_por_papel check (
       (role = 'SUPER_ADMIN' and tenant_id is null and clinica_id is null)
    or (role = 'GESTOR_RH'   and tenant_id is not null and clinica_id is null)
    or (role = 'PSICOLOGO'   and clinica_id is not null and tenant_id is null
                             and crp_registro ~ '^\d{2}/\d{3,6}$')
  )
);
create index users_tenant_idx  on users(tenant_id);
create index users_clinica_idx on users(clinica_id);

-- -----------------------------------------------------------------------------
-- 4. Estrutura da empresa: GHEs / setores (hierárquicos)
-- -----------------------------------------------------------------------------
create table ghes (
  id                          uuid primary key default gen_random_uuid(),
  tenant_id                   uuid not null references tenants(id) on delete cascade,
  ghe_pai_id                  uuid references ghes(id) on delete set null,
  nome_setor                  text not null,
  descricao_atividades        text,          -- NR-1 1.5.7.3.2 b
  descricao_processos_ambientes text,        -- NR-1 1.5.7.3.2 a
  medidas_prevencao_existentes  text,        -- medidas já implementadas
  total_colaboradores_ativos  integer not null default 0 check (total_colaboradores_ativos >= 0),
  ativo                       boolean not null default true,
  created_at                  timestamptz not null default now(),
  unique (tenant_id, nome_setor),
  check (ghe_pai_id is null or ghe_pai_id <> id)
);
create index ghes_tenant_idx on ghes(tenant_id);
create index ghes_pai_idx    on ghes(ghe_pai_id);
comment on column ghes.ghe_pai_id is 'Departamento superior. Usado para agrupar GHEs com menos de k respondentes.';

-- -----------------------------------------------------------------------------
-- 5. Instrumentos: dimensões e perguntas (parametrizados pelo Super Admin)
-- -----------------------------------------------------------------------------
create table instrumentos (
  codigo              text primary key,           -- ex.: 'SENSUS-FPT-v1'
  nome                text not null,
  versao              text not null,
  descricao           text,
  periodo_referencia  text not null,              -- ex.: 'últimos 6 meses'
  instrucoes          text,
  fontes              text[] not null default '{}',
  ativo               boolean not null default true
);

create table questionarios_dimensoes (
  id               uuid primary key default gen_random_uuid(),
  instrumento      text not null references instrumentos(codigo),
  codigo           text not null,                 -- ex.: 'EQ', 'ASS'
  nome_dimensao    text not null,
  descricao        text,
  polaridade       polaridade_dim not null default 'NEGATIVA',
  peso_severidade  smallint not null check (peso_severidade between 1 and 5),
  dimensao_critica boolean not null default false, -- ex.: assédio e violência geram alerta próprio
  tipo             tipo_dimensao not null default 'FATOR_RISCO',
  fator_guia_mte   text,           -- fator correspondente do Guia MTE (2025), quando houver
  consequencias    text[] not null default '{}', -- agravos possíveis (ex.: transtorno mental, DORT)
  fundamentacao    text,           -- justificativa da severidade-base e referências
  rotulos_escala   text[] not null default array['Nunca','Raramente','Às vezes','Frequentemente','Sempre'],
  periodo_referencia text,         -- sobrescreve o do instrumento (ex.: assédio: 12 meses)
  pergunta_filtro  text,           -- dimensão condicional (ex.: só para quem trabalha remoto/isolado)
  ordem            smallint not null default 0,
  ativo            boolean not null default true,
  unique (instrumento, codigo)
);
comment on column questionarios_dimensoes.polaridade is 'POSITIVA = fator de proteção (ex.: Apoio Social); o motor converte para exposição.';

create table perguntas (
  id              uuid primary key default gen_random_uuid(),
  dimensao_id     uuid not null references questionarios_dimensoes(id) on delete cascade,
  ordem           smallint not null default 0,
  texto_pergunta  text not null,
  escala_likert   smallint not null default 4 check (escala_likert = 4), -- 0 a 4
  codigo          text,
  invertida       boolean not null default false,
  ativa           boolean not null default true
);
create index perguntas_dimensao_idx on perguntas(dimensao_id);

-- Biblioteca de medidas de prevenção por dimensão (base para o 5W2H).
-- Segue a hierarquia da NR-1 (1.5.5.1.2): eliminação, medidas coletivas/organizacionais,
-- administrativas e, por último, individuais.
create table biblioteca_medidas (
  id              uuid primary key default gen_random_uuid(),
  dimensao_id     uuid not null references questionarios_dimensoes(id) on delete cascade,
  hierarquia      hierarquia_medida not null,
  titulo          text not null,
  descricao       text not null,
  indicador_eficacia text,        -- como aferir (NR-1 1.5.5.3)
  ordem           smallint not null default 0
);
create index medidas_dimensao_idx on biblioteca_medidas(dimensao_id);

-- -----------------------------------------------------------------------------
-- 6. Campanhas e convites
-- -----------------------------------------------------------------------------
create table campanhas_avaliacao (
  id               uuid primary key default gen_random_uuid(),
  tenant_id        uuid not null references tenants(id) on delete cascade,
  titulo           text not null,
  instrumento_base text not null references instrumentos(codigo),
  data_inicio      date not null,
  data_fim         date not null,
  status           status_campanha not null default 'RASCUNHO',
  versao_termo     text not null default 'v1',     -- versão do termo LGPD exibido
  created_by       uuid references users(id),
  created_at       timestamptz not null default now(),
  check (data_fim >= data_inicio)
);
create index campanhas_tenant_idx on campanhas_avaliacao(tenant_id, status);

-- Convite individual (e-mail/WhatsApp). O token puro só existe no link enviado;
-- aqui fica apenas o SHA-256. Ao responder, o hash é apagado e o convite marcado
-- como utilizado (só a data), sem nenhum vínculo com respostas_anonimas.
create table convites_disparo (
  id                  uuid primary key default gen_random_uuid(),
  tenant_id           uuid not null references tenants(id) on delete cascade,
  campanha_id         uuid not null references campanhas_avaliacao(id) on delete cascade,
  ghe_id              uuid not null references ghes(id),
  email_ou_telefone   text not null,
  status_envio        status_envio not null default 'PENDENTE',
  enviado_em          timestamptz,
  token_acesso_hash   bytea unique,                -- null após o uso
  utilizado_em        date,                        -- só o dia
  expira_em           date not null,
  created_at          timestamptz not null default now()
);
create index convites_campanha_idx on convites_disparo(campanha_id, ghe_id);

-- Link coletivo por GHE (QR Code afixado no setor). Aceita várias respostas,
-- sem identificação; o limite evita inflar o grupo além do quadro ativo.
create table links_coleta (
  id                uuid primary key default gen_random_uuid(),
  tenant_id         uuid not null references tenants(id) on delete cascade,
  campanha_id       uuid not null references campanhas_avaliacao(id) on delete cascade,
  ghe_id            uuid not null references ghes(id),
  token_hash        bytea not null unique,
  max_respostas     integer not null check (max_respostas > 0),
  respostas_usadas  integer not null default 0,
  ativo             boolean not null default true,
  created_at        timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 7. Respostas anônimas (sem convite, sem usuário, sem horário)
-- -----------------------------------------------------------------------------
create table respostas_anonimas (
  id              bigint generated always as identity primary key,
  tenant_id       uuid not null references tenants(id) on delete cascade,
  campanha_id     uuid not null references campanhas_avaliacao(id) on delete cascade,
  ghe_id          uuid not null references ghes(id),
  token_anonimo   uuid not null,                   -- agrupa os itens de um mesmo respondente
  pergunta_id     uuid not null references perguntas(id),
  valor_resposta  smallint not null check (valor_resposta between 0 and 4),
  created_at      date not null default current_date, -- só o dia, por desenho
  unique (token_anonimo, pergunta_id)
);
create index respostas_campanha_ghe_idx on respostas_anonimas(campanha_id, ghe_id);
comment on table respostas_anonimas is 'Nunca exposta ao GESTOR_RH. Leitura apenas por PSICOLOGO da clínica vinculada e pelo motor (service role).';

-- Registro de aceite do termo LGPD, também sem identidade.
create table consentimentos_anonimos (
  id            bigint generated always as identity primary key,
  campanha_id   uuid not null references campanhas_avaliacao(id) on delete cascade,
  token_anonimo uuid not null unique,
  versao_termo  text not null,
  aceito_em     date not null default current_date
);

-- -----------------------------------------------------------------------------
-- 8. Avaliação consolidada (saída do motor + análise clínica)
-- -----------------------------------------------------------------------------
create table avaliacoes_risco_consolidadas (
  id                      uuid primary key default gen_random_uuid(),
  tenant_id               uuid not null references tenants(id) on delete cascade,
  campanha_id             uuid not null references campanhas_avaliacao(id) on delete cascade,
  escopo                  escopo_resultado not null,
  ghe_id                  uuid references ghes(id),       -- null em EMPRESA e DEMAIS_SETORES
  ghes_incluidos          uuid[] not null default '{}',   -- GHEs agregados neste resultado
  rotulo_grupo            text not null,
  dimensao_id             uuid not null references questionarios_dimensoes(id),
  n_respondentes          integer not null,
  media_score             numeric(4,2) not null check (media_score between 0 and 4),
  prevalencia_alta        numeric(5,2) not null check (prevalencia_alta between 0 and 100),
  probabilidade_calculada smallint not null check (probabilidade_calculada between 1 and 5),
  severidade_calculada    smallint not null check (severidade_calculada between 1 and 5),
  probabilidade           smallint not null check (probabilidade between 1 and 5),
  severidade              smallint not null check (severidade between 1 and 5),
  nivel_risco_calculado   nivel_risco not null,
  nivel_risco             nivel_risco not null,
  alertas                 text[] not null default '{}',
  ajustado_pelo_psicologo boolean generated always as
                            (probabilidade <> probabilidade_calculada or severidade <> severidade_calculada) stored,
  justificativa_ajuste    text,
  parecer_psicologo       text,
  psicologo_id            uuid references users(id),
  revisado_em             timestamptz,
  created_at              timestamptz not null default now(),
  check ((escopo in ('EMPRESA', 'DEMAIS_SETORES')) = (ghe_id is null)),
  check (not (probabilidade <> probabilidade_calculada or severidade <> severidade_calculada)
         or length(coalesce(justificativa_ajuste, '')) >= 20)
);
create unique index avaliacoes_unq on avaliacoes_risco_consolidadas
  (campanha_id, escopo, coalesce(ghe_id, '00000000-0000-0000-0000-000000000000'::uuid), dimensao_id);
create index avaliacoes_tenant_idx on avaliacoes_risco_consolidadas(tenant_id, campanha_id);

-- Inventário de Riscos Psicossociais (documento do PGR)
create table inventarios_risco (
  id                   uuid primary key default gen_random_uuid(),
  tenant_id            uuid not null references tenants(id) on delete cascade,
  campanha_id          uuid not null unique references campanhas_avaliacao(id) on delete cascade,
  versao               integer not null default 1,
  status               status_inventario not null default 'EM_ANALISE_CLINICA',
  parecer_geral        text,
  metodologia          text,          -- métodos usados (questionário, grupos, entrevistas, observação, AEP)
  criterios_avaliacao  text,          -- NR-1 1.5.7.3.2: critérios de avaliação e tomada de decisão
  revisar_ate          date,          -- revisão no máximo a cada 2 anos (NR-1 1.5.4.4.6)
  guardar_ate          date,          -- guarda mínima de 20 anos
  psicologo_id         uuid references users(id),
  crp_assinatura       text,
  nome_assinante       text,
  hash_documento       text,          -- SHA-256 do PDF assinado
  storage_path_pdf     text,          -- sensus-inventarios/{tenant_id}/{campanha_id}/v{versao}.pdf
  assinado_em          timestamptz,
  revogado_em          timestamptz,
  motivo_revogacao     text,
  created_at           timestamptz not null default now(),
  check (status <> 'VALIDADO_E_ASSINADO'
         or (psicologo_id is not null and crp_assinatura is not null
             and hash_documento is not null and storage_path_pdf is not null and assinado_em is not null))
);

-- -----------------------------------------------------------------------------
-- 9. Plano de ação (5W2H)
-- -----------------------------------------------------------------------------
create table planos_acao (
  id                      uuid primary key default gen_random_uuid(),
  tenant_id               uuid not null references tenants(id) on delete cascade,
  avaliacao_risco_id      uuid not null references avaliacoes_risco_consolidadas(id) on delete cascade,
  o_que_fazer             text not null,   -- What
  por_que                 text not null,   -- Why
  onde                    text,            -- Where
  quem_responsavel        text not null,   -- Who
  quando_prazo            date not null,   -- When
  como_executar           text not null,   -- How
  quanto_custa            numeric(12,2),   -- How much
  medida_id               uuid references biblioteca_medidas(id),
  hierarquia              hierarquia_medida,
  indicador_eficacia      text,            -- forma de aferição (NR-1 1.5.5.3)
  resultado_afericao      text,
  status                  status_plano_acao not null default 'PENDENTE',
  url_evidencia_storage   text,            -- sensus-evidencias/{tenant_id}/{plano_id}/arquivo
  concluido_em            date,
  created_by              uuid references users(id),
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now(),
  check (status <> 'CONCLUIDO' or concluido_em is not null)
);
create index planos_acao_tenant_idx on planos_acao(tenant_id, status);

-- -----------------------------------------------------------------------------
-- 10. Canal de escuta / acolhimento (somente PSICOLOGO)
-- -----------------------------------------------------------------------------
create table solicitacoes_acolhimento (
  id                      uuid primary key default gen_random_uuid(),
  tenant_id               uuid not null references tenants(id) on delete cascade,
  nome_colaborador        text not null,
  contato                 text not null,
  motivo_breve            text check (length(motivo_breve) <= 500),
  status_atendimento      status_acolhimento not null default 'NOVA',
  psicologo_atribuido_id  uuid references users(id),
  anotacoes_clinicas      text,         -- registro documental (Res. CFP 01/2009)
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);
create index acolhimento_tenant_idx on solicitacoes_acolhimento(tenant_id, status_atendimento);

-- Participação e comunicação aos trabalhadores (NR-1 1.5.3.3 e 1.5.7.2)
create table registros_participacao (
  id                 uuid primary key default gen_random_uuid(),
  tenant_id          uuid not null references tenants(id) on delete cascade,
  campanha_id        uuid references campanhas_avaliacao(id) on delete set null,
  ghe_id             uuid references ghes(id) on delete set null,
  tipo               tipo_participacao not null,
  data_registro      date not null,
  descricao          text not null,
  qtd_participantes  integer check (qtd_participantes is null or qtd_participantes >= 0),
  url_evidencia_storage text,
  created_by         uuid references users(id),
  created_at         timestamptz not null default now()
);
create index participacao_tenant_idx on registros_participacao(tenant_id, data_registro desc);

-- -----------------------------------------------------------------------------
-- 11. Trilha de auditoria (append-only)
-- -----------------------------------------------------------------------------
create table auditoria (
  id          bigint generated always as identity primary key,
  tenant_id   uuid,
  usuario_id  uuid,
  tabela      text not null,
  registro_id text,
  operacao    text not null,
  antes       jsonb,
  depois      jsonb,
  criado_em   timestamptz not null default now()
);
create index auditoria_tenant_idx on auditoria(tenant_id, criado_em desc);

-- =============================================================================
-- 12. Funções de apoio às políticas (SECURITY DEFINER, search_path fixo)
-- =============================================================================
create or replace function app_role() returns papel_usuario
language sql stable security definer set search_path = sensus, extensions as $$
  select role from users where id = auth.uid() and ativo
$$;

create or replace function app_tenant_id() returns uuid
language sql stable security definer set search_path = sensus, extensions as $$
  select tenant_id from users where id = auth.uid() and ativo
$$;

create or replace function app_clinica_id() returns uuid
language sql stable security definer set search_path = sensus, extensions as $$
  select clinica_id from users where id = auth.uid() and ativo
$$;

create or replace function is_super_admin() returns boolean
language sql stable security definer set search_path = sensus, extensions as $$
  select coalesce((select role = 'SUPER_ADMIN' from users where id = auth.uid() and ativo), false)
$$;

-- Gestor RH ativo da empresa informada
create or replace function is_gestor_do_tenant(p_tenant uuid) returns boolean
language sql stable security definer set search_path = sensus, extensions as $$
  select exists (select 1 from users
                 where id = auth.uid() and ativo and role = 'GESTOR_RH' and tenant_id = p_tenant)
$$;

-- Psicólogo ativo da clínica parceira vinculada à empresa informada
create or replace function is_psicologo_do_tenant(p_tenant uuid) returns boolean
language sql stable security definer set search_path = sensus, extensions as $$
  select exists (select 1 from users u join tenants t on t.clinica_parceira_id = u.clinica_id
                 where u.id = auth.uid() and u.ativo and u.role = 'PSICOLOGO' and t.id = p_tenant)
$$;

-- Qualquer usuário autenticado com acesso legítimo aos dados da empresa
create or replace function tem_acesso_tenant(p_tenant uuid) returns boolean
language sql stable security definer set search_path = sensus, extensions as $$
  select is_super_admin() or is_gestor_do_tenant(p_tenant) or is_psicologo_do_tenant(p_tenant)
$$;

create or replace function campanha_travada(p_campanha uuid) returns boolean
language sql stable security definer set search_path = sensus, extensions as $$
  select exists (select 1 from inventarios_risco
                 where campanha_id = p_campanha and status = 'VALIDADO_E_ASSINADO')
$$;

-- =============================================================================
-- 13. Gatilhos de integridade
-- =============================================================================

-- 13.1 Impede escalada de privilégio: só Super Admin muda papel e vínculos
create or replace function trg_users_protege_papel() returns trigger
language plpgsql security definer set search_path = sensus, extensions as $$
begin
  if (new.role, new.tenant_id, new.clinica_id, new.email, new.ativo, new.crp_registro)
     is distinct from (old.role, old.tenant_id, old.clinica_id, old.email, old.ativo, old.crp_registro)
     and not is_super_admin() and auth.uid() is not null then
    raise exception 'Somente o Super Admin altera papel, vínculo, e-mail, CRP ou situação do usuário';
  end if;
  return new;
end $$;
create trigger users_protege_papel before update on users
  for each row execute function trg_users_protege_papel();

-- 13.2 GHE pai deve ser da mesma empresa e sem ciclo
create or replace function trg_ghes_valida_pai() returns trigger
language plpgsql set search_path = sensus, extensions as $$
declare v_tenant uuid; v_ciclo boolean;
begin
  if new.ghe_pai_id is null then return new; end if;
  select tenant_id into v_tenant from ghes where id = new.ghe_pai_id;
  if v_tenant is distinct from new.tenant_id then
    raise exception 'O GHE superior deve pertencer à mesma empresa';
  end if;
  with recursive cadeia(id) as (
    select new.ghe_pai_id
    union all
    select g.ghe_pai_id from ghes g join cadeia c on g.id = c.id where g.ghe_pai_id is not null
  ) select exists (select 1 from cadeia where id = new.id) into v_ciclo;
  if v_ciclo then raise exception 'Hierarquia de GHE com ciclo'; end if;
  return new;
end $$;
create trigger ghes_valida_pai before insert or update of ghe_pai_id on ghes
  for each row execute function trg_ghes_valida_pai();

-- 13.3 k-anonimato garantido no banco (defesa em profundidade): nenhum resultado
--      consolidado é gravado com menos de k respondentes.
create or replace function trg_avaliacao_valida_k() returns trigger
language plpgsql set search_path = sensus, extensions as $$
declare v_k smallint;
begin
  select k_minimo into v_k from tenants where id = new.tenant_id;
  if new.n_respondentes < greatest(coalesce(v_k, 5), 5) then
    raise exception 'Resultado com % respondentes viola o limite de anonimato (k = %)',
      new.n_respondentes, greatest(coalesce(v_k, 5), 5);
  end if;
  if not exists (select 1 from campanhas_avaliacao where id = new.campanha_id and tenant_id = new.tenant_id) then
    raise exception 'Campanha não pertence à empresa informada';
  end if;
  return new;
end $$;
create trigger avaliacao_valida_k before insert or update on avaliacoes_risco_consolidadas
  for each row execute function trg_avaliacao_valida_k();

-- 13.4 Após a assinatura, avaliações da campanha ficam imutáveis
create or replace function trg_avaliacao_trava() returns trigger
language plpgsql set search_path = sensus, extensions as $$
begin
  if campanha_travada(coalesce(new.campanha_id, old.campanha_id)) then
    raise exception 'Inventário assinado: avaliações desta campanha não podem ser alteradas. Revogue e gere nova versão.';
  end if;
  return coalesce(new, old);
end $$;
create trigger avaliacao_trava before update or delete on avaliacoes_risco_consolidadas
  for each row execute function trg_avaliacao_trava();

-- 13.5 Inventário assinado só pode ser revogado (pelo Super Admin ou pelo próprio signatário)
create or replace function trg_inventario_trava() returns trigger
language plpgsql security definer set search_path = sensus, extensions as $$
begin
  if old.status = 'VALIDADO_E_ASSINADO' then
    if new.status <> 'REVOGADO'
       or (new.hash_documento, new.storage_path_pdf, new.crp_assinatura, new.assinado_em, new.versao)
          is distinct from (old.hash_documento, old.storage_path_pdf, old.crp_assinatura, old.assinado_em, old.versao) then
      raise exception 'Inventário assinado é imutável; apenas a revogação é permitida';
    end if;
    if not (is_super_admin() or auth.uid() = old.psicologo_id) then
      raise exception 'Revogação restrita ao Super Admin ou ao psicólogo signatário';
    end if;
    new.revogado_em := now();
  elsif old.status = 'REVOGADO' then
    raise exception 'Inventário revogado não pode ser alterado; gere nova versão';
  end if;
  return new;
end $$;
create trigger inventario_trava before update on inventarios_risco
  for each row execute function trg_inventario_trava();

-- 13.6 updated_at
create or replace function trg_set_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at := now(); return new; end $$;
create trigger planos_acao_updated before update on planos_acao
  for each row execute function trg_set_updated_at();
create trigger acolhimento_updated before update on solicitacoes_acolhimento
  for each row execute function trg_set_updated_at();

-- 13.7 Auditoria genérica (não registra respostas nem acolhimento, por sigilo)
create or replace function trg_auditoria() returns trigger
language plpgsql security definer set search_path = sensus, extensions as $$
declare v_tenant uuid; v_id text;
begin
  v_tenant := coalesce((to_jsonb(new)->>'tenant_id')::uuid, (to_jsonb(old)->>'tenant_id')::uuid);
  v_id     := coalesce(to_jsonb(new)->>'id', to_jsonb(old)->>'id');
  insert into auditoria(tenant_id, usuario_id, tabela, registro_id, operacao, antes, depois)
  values (v_tenant, auth.uid(), tg_table_name, v_id, tg_op,
          case when tg_op <> 'INSERT' then to_jsonb(old) end,
          case when tg_op <> 'DELETE' then to_jsonb(new) end);
  return coalesce(new, old);
end $$;
create trigger aud_avaliacoes after insert or update or delete on avaliacoes_risco_consolidadas
  for each row execute function trg_auditoria();
create trigger aud_inventarios after insert or update or delete on inventarios_risco
  for each row execute function trg_auditoria();
create trigger aud_planos after insert or update or delete on planos_acao
  for each row execute function trg_auditoria();
create trigger aud_campanhas after insert or update or delete on campanhas_avaliacao
  for each row execute function trg_auditoria();
create trigger aud_users after insert or update or delete on users
  for each row execute function trg_auditoria();

-- =============================================================================
-- 14. Funções de negócio chamadas pelo app (RPC)
-- =============================================================================

-- 14.1 Abre o questionário a partir do token (anon). Não consome o token.
create or replace function abrir_questionario(p_token text)
returns table (campanha_id uuid, titulo text, instrumento text, versao_termo text,
               empresa text, setor text, codigo_acolhimento text)
language plpgsql stable security definer set search_path = sensus, extensions as $$
declare v_hash bytea := extensions.digest(p_token, 'sha256');
begin
  return query
  select c.id, c.titulo, c.instrumento_base, c.versao_termo,
         coalesce(t.nome_fantasia, t.razao_social), g.nome_setor, t.codigo_acolhimento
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

-- 14.2 Registra respostas (anon). Consome o token e grava sem vínculo com o convite.
--      p_respostas: [{"pergunta_id": "...", "valor": 0..4}, ...]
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
    -- invalida o token: apaga o hash e guarda só o dia
    update convites_disparo set token_acesso_hash = null, utilizado_em = current_date
     where id = v_convite.id;
  else
    select * into v_link from links_coleta where token_hash = v_hash and ativo for update;
    if not found then raise exception 'Link inválido ou já utilizado'; end if;
    if v_link.respostas_usadas >= v_link.max_respostas then
      raise exception 'Limite de respostas deste link atingido';
    end if;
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
  join questionarios_dimensoes d on d.id = p.dimensao_id and d.instrumento = v_camp.instrumento_base;
  get diagnostics v_qtd = row_count;
  if v_qtd = 0 then raise exception 'Nenhuma resposta válida enviada'; end if;

  insert into consentimentos_anonimos (campanha_id, token_anonimo, versao_termo)
  values (v_camp.id, v_anon, v_camp.versao_termo);
end $$;

-- 14.3 Pedido de acolhimento (anon). Usa o código da empresa, nunca o token da pesquisa.
create or replace function solicitar_acolhimento(p_codigo text, p_nome text, p_contato text, p_motivo text)
returns void
language plpgsql security definer set search_path = sensus, extensions as $$
declare v_tenant uuid;
begin
  select id into v_tenant from tenants where codigo_acolhimento = p_codigo and plano_ativo;
  if v_tenant is null then raise exception 'Código inválido'; end if;
  if length(trim(coalesce(p_nome, ''))) < 2 or length(trim(coalesce(p_contato, ''))) < 5 then
    raise exception 'Informe nome e um contato válido';
  end if;
  insert into solicitacoes_acolhimento (tenant_id, nome_colaborador, contato, motivo_breve)
  values (v_tenant, trim(p_nome), trim(p_contato), left(p_motivo, 500));
end $$;

-- 14.4 Adesão por GHE (contagens, sem conteúdo de resposta). Disponível ao RH.
create or replace function adesao_campanha(p_campanha uuid)
returns table (ghe_id uuid, nome_setor text, colaboradores_ativos integer,
               convites_enviados bigint, respondentes bigint, adesao_pct numeric)
language plpgsql stable security definer set search_path = sensus, extensions as $$
declare v_tenant uuid;
begin
  select tenant_id into v_tenant from campanhas_avaliacao where id = p_campanha;
  if v_tenant is null or not tem_acesso_tenant(v_tenant) then
    raise exception 'Sem acesso a esta campanha';
  end if;
  return query
  select g.id, g.nome_setor, g.total_colaboradores_ativos,
         (select count(*) from convites_disparo c where c.campanha_id = p_campanha and c.ghe_id = g.id
            and c.status_envio = 'ENVIADO'),
         (select count(distinct r.token_anonimo) from respostas_anonimas r
            where r.campanha_id = p_campanha and r.ghe_id = g.id),
         round(100.0 * (select count(distinct r.token_anonimo) from respostas_anonimas r
                        where r.campanha_id = p_campanha and r.ghe_id = g.id)
               / nullif(g.total_colaboradores_ativos, 0), 1)
  from ghes g where g.tenant_id = v_tenant and g.ativo
  order by g.nome_setor;
end $$;

-- 14.5 Assinatura do inventário pelo psicólogo (workflow clínico)
create or replace function assinar_inventario(p_inventario uuid, p_hash_documento text, p_storage_path text)
returns void
language plpgsql security definer set search_path = sensus, extensions as $$
declare v_inv inventarios_risco%rowtype; v_user users%rowtype;
begin
  select * into v_user from users where id = auth.uid() and ativo;
  if v_user.role is distinct from 'PSICOLOGO' or v_user.crp_registro is null then
    raise exception 'Apenas psicólogo com CRP cadastrado pode assinar';
  end if;
  select * into v_inv from inventarios_risco where id = p_inventario for update;
  if not found or not is_psicologo_do_tenant(v_inv.tenant_id) then
    raise exception 'Inventário não encontrado ou sem vínculo com sua clínica';
  end if;
  if v_inv.status <> 'EM_ANALISE_CLINICA' then
    raise exception 'Somente inventários em análise clínica podem ser assinados';
  end if;
  if exists (select 1 from avaliacoes_risco_consolidadas
             where campanha_id = v_inv.campanha_id and revisado_em is null) then
    raise exception 'Há avaliações ainda não revisadas pelo psicólogo';
  end if;
  if p_hash_documento !~ '^[0-9a-f]{64}$' then raise exception 'Hash SHA-256 inválido'; end if;
  if p_storage_path not like v_inv.tenant_id::text || '/' || v_inv.campanha_id::text || '/%' then
    raise exception 'Caminho do PDF fora da pasta da campanha';
  end if;

  update inventarios_risco set
    status = 'VALIDADO_E_ASSINADO', psicologo_id = v_user.id, crp_assinatura = v_user.crp_registro,
    nome_assinante = v_user.nome, hash_documento = p_hash_documento,
    storage_path_pdf = p_storage_path, assinado_em = now(),
    revisar_ate = coalesce(revisar_ate, (current_date + interval '2 years')::date),
    guardar_ate = (current_date + interval '20 years')::date
  where id = p_inventario;

  update campanhas_avaliacao set status = 'VALIDADO_E_ASSINADO' where id = v_inv.campanha_id;
end $$;

-- =============================================================================
-- 15. Row Level Security
-- =============================================================================
alter table planos                        enable row level security;
alter table clinicas_parceiras            enable row level security;
alter table tenants                       enable row level security;
alter table parametros_globais            enable row level security;
alter table users                         enable row level security;
alter table ghes                          enable row level security;
alter table questionarios_dimensoes       enable row level security;
alter table perguntas                     enable row level security;
alter table campanhas_avaliacao           enable row level security;
alter table convites_disparo              enable row level security;
alter table links_coleta                  enable row level security;
alter table respostas_anonimas            enable row level security;
alter table consentimentos_anonimos       enable row level security;
alter table avaliacoes_risco_consolidadas enable row level security;
alter table inventarios_risco             enable row level security;
alter table planos_acao                   enable row level security;
alter table solicitacoes_acolhimento      enable row level security;
alter table auditoria                     enable row level security;
alter table instrumentos                  enable row level security;
alter table biblioteca_medidas            enable row level security;
alter table registros_participacao        enable row level security;

-- Planos, parâmetros e instrumentos: leitura autenticada, escrita só Super Admin
create policy planos_leitura   on planos for select to authenticated using (true);
create policy planos_admin     on planos for all    to authenticated
  using ((select is_super_admin())) with check ((select is_super_admin()));

create policy parametros_leitura on parametros_globais for select to authenticated using (true);
create policy parametros_admin   on parametros_globais for all to authenticated
  using ((select is_super_admin())) with check ((select is_super_admin()));

create policy dimensoes_leitura on questionarios_dimensoes for select to anon, authenticated using (ativo);
create policy dimensoes_admin   on questionarios_dimensoes for all to authenticated
  using ((select is_super_admin())) with check ((select is_super_admin()));
create policy perguntas_leitura on perguntas for select to anon, authenticated using (ativa);
create policy perguntas_admin   on perguntas for all to authenticated
  using ((select is_super_admin())) with check ((select is_super_admin()));

create policy instrumentos_leitura on instrumentos for select to anon, authenticated using (ativo);
create policy instrumentos_admin   on instrumentos for all to authenticated
  using ((select is_super_admin())) with check ((select is_super_admin()));
create policy medidas_leitura on biblioteca_medidas for select to authenticated using (true);
create policy medidas_admin   on biblioteca_medidas for all to authenticated
  using ((select is_super_admin())) with check ((select is_super_admin()));

create policy participacao_leitura on registros_participacao for select to authenticated
  using ((select tem_acesso_tenant(tenant_id)));
create policy participacao_gestor on registros_participacao for all to authenticated
  using ((select is_gestor_do_tenant(tenant_id))) with check ((select is_gestor_do_tenant(tenant_id)));

-- Clínicas: Super Admin gerencia; psicólogo vê a sua; gestor vê a clínica da empresa
create policy clinicas_leitura on clinicas_parceiras for select to authenticated using (
  (select is_super_admin())
  or id = (select app_clinica_id())
  or id = (select clinica_parceira_id from tenants where id = (select app_tenant_id()))
);
create policy clinicas_admin on clinicas_parceiras for all to authenticated
  using ((select is_super_admin())) with check ((select is_super_admin()));

-- Empresas clientes
create policy tenants_leitura on tenants for select to authenticated using (
  (select is_super_admin())
  or id = (select app_tenant_id())
  or clinica_parceira_id = (select app_clinica_id())
);
create policy tenants_admin on tenants for all to authenticated
  using ((select is_super_admin())) with check ((select is_super_admin()));

-- Usuários: cada um vê a si; gestor vê colegas da empresa; psicólogo vê colegas da clínica
create policy users_leitura on users for select to authenticated using (
  id = auth.uid()
  or (select is_super_admin())
  or (tenant_id is not null and tenant_id = (select app_tenant_id()))
  or (clinica_id is not null and clinica_id = (select app_clinica_id()))
);
create policy users_proprio_update on users for update to authenticated
  using (id = auth.uid() or (select is_super_admin()))
  with check (id = auth.uid() or (select is_super_admin()));
create policy users_admin_insert on users for insert to authenticated
  with check ((select is_super_admin()));
create policy users_admin_delete on users for delete to authenticated
  using ((select is_super_admin()));

-- GHEs: gestor gerencia os da sua empresa; psicólogo e admin leem
create policy ghes_leitura on ghes for select to authenticated using ((select tem_acesso_tenant(tenant_id)));
create policy ghes_gestor  on ghes for all to authenticated
  using ((select is_gestor_do_tenant(tenant_id))) with check ((select is_gestor_do_tenant(tenant_id)));

-- Campanhas: gestor cria e conduz; psicólogo lê e muda status (análise clínica)
create policy campanhas_leitura on campanhas_avaliacao for select to authenticated
  using ((select tem_acesso_tenant(tenant_id)));
create policy campanhas_gestor_ins on campanhas_avaliacao for insert to authenticated
  with check ((select is_gestor_do_tenant(tenant_id)) and status in ('RASCUNHO', 'EM_COLETA'));
create policy campanhas_gestor_upd on campanhas_avaliacao for update to authenticated
  using ((select is_gestor_do_tenant(tenant_id)) and status in ('RASCUNHO', 'EM_COLETA', 'COLETA_ENCERRADA'))
  with check ((select is_gestor_do_tenant(tenant_id))
              and status in ('RASCUNHO', 'EM_COLETA', 'COLETA_ENCERRADA', 'EM_ANALISE_CLINICA', 'CANCELADA'));
create policy campanhas_psicologo_upd on campanhas_avaliacao for update to authenticated
  using ((select is_psicologo_do_tenant(tenant_id)) and status in ('COLETA_ENCERRADA', 'EM_ANALISE_CLINICA'))
  with check ((select is_psicologo_do_tenant(tenant_id)) and status in ('COLETA_ENCERRADA', 'EM_ANALISE_CLINICA'));

-- Convites: gestor cria e acompanha envio. Colunas de uso e hash não são legíveis
-- (privilégio de coluna abaixo), para o RH não saber quem respondeu.
create policy convites_gestor on convites_disparo for all to authenticated
  using ((select is_gestor_do_tenant(tenant_id))) with check ((select is_gestor_do_tenant(tenant_id)));

create policy links_gestor on links_coleta for all to authenticated
  using ((select is_gestor_do_tenant(tenant_id))) with check ((select is_gestor_do_tenant(tenant_id)));

-- Respostas brutas: apenas o psicólogo da clínica vinculada (leitura). Nenhum perfil
-- grava diretamente: a gravação ocorre só via registrar_respostas().
create policy respostas_psicologo on respostas_anonimas for select to authenticated
  using ((select is_psicologo_do_tenant(tenant_id)));

-- Consentimentos: sem política de leitura para perfis (contagem via service role)

-- Avaliações consolidadas: RH lê; psicólogo lê e revisa. Inserção pelo motor (service role).
create policy avaliacoes_leitura on avaliacoes_risco_consolidadas for select to authenticated
  using ((select tem_acesso_tenant(tenant_id)));
create policy avaliacoes_psicologo_upd on avaliacoes_risco_consolidadas for update to authenticated
  using ((select is_psicologo_do_tenant(tenant_id)))
  with check ((select is_psicologo_do_tenant(tenant_id)));

-- Inventário: RH só enxerga após assinatura; psicólogo gerencia; admin lê
create policy inventario_rh on inventarios_risco for select to authenticated using (
  ((select is_gestor_do_tenant(tenant_id)) and status = 'VALIDADO_E_ASSINADO')
  or (select is_psicologo_do_tenant(tenant_id))
  or (select is_super_admin())
);
create policy inventario_psicologo_ins on inventarios_risco for insert to authenticated
  with check ((select is_psicologo_do_tenant(tenant_id)) and status = 'EM_ANALISE_CLINICA');
create policy inventario_psicologo_upd on inventarios_risco for update to authenticated
  using ((select is_psicologo_do_tenant(tenant_id)) or (select is_super_admin()))
  with check ((select is_psicologo_do_tenant(tenant_id)) or (select is_super_admin()));

-- Plano de ação: gestor gerencia; psicólogo lê e pode sugerir (inserir)
create policy planos_acao_leitura on planos_acao for select to authenticated
  using ((select tem_acesso_tenant(tenant_id)));
create policy planos_acao_gestor on planos_acao for all to authenticated
  using ((select is_gestor_do_tenant(tenant_id))) with check ((select is_gestor_do_tenant(tenant_id)));
create policy planos_acao_psicologo_ins on planos_acao for insert to authenticated
  with check ((select is_psicologo_do_tenant(tenant_id)));

-- Acolhimento: EXCLUSIVO do psicólogo da clínica vinculada (nem Super Admin, nem RH)
create policy acolhimento_psicologo on solicitacoes_acolhimento for all to authenticated
  using ((select is_psicologo_do_tenant(tenant_id)))
  with check ((select is_psicologo_do_tenant(tenant_id)));

-- Auditoria: leitura por Super Admin e gestor da própria empresa; ninguém altera
create policy auditoria_leitura on auditoria for select to authenticated
  using ((select is_super_admin()) or (tenant_id is not null and (select is_gestor_do_tenant(tenant_id))));

-- =============================================================================
-- 16. Privilégios (camada adicional às políticas)
-- =============================================================================
-- Schema próprio não herda os grants padrão do Supabase: concedemos explicitamente.
grant usage on schema sensus to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema sensus to authenticated;
grant all on all tables in schema sensus to service_role;
grant usage, select on all sequences in schema sensus to authenticated, service_role;
grant execute on all functions in schema sensus to service_role;
revoke all on all tables in schema sensus from anon;
revoke all on all functions in schema sensus from anon, public;

-- convites: o RH não lê hash nem data de uso
revoke select on convites_disparo from authenticated;
grant select (id, tenant_id, campanha_id, ghe_id, email_ou_telefone, status_envio,
              enviado_em, expira_em, created_at) on convites_disparo to authenticated;
revoke select on links_coleta from authenticated;
grant select (id, tenant_id, campanha_id, ghe_id, max_respostas, respostas_usadas, ativo, created_at)
  on links_coleta to authenticated;

-- nenhum perfil grava respostas ou consentimentos diretamente
revoke insert, update, delete on respostas_anonimas, consentimentos_anonimos from authenticated;
revoke insert, update, delete on auditoria from authenticated;

-- leitura pública apenas do catálogo de perguntas (questionário do colaborador)
grant select on instrumentos, questionarios_dimensoes, perguntas to anon;

-- RPCs
grant execute on function abrir_questionario(text)                              to anon, authenticated;
grant execute on function registrar_respostas(text, boolean, jsonb)             to anon, authenticated;
grant execute on function solicitar_acolhimento(text, text, text, text)         to anon, authenticated;
grant execute on function adesao_campanha(uuid)                                 to authenticated;
grant execute on function assinar_inventario(uuid, text, text)                  to authenticated;
grant execute on function app_role(), app_tenant_id(), app_clinica_id(), is_super_admin(),
                          is_gestor_do_tenant(uuid), is_psicologo_do_tenant(uuid),
                          tem_acesso_tenant(uuid), campanha_travada(uuid)       to authenticated;

-- =============================================================================
-- 17. Storage: evidências do plano de ação e PDFs do inventário
--     Buckets sensus-evidencias e sensus-inventarios. Caminho: {tenant_id}/{...}
-- =============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('sensus-evidencias',  'sensus-evidencias',  false, 20971520,
     array['application/pdf','image/png','image/jpeg','image/webp',
           'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
           'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']),
  ('sensus-inventarios', 'sensus-inventarios', false, 20971520, array['application/pdf'])
on conflict (id) do nothing;

create policy sensus_evidencias_leitura on storage.objects for select to authenticated using (
  bucket_id = 'sensus-evidencias' and (select sensus.tem_acesso_tenant(((storage.foldername(name))[1])::uuid))
);
create policy sensus_evidencias_gestor_ins on storage.objects for insert to authenticated with check (
  bucket_id = 'sensus-evidencias' and (select sensus.is_gestor_do_tenant(((storage.foldername(name))[1])::uuid))
);
create policy sensus_evidencias_gestor_del on storage.objects for delete to authenticated using (
  bucket_id = 'sensus-evidencias' and (select sensus.is_gestor_do_tenant(((storage.foldername(name))[1])::uuid))
);

-- PDF do inventário: psicólogo envia; RH baixa somente o arquivo de um inventário assinado
create policy sensus_inventarios_psicologo_ins on storage.objects for insert to authenticated with check (
  bucket_id = 'sensus-inventarios' and (select sensus.is_psicologo_do_tenant(((storage.foldername(name))[1])::uuid))
);
create policy sensus_inventarios_leitura on storage.objects for select to authenticated using (
  bucket_id = 'sensus-inventarios' and (
    (select sensus.is_psicologo_do_tenant(((storage.foldername(name))[1])::uuid))
    or exists (
      select 1 from sensus.inventarios_risco i
      where i.storage_path_pdf = storage.objects.name
        and i.status = 'VALIDADO_E_ASSINADO'
        and ((select sensus.is_gestor_do_tenant(i.tenant_id)) or (select sensus.is_super_admin()))
    )
  )
);
-- sem política de update/delete em 'inventarios': o PDF assinado é imutável
