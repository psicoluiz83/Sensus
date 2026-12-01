"use client";

import { useState } from "react";
import { HeartHandshake } from "lucide-react";
import { Aviso } from "@/components/ui";
import { useDemo } from "@/lib/demo/estado";
import { EMPRESA_DEMO } from "@/lib/demo/gerador";

export default function ApoioDemo() {
  const { novoAcolhimento } = useDemo();
  const [f, setF] = useState({ nome: "", contato: "", motivo: "" });
  const [ok, setOk] = useState(false);
  const campo = "mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2.5";
  return (
    <main className="mx-auto max-w-xl space-y-6 px-4 py-10">
      <HeartHandshake size={36} className="text-acc-ink" />
      <h1 className="text-3xl">Preciso de apoio psicológico</h1>
      <p className="text-muted">Canal de escuta de {EMPRESA_DEMO.nome}. O pedido vai direto para a clínica parceira, que entra em contato. A empresa não recebe seu nome, contato ou motivo.</p>
      {ok ? (
        <Aviso>Pedido recebido. Na demonstração, ele já aparece no perfil Clínica parceira, em Canal de escuta. No sistema real, a clínica entra em contato em até 2 dias úteis. Precisa falar agora? CVV 188.</Aviso>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); novoAcolhimento(f); setOk(true); }} className="card space-y-3 p-6">
          <label className="block text-sm">Como quer ser chamado(a)<input required minLength={2} value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} className={campo} /></label>
          <label className="block text-sm">Telefone, WhatsApp ou e-mail<input required minLength={5} value={f.contato} onChange={(e) => setF({ ...f, contato: e.target.value })} className={campo} /></label>
          <label className="block text-sm">Quer contar um pouco? (opcional)<textarea rows={3} maxLength={500} value={f.motivo} onChange={(e) => setF({ ...f, motivo: e.target.value })} className={campo} /></label>
          <button className="btn w-full justify-center">Pedir contato da clínica</button>
          <p className="text-xs text-muted">Versão de teste: use dados fictícios. Precisa falar com alguém agora? CVV 188. Emergência: SAMU 192.</p>
        </form>
      )}
    </main>
  );
}
