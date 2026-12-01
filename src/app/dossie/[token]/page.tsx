"use client";

import { use, useEffect, useState } from "react";
import { Logo } from "@/components/ui";
import { criarClienteNavegador } from "@/lib/supabase/client";

/* eslint-disable @typescript-eslint/no-explicit-any */
type J = any;

const NIVEL: Record<string, string> = { BAIXO: "Baixo", MEDIO: "Médio", ALTO: "Alto", CRITICO: "Crítico" };
const EFIC: Record<string, string> = { PENDENTE: "não aferida", EFICAZ: "eficaz", PARCIAL: "parcialmente eficaz", INEFICAZ: "ineficaz" };
const PART: Record<string, string> = { CONSULTA_PREVIA: "Consulta prévia", COMUNICACAO_RESULTADOS: "Comunicação dos resultados", REUNIAO_CIPA: "Reunião da CIPA", GRUPO_FOCAL: "Grupo focal", ENTREVISTA_COLETIVA: "Entrevista coletiva", TREINAMENTO: "Treinamento", OUTRO: "Outro" };
const d = (s?: string | null) => (s ? new Date(s.length === 10 ? s + "T12:00" : s).toLocaleDateString("pt-BR") : "—");

/** Dossiê do Auditor: visão somente leitura, por link temporário. */
export default function DossiePublico({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const [j, setJ] = useState<J | null | undefined>(undefined);
  useEffect(() => {
    criarClienteNavegador().rpc("abrir_dossie", { p_token: token }).then(({ data }) => setJ(data ?? null));
  }, [token]);

  if (j === undefined) return <main className="py-24 text-center text-neutral-500">Carregando o dossiê…</main>;
  if (j === null)
    return (
      <main className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-2xl">Link indisponível</h1>
        <p className="mt-2 text-muted">O link do dossiê expirou, foi revogado ou não existe. Peça um novo à empresa.</p>
      </main>
    );

  const e = j.empresa;
  const inv = (j.inventarios as J[])[0];
  return (
    <div className="min-h-dvh bg-neutral-200 py-6 print:bg-white print:py-0">
      <div className="mx-auto mb-4 flex max-w-4xl justify-end px-4 print:hidden">
        <button type="button" onClick={() => window.print()} className="btn text-sm">Imprimir ou salvar em PDF</button>
      </div>
      <article className="inventario mx-auto max-w-4xl space-y-5 bg-white p-8 text-[13px] leading-relaxed text-neutral-900 shadow-xl print:shadow-none" style={{ fontFamily: "Arial, sans-serif" }}>
        <header className="flex items-start justify-between border-b-2 border-neutral-800 pb-3">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-neutral-500">Dossiê de gestão dos riscos psicossociais · NR-1</p>
            <h1 className="text-xl font-bold" style={{ fontFamily: "Arial" }}>{e.nome_fantasia ?? e.razao_social}</h1>
            <p>{e.razao_social} · CNPJ {e.cnpj} · CNAE {e.cnae} · Grau de risco {e.grau_risco}</p>
            {j.clinica && <p>Clínica responsável técnica: {j.clinica.razao_social} (CNPJ {j.clinica.cnpj})</p>}
          </div>
          <span className="text-neutral-800"><Logo tamanho={36} /></span>
        </header>
        <p className="text-[11px] text-neutral-500">Gerado em {new Date(j.gerado_em).toLocaleString("pt-BR")} {j.destinatario && `para ${j.destinatario}`} · link válido até {new Date(j.expira_em).toLocaleString("pt-BR")}. Somente dados agregados e documentais; respostas individuais ficam sob sigilo da clínica.</p>

        <Secao n="1" t="Caracterização dos setores (GHE)">
          <Tabela cab={["Setor", "Trab.", "Atividades", "Processos e ambientes", "Medidas existentes"]} linhas={(j.ghes as J[]).map((g) => [g.nome, g.trabalhadores, g.atividades ?? "—", g.processos ?? "—", g.medidas_existentes ?? "—"])} />
        </Secao>

        <Secao n="2" t="Avaliações realizadas">
          <Tabela cab={["Campanha", "Tipo", "Período", "Situação", "Respondentes"]} linhas={(j.campanhas as J[]).map((c) => [c.titulo, c.tipo, `${d(c.inicio)} a ${d(c.fim)}`, c.status.replaceAll("_", " ").toLowerCase(), c.respondentes])} />
        </Secao>

        <Secao n="3" t="Inventário de Riscos Psicossociais">
          {inv ? (
            <>
              <p>Versão {inv.versao} · {inv.status === "VALIDADO_E_ASSINADO" ? `assinado por ${inv.assinante}, CRP ${inv.crp}, em ${d(inv.assinado_em)}` : inv.status.toLowerCase()} · revisão até {d(inv.revisar_ate)} · guarda até {d(inv.guardar_ate)}.</p>
              <p className="break-all font-mono text-[10px] text-neutral-500">SHA-256 do PDF: {inv.hash_documento}</p>
              {inv.metodologia && <p className="mt-1"><b>Metodologia:</b> {inv.metodologia}</p>}
              {inv.criterios && <p><b>Critérios:</b> {inv.criterios}</p>}
              {inv.parecer && <p className="whitespace-pre-wrap"><b>Parecer técnico:</b> {inv.parecer}</p>}
            </>
          ) : <p>Nenhum inventário assinado até o momento.</p>}
          {(j.riscos as J[]).length > 0 && (
            <Tabela cab={["Grupo", "Fator", "n", "P", "S", "Nível", "Observação técnica"]}
              linhas={(j.riscos as J[]).filter((r) => r.nivel !== "BAIXO").map((r) => [r.grupo, r.fator + (r.fator_mte ? ` (Guia MTE: ${r.fator_mte})` : ""), r.n, r.p, r.s, NIVEL[r.nivel], [r.ajustado ? `Ajuste: ${r.justificativa}` : "", r.parecer ?? ""].filter(Boolean).join(" · ") || "—"])} />
          )}
        </Secao>

        <Secao n="4" t="Plano de ação e eficácia">
          <Tabela cab={["O quê", "Por quê", "Quem", "Prazo", "Situação", "Evidência", "Eficácia"]}
            linhas={(j.plano as J[]).map((p) => [p.o_que, p.por_que, p.quem, d(p.quando), p.status.replace("_", " ").toLowerCase(), p.evidencia ? "anexada" : "—",
              p.eficacia === "PENDENTE" ? "não aferida" : `${EFIC[p.eficacia]} (${Number(p.linha_base).toFixed(2)} → ${Number(p.resultado).toFixed(2)})`])} />
        </Secao>

        <Secao n="5" t="Participação e comunicação aos trabalhadores">
          <Tabela cab={["Data", "Tipo", "Participantes", "Descrição", "Evidência"]} linhas={(j.participacao as J[]).map((p) => [d(p.data), PART[p.tipo] ?? p.tipo, p.participantes ?? "—", p.descricao, p.evidencia ? "anexada" : "—"])} />
          <p className="mt-1">Canal de escuta psicológica sigiloso: {j.canal_escuta_ativo ? "ativo" : "inativo"}.</p>
        </Secao>

        <Secao n="6" t="Trilha de auditoria (últimos registros)">
          <Tabela cab={["Quando", "Registro", "Operação"]} linhas={(j.trilha as J[]).map((t) => [new Date(t.quando).toLocaleString("pt-BR"), t.tabela, t.operacao])} />
        </Secao>
        <p className="text-[11px] text-neutral-500">Dossiê gerado pelo Sensus (Sagitas). As evidências originais ficam com a empresa e podem ser solicitadas a ela.</p>
      </article>
    </div>
  );
}

function Secao({ n, t, children }: { n: string; t: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-1 text-sm font-bold uppercase" style={{ fontFamily: "Arial" }}>{n}. {t}</h2>
      {children}
    </section>
  );
}

function Tabela({ cab, linhas }: { cab: string[]; linhas: (string | number)[][] }) {
  if (linhas.length === 0) return <p className="text-neutral-500">Sem registros.</p>;
  return (
    <table className="mt-1 w-full border-collapse text-[12px]">
      <thead><tr className="bg-neutral-100">{cab.map((c) => <th key={c} className="border p-1 text-left">{c}</th>)}</tr></thead>
      <tbody>{linhas.map((l, i) => <tr key={i}>{l.map((v, k) => <td key={k} className="border p-1 align-top">{v}</td>)}</tr>)}</tbody>
    </table>
  );
}
