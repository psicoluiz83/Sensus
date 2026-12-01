"use client";

import { CabecalhoPagina, Pagina } from "@/components/Shell";
import { Aviso, Cartao } from "@/components/ui";
import { useDemo } from "@/lib/demo/estado";
import { PERFIS } from "@/lib/demo/gerador";

export default function SetoresDemo() {
  const { saida, respondentesPorGhe } = useDemo();
  return (
    <Pagina>
      <CabecalhoPagina grupo="Diagnóstico" titulo="Setores e GHEs" descricao="Os setores definem a distribuição da pesquisa, o agrupamento por anonimato e a caracterização do trabalho no inventário." />
      <Aviso>No sistema real, cada setor tem descrição das atividades, dos processos e do ambiente, e das medidas de prevenção existentes, e pode ser importado por planilha. Aqui os setores da empresa fictícia são só de leitura.</Aviso>
      <Cartao titulo={`${PERFIS.length} setores · ${PERFIS.reduce((s, p) => s + p.ghe.totalColaboradoresAtivos, 0)} trabalhadores`}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted"><tr><th className="py-2">Setor</th><th>Trabalhadores</th><th>Respostas</th><th>Resultado</th></tr></thead>
            <tbody>
              {PERFIS.map((p) => {
                const g = saida.agrupamento.grupos.find((x) => x.ghesIncluidos.includes(p.ghe.id));
                return (
                  <tr key={p.ghe.id} className="border-t border-line">
                    <td className="py-2.5">{p.ghe.nome}{p.ghe.paiId && <span className="block text-xs text-muted">subordinado a {PERFIS.find((x) => x.ghe.id === p.ghe.paiId)?.ghe.nome}</span>}</td>
                    <td className="font-mono">{p.ghe.totalColaboradoresAtivos}</td>
                    <td className="font-mono">{respondentesPorGhe.get(p.ghe.id) ?? 0}</td>
                    <td className="text-xs">{g?.escopo === "GHE" ? "Resultado próprio" : `Agrupado em ${g?.rotulo ?? "Geral"}`}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Cartao>
    </Pagina>
  );
}
