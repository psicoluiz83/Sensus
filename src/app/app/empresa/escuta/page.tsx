"use client";

import { PainelEscutaEmpresa } from "@/components/modulos/Apoio";
import { CabecalhoPagina, Pagina } from "@/components/Shell";
import { Aviso } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { ok, useCarga, useOrigem } from "@/lib/dados";
import { useEmpresa } from "../contexto";

export default function EscutaEmpresa() {
  const origem = useOrigem();
  const { sb } = useAuth();
  const { tenant } = useEmpresa();
  const { dados, erro } = useCarga(async () => ok(await sb.rpc("indicadores_escuta", { p_tenant: tenant.id })) as { mes: string; pedidos: number | null; atendidos: number | null }[], [sb, tenant.id]);
  const link = `${origem}/apoio/${tenant.codigo_acolhimento}`;
  return (
    <Pagina>
      <CabecalhoPagina grupo="Saúde e prevenção" titulo="Canal de escuta psicológica" descricao="Pedidos de apoio vão direto para a clínica parceira. A empresa acompanha só os números, para dimensionar a demanda sem expor ninguém." />
      {erro && <Aviso tom="alerta">{erro}</Aviso>}
      {dados && <PainelEscutaEmpresa indicadores={dados} link={link} />}
    </Pagina>
  );
}
