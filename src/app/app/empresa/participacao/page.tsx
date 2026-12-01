"use client";

import { useState } from "react";
import { Aviso, Cartao } from "@/components/ui";
import { msgErro, useAuth } from "@/lib/auth";
import { ENTRADA, dataBR, hoje, ok, useCarga } from "@/lib/dados";
import { useEmpresa } from "../contexto";
import { CabecalhoPagina } from "@/components/Shell";

const TIPOS: Record<string, string> = {
  CONSULTA_PREVIA: "Consulta prévia aos trabalhadores",
  COMUNICACAO_RESULTADOS: "Comunicação dos resultados",
  REUNIAO_CIPA: "Reunião da CIPA",
  GRUPO_FOCAL: "Grupo focal",
  ENTREVISTA_COLETIVA: "Entrevista coletiva",
  TREINAMENTO: "Treinamento ou capacitação",
  OUTRO: "Outro",
};
interface Reg { id: string; tipo: string; data_registro: string; descricao: string; qtd_participantes: number | null; ghe_id: string | null; url_evidencia_storage: string | null }

/** Participação e comunicação aos trabalhadores (NR-1): a evidência que o laudo pronto não tem. */
export default function Participacao() {
  const { sb } = useAuth();
  const { tenant, ghes } = useEmpresa();
  const { dados, recarregar } = useCarga(async () => ok(await sb.from("registros_participacao").select("*").eq("tenant_id", tenant.id).order("data_registro", { ascending: false })) as Reg[], [sb, tenant.id]);
  const [f, setF] = useState({ tipo: "GRUPO_FOCAL", data: hoje(), descricao: "", qtd: "", ghe: "" });
  const [arq, setArq] = useState<File | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    let caminho: string | null = null;
    if (arq) {
      caminho = `${tenant.id}/participacao/${Date.now()}-${arq.name.replace(/[^\w.\-]+/g, "_")}`;
      const { error } = await sb.storage.from("sensus-evidencias").upload(caminho, arq);
      if (error) return setMsg(msgErro(error));
    }
    const { error } = await sb.from("registros_participacao").insert({
      tenant_id: tenant.id, tipo: f.tipo, data_registro: f.data, descricao: f.descricao, qtd_participantes: f.qtd ? Number(f.qtd) : null,
      ghe_id: f.ghe || null, url_evidencia_storage: caminho,
    });
    if (error) return setMsg(msgErro(error));
    setF({ ...f, descricao: "", qtd: "" });
    setArq(null);
    recarregar();
  }

  async function ver(r: Reg) {
    const { data } = await sb.storage.from("sensus-evidencias").createSignedUrl(r.url_evidencia_storage!, 120);
    if (data) window.open(data.signedUrl, "_blank");
  }

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <CabecalhoPagina grupo="Gestão do risco" titulo="Participação dos trabalhadores" />
      <Aviso>A NR-1 pede que os trabalhadores sejam ouvidos e informados. Registre aqui consultas, grupos focais, reuniões da CIPA e a comunicação dos resultados, com a lista de presença ou foto como evidência. Não registre nomes nem falas que identifiquem pessoas.</Aviso>
      <Cartao titulo="Novo registro">
        <form onSubmit={salvar} className="grid gap-3 sm:grid-cols-4">
          <label className="text-sm sm:col-span-2">Tipo<select value={f.tipo} onChange={(e) => setF({ ...f, tipo: e.target.value })} className={ENTRADA}>{Object.entries(TIPOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label className="text-sm">Data<input type="date" required value={f.data} onChange={(e) => setF({ ...f, data: e.target.value })} className={ENTRADA} /></label>
          <label className="text-sm">Participantes<input type="number" min={0} value={f.qtd} onChange={(e) => setF({ ...f, qtd: e.target.value })} className={ENTRADA} /></label>
          <label className="text-sm sm:col-span-2">Setor (opcional)<select value={f.ghe} onChange={(e) => setF({ ...f, ghe: e.target.value })} className={ENTRADA}><option value="">Toda a empresa</option>{ghes.map((g) => <option key={g.id} value={g.id}>{g.nome_setor}</option>)}</select></label>
          <label className="text-sm sm:col-span-2">Evidência (lista de presença, ata, foto)<input type="file" onChange={(e) => setArq(e.target.files?.[0] ?? null)} accept=".pdf,.png,.jpg,.jpeg,.webp,.docx" className="mt-1 block text-sm" /></label>
          <label className="text-sm sm:col-span-4">O que foi tratado e o que foi combinado<textarea required rows={3} value={f.descricao} onChange={(e) => setF({ ...f, descricao: e.target.value })} className={ENTRADA} /></label>
          <div><button className="btn text-sm">Registrar</button></div>
        </form>
        {msg && <p className="mt-3 text-sm" style={{ color: "var(--risco-critico)" }}>{msg}</p>}
      </Cartao>
      <ul className="space-y-3">
        {dados?.map((r) => (
          <li key={r.id} className="card p-4 text-sm">
            <div className="flex flex-wrap justify-between gap-2"><b>{TIPOS[r.tipo]}</b><span className="text-muted">{dataBR(r.data_registro)} {r.qtd_participantes !== null && `· ${r.qtd_participantes} participantes`} {r.ghe_id && `· ${ghes.find((g) => g.id === r.ghe_id)?.nome_setor}`}</span></div>
            <p className="mt-1">{r.descricao}</p>
            {r.url_evidencia_storage && <button type="button" onClick={() => ver(r)} className="mt-1 text-xs underline">📎 Ver evidência</button>}
          </li>
        ))}
      </ul>
    </main>
  );
}
