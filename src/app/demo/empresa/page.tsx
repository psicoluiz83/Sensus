"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Checklist } from "@/components/Checklist";
import { Kanban } from "@/components/Kanban";
import { PulsosDemo } from "./PulsosDemo";
import { checklistNR1 } from "@/lib/dossie";
import { MatrizRisco } from "@/components/MatrizRisco";
import { RadarDimensoes } from "@/components/RadarDimensoes";
import { Aviso, Cartao, Indicador, ROTULO_ALERTA, SeloNivel } from "@/components/ui";
import { useDemo } from "@/lib/demo/estado";
import { EMPRESA_DEMO, PERFIS } from "@/lib/demo/gerador";
import { dimPorId } from "@/lib/instrumento";

export default function PainelEmpresa() {
  const { saida, resultados, estado, salvarPlano, respondentesPorGhe, respostasEnviadas, aferir, registrarParticipacao } = useDemo();
  const grupos = useMemo(
    () => [...new Map(resultados.map((r) => [r.grupo.chave, r.grupo])).values()].sort((a, b) => (a.escopo === "EMPRESA" ? -1 : b.escopo === "EMPRESA" ? 1 : b.nRespondentes - a.nRespondentes)),
    [resultados],
  );
  const [grupoSel, setGrupoSel] = useState("EMPRESA");
  const doGrupo = resultados.filter((r) => r.grupo.chave === grupoSel);
  const geral = resultados.filter((r) => r.grupo.escopo === "EMPRESA");
  const particao = resultados.filter((r) => r.grupo.escopo !== "EMPRESA");

  const totalColab = PERFIS.reduce((s, p) => s + p.ghe.totalColaboradoresAtivos, 0);
  const totalResp = saida.agrupamento.geral?.nRespondentes ?? 0;
  const altos = particao.filter((r) => r.tipo === "FATOR_RISCO" && (r.nivelRisco === "ALTO" || r.nivelRisco === "CRITICO")).length;
  const alertasCriticos = particao.filter((r) => r.alertas.includes("DIMENSAO_CRITICA_COM_RELATOS")).length;
  const assinado = !!estado.assinatura;
  const ranking = [...doGrupo].filter((r) => r.tipo === "FATOR_RISCO").sort((a, b) => b.scoreRisco - a.scoreRisco || b.mediaScore - a.mediaScore);
  const indicador = doGrupo.find((r) => r.tipo === "INDICADOR_SAUDE");

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted">{EMPRESA_DEMO.nome} ({EMPRESA_DEMO.observacao}) · {EMPRESA_DEMO.campanha}</p>
          <h1 className="text-2xl sm:text-3xl">Painel de riscos psicossociais</h1>
        </div>
        <span className="rounded-full px-3 py-1.5 text-sm font-bold" style={{ background: assinado ? "color-mix(in srgb, var(--risco-baixo) 18%, transparent)" : "var(--surface2)", color: assinado ? "var(--risco-baixo)" : "var(--muted)" }}>
          {assinado ? "Inventário validado e assinado" : "Em análise clínica"}
        </span>
      </div>

      {!assinado && (
        <Aviso>
          Estes resultados são preliminares e ainda passam pela revisão do psicólogo da {EMPRESA_DEMO.clinica}. O Inventário de Riscos para o PGR é liberado aqui depois da assinatura. Veja como fica em <Link href="/demo/clinica" className="font-bold underline">Clínica</Link>.
        </Aviso>
      )}

      {respostasEnviadas > 0 && (
        <Aviso>
          {respostasEnviadas === 1 ? "1 resposta enviada" : `${respostasEnviadas} respostas enviadas`} pelo questionário de teste deste navegador já {respostasEnviadas === 1 ? "entrou" : "entraram"} nos números abaixo, somadas às respostas fictícias e sob as mesmas regras de anonimato.
        </Aviso>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Indicador rotulo="Adesão" valor={`${Math.round((100 * totalResp) / totalColab)}%`} detalhe={`${totalResp} de ${totalColab} trabalhadores`} />
        <Indicador rotulo="Grupos exibidos" valor={saida.agrupamento.grupos.length} detalhe={`${saida.agrupamento.ghesAgrupados.length} setores agrupados por anonimato`} />
        <Indicador rotulo="Riscos altos e críticos" valor={altos} detalhe="combinações de grupo e fator" />
        <Indicador rotulo="Alertas de assédio ou violência" valor={alertasCriticos} detalhe="grupos com relatos" />
      </div>

      <Cartao titulo="Adesão por setor">
        <p className="mb-3 text-sm text-muted">Mostra só quantas pessoas responderam, nunca quem. Setores abaixo de 5 respostas não têm resultado próprio: os dados entram no grupo indicado.</p>
        <div className="space-y-2">
          {PERFIS.map((p) => {
            const grupo = saida.agrupamento.grupos.find((g) => g.ghesIncluidos.includes(p.ghe.id));
            const isolado = grupo?.escopo === "GHE";
            const resp = respondentesPorGhe.get(p.ghe.id) ?? 0;
            const pct = Math.min(100, Math.round((100 * resp) / p.ghe.totalColaboradoresAtivos));
            return (
              <div key={p.ghe.id} className="grid grid-cols-[minmax(0,10rem)_1fr_auto] items-center gap-3 text-sm">
                <span className="truncate">{p.ghe.nome}</span>
                <div className="h-2 overflow-hidden rounded-full bg-surface2"><div className="h-full rounded-full" style={{ width: `${pct}%`, background: "var(--sensus)" }} /></div>
                <span className="w-56 text-right text-xs text-muted">
                  <span className="font-mono">{resp}/{p.ghe.totalColaboradoresAtivos}</span> · {isolado ? "resultado próprio" : `🔒 em ${grupo?.rotulo ?? "Geral"}`}
                </span>
              </div>
            );
          })}
        </div>
      </Cartao>

      <Cartao
        titulo="Matriz de risco 5x5"
        acao={<span className="text-xs text-muted">{particao.filter((r) => r.tipo === "FATOR_RISCO").length} combinações de grupo e fator</span>}
      >
        <MatrizRisco resultados={particao} />
      </Cartao>

      <Cartao
        titulo="Perfil por fator"
        acao={
          <label className="text-sm">
            <span className="sr-only">Grupo</span>
            <select value={grupoSel} onChange={(e) => setGrupoSel(e.target.value)} className="rounded-lg border border-line bg-surface px-3 py-2 text-sm">
              {grupos.map((g) => (
                <option key={g.chave} value={g.chave}>{g.rotulo} ({g.nRespondentes})</option>
              ))}
            </select>
          </label>
        }
      >
        <div className="grid gap-6 lg:grid-cols-2">
          <RadarDimensoes grupo={doGrupo} geral={geral} />
          <div>
            {indicador && (
              <div className="mb-3 rounded-lg bg-surface2 px-3 py-2 text-sm">
                Sinais de esgotamento: média <b className="font-mono">{indicador.mediaScore.toFixed(2)}</b>, {indicador.prevalenciaAlta.toFixed(0)}% em nível alto
                {indicador.alertas.includes("INDICADOR_SAUDE_ELEVADO") && <b style={{ color: "var(--risco-alto)" }}> · elevado</b>}
              </div>
            )}
            <ol className="space-y-2">
              {ranking.slice(0, 8).map((r) => (
                <li key={r.dimensaoId} className="flex items-center justify-between gap-3 text-sm">
                  <span>
                    {dimPorId.get(r.dimensaoId)?.nome}
                    {r.alertas.filter((a) => a !== "RESULTADO_AGRUPADO").map((a) => (
                      <span key={a} className="ml-1.5 rounded px-1.5 py-0.5 text-[10px] font-bold" style={{ background: "color-mix(in srgb, var(--risco-alto) 15%, transparent)", color: "var(--risco-alto)" }}>{ROTULO_ALERTA[a]}</span>
                    ))}
                  </span>
                  <span className="flex items-center gap-2"><span className="font-mono text-xs text-muted">{r.probabilidade}×{r.severidade}</span><SeloNivel nivel={r.nivelRisco} /></span>
                </li>
              ))}
            </ol>
            {saida.suprimidosPorDimensao.some((s) => s.chaveGrupo === grupoSel) && (
              <p className="mt-3 text-xs text-muted">Algum fator deste grupo não aparece porque teve menos de 5 respostas (por exemplo, trabalho remoto e isolado, que só é respondido por quem trabalha nessa condição).</p>
            )}
          </div>
        </div>
      </Cartao>

      <Cartao titulo="Plano de ação (5W2H)">
        <Kanban itens={estado.plano} onChange={salvarPlano} riscos={particao} onAferir={aferir} />
      </Cartao>

      <PulsosDemo />

      <Cartao titulo="Dossiê do Auditor: prontidão para a fiscalização">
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

      <Cartao titulo="Inventário de Riscos Psicossociais">
        {assinado ? (
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <p>Assinado por {estado.assinatura!.nome}, CRP {estado.assinatura!.crp}, em {estado.assinatura!.em}.</p>
            <Link href="/demo/inventario" className="btn text-sm">Abrir e baixar (PDF)</Link>
          </div>
        ) : (
          <p className="text-sm text-muted">🔒 Disponível depois que o psicólogo validar e assinar. Status atual: em análise clínica.</p>
        )}
      </Cartao>
    </main>
  );
}
