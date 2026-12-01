"use client";

import { useState } from "react";
import { PainelIntegracoes } from "@/components/modulos/Integracoes";
import { CabecalhoPagina, Pagina } from "@/components/Shell";
import { Aviso } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { STATUS_CAMPANHA, dataBR, ok, paraResultado, useCarga, type AvaliacaoLinha, type Inventario, type PlanoAcao } from "@/lib/dados";
import { useEmpresa } from "../contexto";

export default function IntegracoesEmpresa() {
  const { sb } = useAuth();
  const { tenant, campanhas } = useEmpresa();
  const completas = campanhas.filter((c) => c.tipo === "COMPLETA");
  const [campId, setCampId] = useState(completas[0]?.id ?? "");
  const camp = completas.find((c) => c.id === campId);
  const { dados, erro } = useCarga(async () => {
    if (!campId) return null;
    const [a, p, i] = await Promise.all([
      sb.from("avaliacoes_risco_consolidadas").select("*").eq("campanha_id", campId),
      sb.from("planos_acao").select("*").eq("tenant_id", tenant.id).order("quando_prazo"),
      sb.from("inventarios_risco").select("*").eq("campanha_id", campId).maybeSingle(),
    ]);
    return { aval: ok(a) as AvaliacaoLinha[], plano: ok(p) as PlanoAcao[], inv: (i.data as Inventario | null) ?? null };
  }, [sb, campId, tenant.id]);

  return (
    <Pagina>
      <CabecalhoPagina grupo="Resultados para fora" titulo="Integração com SST e PGR" descricao="Leve o inventário psicossocial e o plano de ação para o PGR da empresa e para o software de SST, sem redigitar."
        acoes={completas.length > 1 ? (
          <select value={campId} onChange={(e) => setCampId(e.target.value)} className="rounded-lg border border-line bg-surface px-3 py-2 text-sm">
            {completas.map((c) => <option key={c.id} value={c.id}>{c.titulo} · {STATUS_CAMPANHA[c.status]}</option>)}
          </select>) : undefined} />
      {erro && <Aviso tom="alerta">{erro}</Aviso>}
      {!campId && <Aviso>Nenhuma avaliação completa ainda. As exportações ficam disponíveis depois da primeira campanha consolidada.</Aviso>}
      {dados && camp && (
        <PainelIntegracoes dados={{
          empresa: { nome: tenant.nome_fantasia ?? tenant.razao_social, cnpj: tenant.cnpj },
          campanha: camp.titulo,
          resultados: dados.aval.map(paraResultado),
          notas: new Map(dados.aval.map((a) => [`${a.ghe_id ?? a.escopo}|${a.dimensao_id}`, { justificativa: a.justificativa_ajuste, parecer: a.parecer_psicologo }])),
          plano: dados.plano.map((p) => ({ oQue: p.o_que_fazer, porQue: p.por_que, quem: p.quem_responsavel, quando: dataBR(p.quando_prazo), como: p.como_executar, status: p.status, eficacia: p.eficacia })),
          assinatura: dados.inv?.status === "VALIDADO_E_ASSINADO" ? { nome: dados.inv.nome_assinante ?? "", crp: dados.inv.crp_assinatura ?? "", data: dataBR(dados.inv.assinado_em), hash: dados.inv.hash_documento ?? "" } : null,
        }} />
      )}
    </Pagina>
  );
}
