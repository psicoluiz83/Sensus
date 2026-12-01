"use client";

import { Checklist } from "@/components/Checklist";
import { CabecalhoPagina, Pagina } from "@/components/Shell";
import { Cartao } from "@/components/ui";
import { useDemo } from "@/lib/demo/estado";
import { PERFIS } from "@/lib/demo/gerador";
import { checklistNR1 } from "@/lib/dossie";

export default function DossieDemo() {
  const { resultados, estado, registrarParticipacao } = useDemo();
  const particao = resultados.filter((r) => r.grupo.escopo !== "EMPRESA");
  return (
    <Pagina>
      <CabecalhoPagina grupo="Gestão do risco" titulo="Dossiê do auditor" descricao="Tudo o que um auditor fiscal ou perito pede, num só lugar, com o que já está cumprido e o que falta." />
      <Cartao titulo="Prontidão para a fiscalização">
        <Checklist
          comAcoes={false}
          itens={checklistNR1({
            ghes: PERFIS.map(() => ({ ativo: true, descricao_atividades: "ok", descricao_processos_ambientes: "ok" })),
            avaliacaoConsolidada: true,
            inventario: estado.assinatura ? { status: "VALIDADO_E_ASSINADO", revisar_ate: new Date(Date.now() + 730 * 864e5).toISOString().slice(0, 10) } : { status: "EM_ANALISE_CLINICA", revisar_ate: null },
            riscosAltos: particao.filter((r) => r.tipo === "FATOR_RISCO" && r.nivelRisco !== "BAIXO").map((r) => ({ id: `${r.grupo.chave}${r.dimensaoId}`, temAcao: estado.plano.some((p) => p.dimensaoId === r.dimensaoId && p.grupo === r.grupo.rotulo) })),
            planos: estado.plano.map((p) => ({
              status: p.status, quando_prazo: p.quando, url_evidencia_storage: p.evidencia ?? null, dimensao_id: p.dimensaoId,
              // na demonstração, a ação concluída conta como concluída há 90 dias, para liberar a aferição
              concluido_em: p.concluidoEm ? new Date(Date.now() - 90 * 864e5).toISOString().slice(0, 10) : null,
              eficacia: p.eficacia ?? "PENDENTE",
            })),
            participacao: estado.participacao.map((x) => ({ tipo: x.tipo, data_registro: x.data })),
            canalEscutaAtivo: true,
            ultimoPulso: new Date(Date.now() - 75 * 864e5).toISOString().slice(0, 10),
          })}
        />
        <div className="mt-4 flex flex-wrap gap-2 text-sm">
          {!estado.participacao.some((x) => x.tipo === "GRUPO_FOCAL") && <button type="button" className="rounded-full border border-line px-3 py-1.5" onClick={() => registrarParticipacao({ tipo: "GRUPO_FOCAL", data: new Date().toISOString().slice(0, 10), descricao: "Grupo focal com o Atendimento sobre exigências emocionais.", participantes: 8 })}>+ Registrar grupo focal (exemplo)</button>}
          {!estado.participacao.some((x) => x.tipo === "COMUNICACAO_RESULTADOS") && <button type="button" className="rounded-full border border-line px-3 py-1.5" onClick={() => registrarParticipacao({ tipo: "COMUNICACAO_RESULTADOS", data: new Date().toISOString().slice(0, 10), descricao: "Apresentação dos resultados e do plano de ação em reunião geral.", participantes: 96 })}>+ Registrar comunicação dos resultados (exemplo)</button>}
        </div>
        <p className="mt-3 text-xs text-muted">No sistema real, o dossiê gera um link temporário para o auditor ou perito, com inventário, plano, evidências, participação e trilha de auditoria, e registra cada acesso.</p>
      </Cartao>

    </Pagina>
  );
}
