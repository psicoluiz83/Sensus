"use client";

import { Kanban } from "@/components/Kanban";
import { CabecalhoPagina, Pagina } from "@/components/Shell";
import { Aviso, Cartao } from "@/components/ui";
import { useDemo } from "@/lib/demo/estado";

export default function PlanoDemo() {
  const { resultados, estado, salvarPlano, aferir } = useDemo();
  const particao = resultados.filter((r) => r.grupo.escopo !== "EMPRESA");
  const semAcao = particao.filter((r) => r.tipo === "FATOR_RISCO" && (r.nivelRisco === "ALTO" || r.nivelRisco === "CRITICO") && !estado.plano.some((p) => p.dimensaoId === r.dimensaoId && p.grupo === r.grupo.rotulo)).length;
  return (
    <Pagina largura="max-w-7xl">
      <CabecalhoPagina grupo="Gestão do risco" titulo="Plano de ação" descricao="Ações no formato 5W2H, ligadas aos riscos do inventário, com evidência de conclusão e aferição de eficácia." />
      {semAcao > 0 && <Aviso tom="alerta">{semAcao} combinações de grupo e fator em nível alto ou crítico ainda não têm ação. Use as sugestões abaixo do quadro.</Aviso>}
      <Cartao titulo="Quadro de ações"><Kanban itens={estado.plano} onChange={salvarPlano} riscos={particao} onAferir={aferir} /></Cartao>
    </Pagina>
  );
}
