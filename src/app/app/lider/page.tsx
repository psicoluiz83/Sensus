"use client";

import { useMemo } from "react";
import { RadarDimensoes } from "@/components/RadarDimensoes";
import { Aviso, Cartao, SeloNivel } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { ok, paraResultado, useCarga, type AvaliacaoLinha, type Campanha, type Ghe } from "@/lib/dados";
import { ACOES_LIDERANCA, dimPorId } from "@/lib/instrumento";
import { CabecalhoPagina } from "@/components/Shell";

/**
 * Painel da Liderança: o líder vê só o resultado agregado que inclui a sua equipe
 * (nunca abaixo de 5 respostas) e três ações práticas para cada fator prioritário.
 * Não há ranking entre líderes.
 */
export default function PainelLider() {
  const { sb, perfil } = useAuth();
  const { dados } = useCarga(async () => {
    const [c, g, a] = await Promise.all([
      sb.from("campanhas_avaliacao").select("*").eq("tipo", "COMPLETA").in("status", ["EM_ANALISE_CLINICA", "VALIDADO_E_ASSINADO"]).order("data_fim", { ascending: false }),
      sb.from("ghes").select("*"),
      sb.from("avaliacoes_risco_consolidadas").select("*"),
    ]);
    return { campanhas: ok(c) as Campanha[], ghes: ok(g) as Ghe[], aval: ok(a) as AvaliacaoLinha[] };
  }, [sb]);

  const camp = dados?.campanhas[0];
  const linhas = useMemo(() => (dados?.aval ?? []).filter((a) => a.campanha_id === camp?.id).map(paraResultado), [dados, camp]);
  const equipe = linhas.filter((r) => r.grupo.escopo !== "EMPRESA");
  const geral = linhas.filter((r) => r.grupo.escopo === "EMPRESA");
  const minhas = (perfil?.ghes_liderados ?? []).map((id) => dados?.ghes.find((g) => g.id === id)?.nome_setor).filter(Boolean);
  const grupo = equipe[0]?.grupo;
  const prioridades = equipe.filter((r) => r.tipo === "FATOR_RISCO").sort((a, b) => b.scoreRisco - a.scoreRisco || b.mediaScore - a.mediaScore).slice(0, 3);

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <CabecalhoPagina grupo="Liderança" titulo="Minha equipe" descricao={<>{minhas.length ? `Equipes: ${minhas.join(", ")}` : "Nenhuma equipe vinculada ao seu perfil."}</>} />
      {!camp && <Aviso>Ainda não há avaliação concluída para a sua equipe.</Aviso>}
      {camp && equipe.length === 0 && <Aviso>A sua equipe teve menos de 5 respostas, então os dados dela estão somados ao resultado geral da empresa, para proteger o anonimato.</Aviso>}
      {grupo && (
        <>
          {grupo.escopo !== "GHE" && <Aviso>Para proteger o anonimato, o resultado da sua equipe aparece junto com outros setores: “{grupo.rotulo}”, com {grupo.nRespondentes} respostas.</Aviso>}
          <Cartao titulo={`${grupo.rotulo} · ${grupo.nRespondentes} respostas`}>
            <div className="grid gap-6 lg:grid-cols-2">
              <RadarDimensoes grupo={equipe} geral={geral} />
              <div>
                <h3 className="mb-2 text-sm">Fatores que pedem atenção</h3>
                <ol className="space-y-1.5">
                  {equipe.filter((r) => r.tipo === "FATOR_RISCO").sort((a, b) => b.scoreRisco - a.scoreRisco).slice(0, 8).map((r) => (
                    <li key={r.dimensaoId} className="flex items-center justify-between gap-2 text-sm"><span>{dimPorId.get(r.dimensaoId)?.nome}</span><SeloNivel nivel={r.nivelRisco} /></li>
                  ))}
                </ol>
              </div>
            </div>
          </Cartao>
          <Cartao titulo="O que você pode fazer nas próximas semanas">
            <div className="grid gap-4 md:grid-cols-3">
              {prioridades.map((r) => (
                <div key={r.dimensaoId} className="rounded-xl bg-surface2 p-4">
                  <div className="flex items-center justify-between gap-2"><b className="text-sm">{dimPorId.get(r.dimensaoId)?.nome}</b><SeloNivel nivel={r.nivelRisco} /></div>
                  <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm">{ACOES_LIDERANCA.filter((a) => a.dimensao_id === r.dimensaoId).map((a) => <li key={a.texto}>{a.texto}</li>)}</ul>
                </div>
              ))}
            </div>
            <p className="mt-4 text-xs text-muted">Os resultados são da equipe como grupo e não servem para avaliar pessoas. Mudanças maiores (metas, quadro de pessoal, escalas) entram no plano de ação conduzido pelo RH.</p>
          </Cartao>
        </>
      )}
    </main>
  );
}
