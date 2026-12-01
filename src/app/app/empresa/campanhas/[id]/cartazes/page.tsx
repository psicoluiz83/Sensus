"use client";

import { use } from "react";
import { QR } from "@/components/QR";
import { useAuth } from "@/lib/auth";
import { ok, useCarga } from "@/lib/dados";
import { useEmpresa } from "../../../contexto";

/** Cartazes A4 com QR Code por setor, para imprimir e afixar. */
export default function Cartazes({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { sb } = useAuth();
  const { tenant, ghes, campanhas } = useEmpresa();
  const camp = campanhas.find((c) => c.id === id);
  const { dados } = useCarga(async () => ok(await sb.from("links_coleta").select("ghe_id,token").eq("campanha_id", id).eq("ativo", true)) as { ghe_id: string; token: string }[], [sb, id]);
  const base = typeof window !== "undefined" ? location.origin : "https://sensus.sagitas.com.br";

  return (
    <main className="mx-auto max-w-4xl px-4 py-6">
      <div className="mb-4 flex items-center justify-between print:hidden">
        <p className="text-sm text-muted">{dados?.length ?? 0} cartaz(es). Use “Imprimir” e escolha A4.</p>
        <button type="button" onClick={() => window.print()} className="btn text-sm">Imprimir</button>
      </div>
      {dados?.map((l) => {
        const g = ghes.find((x) => x.id === l.ghe_id);
        return (
          <section key={l.token} className="mx-auto mb-8 flex min-h-[26cm] max-w-[19cm] flex-col items-center justify-center gap-6 rounded-2xl border border-line bg-white p-10 text-center text-neutral-900 [break-after:page] print:mb-0 print:rounded-none print:border-0">
            <p className="text-sm uppercase tracking-widest text-neutral-500">{tenant.nome_fantasia ?? tenant.razao_social}</p>
            <h1 className="text-4xl font-extrabold" style={{ fontFamily: "Arial" }}>Como está o seu trabalho?</h1>
            <p className="max-w-md text-lg">Responda à pesquisa sobre as condições de trabalho do setor <b>{g?.nome_setor}</b>. É anônima: ninguém da empresa vê o que você respondeu.</p>
            <QR texto={`${base}/r/${l.token}`} tamanho={300} rotulo={`QR Code do setor ${g?.nome_setor}`} />
            <p className="text-base">Aponte a câmera do celular para o código. Leva cerca de {camp?.tipo === "COMPLETA" ? "12" : "3"} minutos.</p>
            <p className="text-sm text-neutral-600">Disponível em português, espanhol, francês e crioulo haitiano, com leitura em voz alta e Libras.<br />Precisa de apoio? Dentro da pesquisa há um botão para falar, em sigilo, com a clínica de psicologia.</p>
            <p className="break-all font-mono text-xs text-neutral-400">{base}/r/{l.token}</p>
          </section>
        );
      })}
    </main>
  );
}
