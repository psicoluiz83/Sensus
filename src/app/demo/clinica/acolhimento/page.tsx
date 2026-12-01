"use client";

import { CabecalhoPagina, Pagina } from "@/components/Shell";
import { Cartao } from "@/components/ui";
import { useDemo } from "@/lib/demo/estado";

const STATUS = ["NOVA", "EM_TRIAGEM", "AGENDADA", "ATENDIDA", "ENCAMINHADA", "ENCERRADA"];

export default function AcolhimentoDemo() {
  const demo = useDemo();
  return (
    <Pagina largura="max-w-5xl">
      <CabecalhoPagina grupo="Atendimento" titulo="Canal de escuta" descricao="Pedidos de apoio psicológico dos trabalhadores. Visível só para a clínica: nem a empresa nem a Sagitas têm acesso, e os pedidos não têm ligação com as respostas da pesquisa." />
      <Cartao titulo={`${demo.estado.acolhimentos.filter((a) => a.status === "NOVA").length} pedidos novos`}>
        <ul className="space-y-3">
          {demo.estado.acolhimentos.map((a) => (
            <li key={a.id} className="rounded-xl bg-surface2 p-4 text-sm">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <span><b>{a.nome}</b><span className="block text-xs text-muted">{a.contato} · {a.criado}</span></span>
                <select value={a.status} onChange={(e) => demo.atualizarAcolhimento(a.id, e.target.value)} className="rounded-lg border border-line bg-surface px-2 py-1 text-xs">
                  {STATUS.map((s) => <option key={s} value={s}>{s.replace("_", " ").toLowerCase()}</option>)}
                </select>
              </div>
              {a.motivo && <p className="mt-2">{a.motivo}</p>}
            </li>
          ))}
        </ul>
      </Cartao>
    </Pagina>
  );
}
