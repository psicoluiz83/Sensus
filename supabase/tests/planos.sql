-- Sensus | Testes da migração 0005 (planos e módulos). Banco descartável, tudo em rollback.
begin;
set search_path = sensus, extensions;
insert into tenants (id, razao_social, cnpj, cnae, grau_risco, codigo_acolhimento, plano_id) values
 ('20000000-0000-0000-0000-0000000000b1','Base Ltda','11111111000101','4711301',2,'codbase',(select id from planos where codigo = 'BASE')),
 ('20000000-0000-0000-0000-0000000000b2','Integral Ltda','11111111000102','4711301',2,'codint',(select id from planos where codigo = 'INTEGRAL')),
 ('20000000-0000-0000-0000-0000000000b3','Sem plano Ltda','11111111000103','4711301',2,'codsem',null);

set local role anon; set local search_path = sensus, extensions;
do $$ begin
  begin perform registrar_denuncia('codbase','ASSEDIO_MORAL','Relato de teste com mais de vinte caracteres.',null,null,null,null,null);
        raise exception 'FALHA: plano Base aceitou denúncia';
  exception when others then if sqlerrm like 'FALHA%' then raise; end if; end;
  perform registrar_denuncia('codint','ASSEDIO_MORAL','Relato de teste com mais de vinte caracteres.',null,null,null,null,null);
  perform registrar_denuncia('codsem','ASSEDIO_MORAL','Relato de teste com mais de vinte caracteres.',null,null,null,null,null);
  begin perform concluir_curso('codbase','ASSEDIO','Maria Silva',null,5,5); raise exception 'FALHA: plano Base emitiu certificado';
  exception when others then if sqlerrm like 'FALHA%' then raise; end if; end;
  if not ('denuncias' = any(modulos_empresa('codint'))) or 'denuncias' = any(modulos_empresa('codbase')) then raise exception 'FALHA: modulos_empresa'; end if;
end $$;
reset role;
do $$ begin
  if (select count(*) from planos where codigo in ('BASE','PROFISSIONAL','INTEGRAL') and preco_mensal > 0) <> 3 then raise exception 'FALHA: planos'; end if;
  if tenant_tem_modulo('20000000-0000-0000-0000-0000000000b1','custos') then raise exception 'FALHA: Base com custos'; end if;
  if not tenant_tem_modulo('20000000-0000-0000-0000-0000000000b2','custos') then raise exception 'FALHA: Integral sem custos'; end if;
end $$;
select 'OK: testes de planos passaram' as resultado;
rollback;
