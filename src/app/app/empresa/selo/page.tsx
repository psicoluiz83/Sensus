"use client";

import { PainelSelo } from "@/components/modulos/Selo";
import { CabecalhoPagina, Pagina } from "@/components/Shell";
import { Aviso } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { useCarga } from "@/lib/dados";
import { carregarSelo } from "@/lib/modulosDb";
import { useEmpresa } from "../contexto";

export default function SeloEmpresa() {
  const { sb } = useAuth();
  const { tenant } = useEmpresa();
  const { dados, erro, recarregar } = useCarga(() => carregarSelo(sb, tenant.id), [sb, tenant.id]);
  return (
    <Pagina>
      <CabecalhoPagina grupo="Resultados para fora" titulo="Selo Sensus" descricao="Reconhecimento público, com página de verificação, para empresas que completam o ciclo de gestão dos riscos psicossociais." />
      {erro && <Aviso tom="alerta">{erro}</Aviso>}
      {dados && <PainelSelo empresa={tenant.nome_fantasia ?? tenant.razao_social} criterios={dados.criterios} selo={dados.selo} hrefSelo={(c) => `/selo/${c}`}
        onEmitir={async () => { const { error } = await sb.rpc("emitir_selo", { p_tenant: tenant.id }); if (error) throw new Error(error.message); await recarregar(); }} />}
    </Pagina>
  );
}
