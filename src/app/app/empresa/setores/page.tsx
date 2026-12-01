"use client";

import { useState } from "react";
import { Aviso, Cartao } from "@/components/ui";
import { msgErro, useAuth } from "@/lib/auth";
import { ENTRADA, type Ghe } from "@/lib/dados";
import { useEmpresa } from "../contexto";
import { CabecalhoPagina } from "@/components/Shell";

const vazio = { id: "", nome_setor: "", ghe_pai_id: "", total_colaboradores_ativos: "0", descricao_atividades: "", descricao_processos_ambientes: "", medidas_prevencao_existentes: "" };

/** Setores e GHEs, com hierarquia e os campos do conteúdo mínimo do inventário (NR-1 1.5.7.3.2). */
export default function Setores() {
  const { sb } = useAuth();
  const { tenant, ghes, recarregar } = useEmpresa();
  const [f, setF] = useState(vazio);
  const [msg, setMsg] = useState<string | null>(null);
  const [csv, setCsv] = useState("");

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const reg = {
      tenant_id: tenant.id,
      nome_setor: f.nome_setor.trim(),
      ghe_pai_id: f.ghe_pai_id || null,
      total_colaboradores_ativos: Number(f.total_colaboradores_ativos) || 0,
      descricao_atividades: f.descricao_atividades || null,
      descricao_processos_ambientes: f.descricao_processos_ambientes || null,
      medidas_prevencao_existentes: f.medidas_prevencao_existentes || null,
    };
    const { error } = f.id ? await sb.from("ghes").update(reg).eq("id", f.id) : await sb.from("ghes").insert(reg);
    if (error) return setMsg(msgErro(error));
    setF(vazio);
    recarregar();
  }

  function editar(g: Ghe) {
    setF({
      id: g.id, nome_setor: g.nome_setor, ghe_pai_id: g.ghe_pai_id ?? "", total_colaboradores_ativos: String(g.total_colaboradores_ativos),
      descricao_atividades: g.descricao_atividades ?? "", descricao_processos_ambientes: g.descricao_processos_ambientes ?? "",
      medidas_prevencao_existentes: g.medidas_prevencao_existentes ?? "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function desativar(g: Ghe) {
    if (!confirm(`Desativar o setor ${g.nome_setor}? Os dados históricos continuam guardados.`)) return;
    const { error } = await sb.from("ghes").update({ ativo: !g.ativo }).eq("id", g.id);
    if (error) setMsg(msgErro(error));
    recarregar();
  }

  /** Planilha com colunas: setor; setor superior; trabalhadores; atividades (separador ; ou ,). */
  async function importar() {
    setMsg(null);
    const linhas = csv.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const sep = linhas[0]?.includes(";") ? ";" : ",";
    const regs = linhas
      .map((l) => l.split(sep).map((c) => c.trim().replace(/^"|"$/g, "")))
      .filter((c) => c[0] && !/^setor$/i.test(c[0]));
    const existentes = new Map(ghes.map((g) => [g.nome_setor.toLowerCase(), g.id]));
    // 1ª passada: cria os setores; 2ª: liga ao setor superior
    for (const c of regs) {
      if (existentes.has(c[0].toLowerCase())) continue;
      const { data, error } = await sb.from("ghes").insert({
        tenant_id: tenant.id, nome_setor: c[0], total_colaboradores_ativos: Number(c[2]) || 0, descricao_atividades: c[3] || null,
      }).select("id").single();
      if (error) return setMsg(`${c[0]}: ${msgErro(error)}`);
      existentes.set(c[0].toLowerCase(), data.id);
    }
    for (const c of regs) {
      if (!c[1]) continue;
      const pai = existentes.get(c[1].toLowerCase());
      if (pai) await sb.from("ghes").update({ ghe_pai_id: pai }).eq("id", existentes.get(c[0].toLowerCase())!);
    }
    setCsv("");
    setMsg(`${regs.length} linha(s) processada(s).`);
    recarregar();
  }

  const nome = (id: string | null) => ghes.find((g) => g.id === id)?.nome_setor;
  const incompletos = ghes.filter((g) => g.ativo && (!g.descricao_atividades || !g.descricao_processos_ambientes)).length;

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <CabecalhoPagina grupo="Diagnóstico" titulo="Setores e GHEs" />
      <p className="text-sm text-muted">Setores com menos de 5 respostas são agrupados no setor superior. Descreva atividades, processos e medidas existentes: esses campos entram no inventário e no dossiê.</p>
      {incompletos > 0 && <Aviso>{incompletos} setor(es) sem descrição de atividades ou de processos e ambientes. O inventário da NR-1 pede essa caracterização.</Aviso>}

      <Cartao titulo={f.id ? "Editar setor" : "Novo setor"}>
        <form onSubmit={salvar} className="grid gap-3 sm:grid-cols-3">
          <label className="text-sm">Nome do setor / GHE<input required value={f.nome_setor} onChange={(e) => setF({ ...f, nome_setor: e.target.value })} className={ENTRADA} /></label>
          <label className="text-sm">Setor superior
            <select value={f.ghe_pai_id} onChange={(e) => setF({ ...f, ghe_pai_id: e.target.value })} className={ENTRADA}>
              <option value="">Nenhum</option>
              {ghes.filter((g) => g.id !== f.id).map((g) => <option key={g.id} value={g.id}>{g.nome_setor}</option>)}
            </select>
          </label>
          <label className="text-sm">Trabalhadores ativos<input type="number" min={0} value={f.total_colaboradores_ativos} onChange={(e) => setF({ ...f, total_colaboradores_ativos: e.target.value })} className={ENTRADA} /></label>
          <label className="text-sm sm:col-span-3">Atividades realizadas<textarea rows={2} value={f.descricao_atividades} onChange={(e) => setF({ ...f, descricao_atividades: e.target.value })} className={ENTRADA} /></label>
          <label className="text-sm sm:col-span-3">Processos e ambientes de trabalho<textarea rows={2} value={f.descricao_processos_ambientes} onChange={(e) => setF({ ...f, descricao_processos_ambientes: e.target.value })} className={ENTRADA} /></label>
          <label className="text-sm sm:col-span-3">Medidas de prevenção já existentes<textarea rows={2} value={f.medidas_prevencao_existentes} onChange={(e) => setF({ ...f, medidas_prevencao_existentes: e.target.value })} className={ENTRADA} /></label>
          <div className="flex gap-2 sm:col-span-3">
            <button className="btn text-sm">{f.id ? "Salvar" : "Cadastrar"}</button>
            {f.id && <button type="button" onClick={() => setF(vazio)} className="rounded-full border border-line px-4 py-2 text-sm">Cancelar</button>}
          </div>
        </form>
        {msg && <p className="mt-3 text-sm">{msg}</p>}
      </Cartao>

      <Cartao titulo="Importar de planilha">
        <p className="mb-2 text-sm text-muted">Cole as linhas copiadas da planilha, uma por setor, no formato: <span className="font-mono">setor; setor superior; trabalhadores; atividades</span>. Setores já cadastrados com o mesmo nome são ignorados.</p>
        <textarea rows={4} value={csv} onChange={(e) => setCsv(e.target.value)} placeholder={"Administrativo;;7;Rotinas administrativas\nFinanceiro;Administrativo;10;Contas a pagar e receber"} className={`${ENTRADA} font-mono`} />
        <button type="button" onClick={importar} disabled={!csv.trim()} className="btn mt-2 text-sm">Importar</button>
      </Cartao>

      <Cartao titulo={`Setores (${ghes.filter((g) => g.ativo).length} ativos)`}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="text-left text-xs text-muted"><tr><th className="py-2">Setor</th><th>Superior</th><th>Trab.</th><th>Caracterização</th><th /></tr></thead>
            <tbody>
              {ghes.map((g) => (
                <tr key={g.id} className="border-t border-line" style={{ opacity: g.ativo ? 1 : 0.5 }}>
                  <td className="py-2">{g.nome_setor}</td>
                  <td>{nome(g.ghe_pai_id) ?? "—"}</td>
                  <td className="font-mono">{g.total_colaboradores_ativos}</td>
                  <td className="text-xs">{g.descricao_atividades && g.descricao_processos_ambientes ? "✓ completa" : <span style={{ color: "var(--risco-alto)" }}>incompleta</span>}</td>
                  <td className="space-x-2 text-right">
                    <button type="button" onClick={() => editar(g)} className="text-xs underline">Editar</button>
                    <button type="button" onClick={() => desativar(g)} className="text-xs underline">{g.ativo ? "Desativar" : "Reativar"}</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Cartao>
    </main>
  );
}
