"use client";

import { RadarDimensoes } from "@/components/RadarDimensoes";
import { Aviso, Cartao, SeloNivel } from "@/components/ui";
import { useDemo } from "@/lib/demo/estado";
import { ACOES_LIDERANCA, dimPorId } from "@/lib/instrumento";
import { CabecalhoPagina } from "@/components/Shell";

/** Painel da Liderança na demonstração: líder do Atendimento ao cliente. */
export default function LiderDemo() {
  const { resultados } = useDemo();
  const equipe = resultados.filter((r) => r.grupo.escopo !== "EMPRESA" && r.grupo.ghesIncluidos.includes("ATE"));
  const geral = resultados.filter((r) => r.grupo.escopo === "EMPRESA");
  const grupo = equipe[0]?.grupo;
  const prioridades = equipe.filter((r) => r.tipo === "FATOR_RISCO").sort((a, b) => b.scoreRisco - a.scoreRisco || b.mediaScore - a.mediaScore).slice(0, 3);
  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-8 sm:py-8">
      <CabecalhoPagina grupo="Liderança" titulo="Minha equipe" descricao={<>Exemplo: líder do Atendimento ao cliente. O líder vê só o grupo da própria equipe (com 5 respostas ou mais) e o geral da empresa, nunca outras equipes nem respostas individuais.</>} />
      {grupo ? (
        <>
          <Cartao titulo={`${grupo.rotulo} · ${grupo.nRespondentes} respostas`}>
            <div className="grid gap-6 lg:grid-cols-2">
              <RadarDimensoes grupo={equipe} geral={geral} />
              <ol className="space-y-1.5">
                {equipe.filter((r) => r.tipo === "FATOR_RISCO").sort((a, b) => b.scoreRisco - a.scoreRisco).slice(0, 8).map((r) => (
                  <li key={r.dimensaoId} className="flex items-center justify-between gap-2 text-sm"><span>{dimPorId.get(r.dimensaoId)?.nome}</span><SeloNivel nivel={r.nivelRisco} /></li>
                ))}
              </ol>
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
            <p className="mt-4 text-xs text-muted">Sem ranking entre líderes: o resultado é da equipe como grupo e não serve para avaliar pessoas.</p>
          </Cartao>
        </>
      ) : <Aviso>Sem dados.</Aviso>}
    </main>
  );
}
