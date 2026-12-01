"use client";

import { useState } from "react";
import { ConsultaDenuncia, FormDenuncia } from "@/components/modulos/Denuncias";
import { Aviso } from "@/components/ui";
import { useCanalDemo } from "@/lib/demo/acoes";
import { EMPRESA_DEMO } from "@/lib/demo/gerador";

export default function DenunciaDemo() {
  const canal = useCanalDemo();
  const [aba, setAba] = useState<"nova" | "acompanhar">("nova");
  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-10">
      <div>
        <span className="eyebrow">Canal de denúncias</span>
        <h1 className="mt-3 text-3xl">{EMPRESA_DEMO.nome}</h1>
        <p className="mt-2 text-muted">Relate situações de assédio moral ou sexual, discriminação e violência no trabalho. Você não precisa se identificar e pode acompanhar a apuração com protocolo e senha.</p>
      </div>
      <Aviso>Versão de teste: use um relato fictício. Ele aparece para quem apura (a clínica, ou o RH se a empresa escolher a comissão interna). Para testar o acompanhamento, use o protocolo SNS-7F3A21C0 com a senha demo-1234.</Aviso>
      <div className="flex gap-2" role="tablist">
        {([["nova", "Fazer uma denúncia"], ["acompanhar", "Acompanhar"]] as const).map(([id, r]) => (
          <button key={id} role="tab" aria-selected={aba === id} type="button" onClick={() => setAba(id)} className="rounded-full px-4 py-2 text-sm font-semibold"
            style={{ background: aba === id ? "var(--acc-soft)" : "var(--surface2)", color: aba === id ? "var(--acc-ink)" : "var(--muted)" }}>{r}</button>
        ))}
      </div>
      {aba === "nova" ? <FormDenuncia empresa={EMPRESA_DEMO.nome} onEnviar={canal.registrar} /> : <ConsultaDenuncia onConsultar={canal.consultar} onMensagem={canal.mensagem} />}
    </main>
  );
}
