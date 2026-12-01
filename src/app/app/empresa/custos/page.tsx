"use client";

import { PainelCustos } from "@/components/modulos/Custos";
import { CabecalhoPagina, Pagina } from "@/components/Shell";
import { Aviso } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { useCarga } from "@/lib/dados";
import { carregarCustos, incluirAfastamento, removerAfastamento, salvarParamCusto } from "@/lib/modulosDb";
import { useEmpresa } from "../contexto";

export default function CustosEmpresa() {
  const { sb } = useAuth();
  const { tenant } = useEmpresa();
  const { dados, erro, recarregar } = useCarga(() => carregarCustos(sb, tenant.id), [sb, tenant.id]);
  const comRecarga = <A extends unknown[]>(f: (...a: A) => Promise<void>) => async (...a: A) => { try { await f(...a); await recarregar(); } catch (e) { alert(e instanceof Error ? e.message : "Erro"); } };
  return (
    <Pagina largura="max-w-7xl">
      <CabecalhoPagina grupo="Saúde e prevenção" titulo="Custo e previdência" descricao="Quanto os afastamentos custam à empresa e como os casos acidentários pesam no FAP. Use os números para dimensionar o retorno da prevenção." />
      {erro && <Aviso tom="alerta">{erro}</Aviso>}
      {dados && <PainelCustos afastamentos={dados.afastamentos} params={dados.params}
        onSalvarParams={comRecarga((p) => salvarParamCusto(sb, tenant.id, p))}
        onAdicionar={comRecarga((a) => incluirAfastamento(sb, tenant.id, a))}
        onRemover={comRecarga((id) => removerAfastamento(sb, id))} />}
    </Pagina>
  );
}
