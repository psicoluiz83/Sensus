"use client";

import { useState } from "react";
import { PainelRetorno } from "@/components/modulos/Retorno";
import { CabecalhoPagina, Pagina } from "@/components/Shell";
import { Aviso } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { ok, useCarga } from "@/lib/dados";
import { carregarRetornosClinica } from "@/lib/modulosDb";

export default function RetornoClinica() {
  const { sb, perfil } = useAuth();
  const { dados, erro, recarregar } = useCarga(async () => {
    const [r, t] = await Promise.all([carregarRetornosClinica(sb), sb.from("tenants").select("id, razao_social, nome_fantasia")]);
    return { retornos: r, tenants: ok(t) as { id: string; razao_social: string; nome_fantasia: string | null }[] };
  }, [sb]);
  const [tenantId, setTenantId] = useState("");
  const tId = tenantId || dados?.tenants[0]?.id || "";
  return (
    <Pagina>
      <CabecalhoPagina grupo="Atendimento" titulo="Retorno ao trabalho" descricao="Planos de retorno após afastamento: contato prévio, combinados de trabalho com a liderança e acompanhamento até a estabilidade."
        acoes={dados && dados.tenants.length > 1 ? (
          <label className="text-xs text-muted">Empresa para novos planos
            <select value={tId} onChange={(e) => setTenantId(e.target.value)} className="ml-2 rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink">
              {dados.tenants.map((t) => <option key={t.id} value={t.id}>{t.nome_fantasia ?? t.razao_social}</option>)}
            </select>
          </label>) : undefined} />
      {erro && <Aviso tom="alerta">{erro}</Aviso>}
      {dados && <PainelRetorno modo="clinica" retornos={dados.retornos}
        onCriar={tId ? async (r) => {
          const { error } = await sb.from("planos_retorno").insert({ tenant_id: tId, nome_colaborador: r.nome_colaborador, setor: r.setor || null, data_afastamento: r.data_afastamento || null, data_retorno: r.data_retorno, adaptacoes: r.adaptacoes || null, psicologo_id: perfil?.id });
          if (error) return alert(error.message);
          await recarregar();
        } : undefined}
        onAtualizar={async (id, p) => {
          const { error } = await sb.from("planos_retorno").update({ adaptacoes: p.adaptacoes, observacoes_clinicas: p.observacoes_clinicas, proximo_contato: p.proximo_contato, status: p.status, acompanhamentos: p.acompanhamentos }).eq("id", id);
          if (error) return alert(error.message);
          await recarregar();
        }} />}
    </Pagina>
  );
}
