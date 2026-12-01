-- Sensus | Migração 0003: no resultado de pulso, o líder vê só os setores da própria equipe (e o geral).
set search_path = sensus, extensions;
create or replace function resultado_pulso(p_campanha uuid)
returns table (escopo text, ghe_id uuid, dimensao_id uuid, n integer, media numeric)
language plpgsql stable security definer set search_path = sensus, extensions as $$
declare v_tenant uuid; v_lider boolean; v_k integer; v_total integer; v_mostrar uuid[] := '{}'; v_res integer; r record;
begin
  select c.tenant_id into v_tenant from campanhas_avaliacao c where c.id = p_campanha;
  if v_tenant is null or not (tem_acesso_tenant(v_tenant) or is_lider_do_tenant(v_tenant)) then
    raise exception 'Sem acesso a esta campanha';
  end if;
  v_lider := not tem_acesso_tenant(v_tenant);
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
    and (not v_lider or ind.ghe_id = any(ghes_do_lider()))
  group by ind.ghe_id, ind.dimensao_id having count(*) >= v_k
  union all
  select 'GERAL'::text, null::uuid, ind.dimensao_id, count(*)::int, round(avg(ind.e), 2)
  from ind group by ind.dimensao_id having count(*) >= v_k;
end $$;
