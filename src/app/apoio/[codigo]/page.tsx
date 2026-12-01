"use client";

import { use, useEffect, useState } from "react";
import { HeartHandshake } from "lucide-react";
import { Aviso } from "@/components/ui";
import { criarClienteNavegador } from "@/lib/supabase/client";

export default function PedidoApoio({ params }: { params: Promise<{ codigo: string }> }) {
  const { codigo } = use(params);
  const [sb] = useState(() => criarClienteNavegador());
  const [empresa, setEmpresa] = useState<string | null | undefined>(undefined);
  const [f, setF] = useState({ nome: "", contato: "", motivo: "" });
  const [estado, setEstado] = useState<"form" | "enviando" | "ok">("form");
  const [erro, setErro] = useState<string | null>(null);
  useEffect(() => {
    sb.rpc("empresa_publica", { p_codigo: codigo }).then(({ data }) => setEmpresa((data as { empresa: string }[] | null)?.[0]?.empresa ?? null));
  }, [sb, codigo]);

  if (empresa === undefined) return <main className="py-24 text-center text-muted">Carregando…</main>;
  if (empresa === null) return <main className="mx-auto max-w-md px-4 py-24 text-center"><h1 className="text-2xl">Endereço inválido</h1><p className="mt-2 text-muted">Confira o link no cartaz.</p></main>;

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    setEstado("enviando");
    const { error } = await sb.rpc("solicitar_acolhimento", { p_codigo: codigo, p_nome: f.nome, p_contato: f.contato, p_motivo: f.motivo });
    if (error) { setErro(error.message); setEstado("form"); } else setEstado("ok");
  }
  const campo = "mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2.5";

  return (
    <main className="mx-auto max-w-xl space-y-6 px-4 py-10">
      <HeartHandshake size={36} className="text-acc-ink" />
      <h1 className="text-3xl">Preciso de apoio psicológico</h1>
      <p className="text-muted">Canal de escuta de {empresa}. O pedido vai direto para a clínica parceira, que entra em contato com você. A empresa não recebe seu nome, contato ou motivo.</p>
      {estado === "ok" ? (
        <Aviso>Pedido recebido. A clínica entra em contato em até 2 dias úteis. Se precisar falar com alguém agora, ligue 188 (CVV), gratuito e 24 horas. Em emergência, 192 (SAMU).</Aviso>
      ) : (
        <form onSubmit={enviar} className="card space-y-3 p-6">
          <label className="block text-sm">Como quer ser chamado(a)<input required minLength={2} value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} className={campo} /></label>
          <label className="block text-sm">Telefone, WhatsApp ou e-mail<input required minLength={5} value={f.contato} onChange={(e) => setF({ ...f, contato: e.target.value })} className={campo} /></label>
          <label className="block text-sm">Quer contar um pouco? (opcional)<textarea rows={3} maxLength={500} value={f.motivo} onChange={(e) => setF({ ...f, motivo: e.target.value })} className={campo} /></label>
          {erro && <p className="text-sm" style={{ color: "var(--risco-critico)" }}>{erro}</p>}
          <button disabled={estado === "enviando"} className="btn w-full justify-center">{estado === "enviando" ? "Enviando…" : "Pedir contato da clínica"}</button>
          <p className="text-xs text-muted">Precisa falar com alguém agora? CVV 188, gratuito, 24 horas. Emergência: SAMU 192.</p>
        </form>
      )}
    </main>
  );
}
