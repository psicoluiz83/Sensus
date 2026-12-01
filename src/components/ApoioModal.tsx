"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Botão fixo "Preciso de apoio psicológico" e modal confidencial.
 * O pedido vai só para a clínica, sem qualquer vínculo com as respostas.
 */
export function BotaoApoio({ onEnviar, modoTeste, rotulo = "Preciso de apoio psicológico" }: { onEnviar: (d: { nome: string; contato: string; motivo: string }) => Promise<void>; modoTeste: boolean; rotulo?: string }) {
  const [aberto, setAberto] = useState(false);
  const [nome, setNome] = useState("");
  const [contato, setContato] = useState("");
  const [motivo, setMotivo] = useState("");
  const [estado, setEstado] = useState<"form" | "enviando" | "ok" | "erro">("form");
  const dialogo = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = dialogo.current;
    if (!d) return;
    if (aberto && !d.open) d.showModal();
    if (!aberto && d.open) d.close();
  }, [aberto]);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEstado("enviando");
    try {
      await onEnviar({ nome, contato, motivo });
      setEstado("ok");
    } catch {
      setEstado("erro");
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setAberto(true)}
        className="fixed bottom-4 left-4 z-40 sm:left-auto sm:right-4 flex items-center gap-2 rounded-full px-5 py-3 text-sm font-bold shadow-lg"
        style={{ background: "var(--sensus)", color: "#fff" }}
      >
        <span aria-hidden>♥</span> {rotulo}
      </button>
      <dialog
        ref={dialogo}
        onClose={() => setAberto(false)}
        className="m-auto w-[min(92vw,520px)] rounded-2xl border border-line bg-surface p-0 text-ink backdrop:bg-black/60"
      >
        <div className="p-6">
          <div className="flex items-start justify-between gap-4">
            <h2 className="text-xl">Canal de escuta</h2>
            <button type="button" onClick={() => setAberto(false)} aria-label="Fechar" className="text-2xl leading-none text-muted">×</button>
          </div>
          {estado === "ok" ? (
            <div className="mt-4 space-y-3 text-sm">
              <p className="text-base font-semibold">Pedido enviado à clínica.</p>
              <p>Um psicólogo da clínica parceira vai entrar em contato pelo meio que você informou. A empresa não recebe este pedido.</p>
              {modoTeste && <p className="text-muted">Esta é uma versão de teste. O pedido não chega a um psicólogo de verdade.</p>}
              <Emergencia />
            </div>
          ) : (
            <form onSubmit={enviar} className="mt-4 space-y-3 text-sm">
              <p className="text-muted">
                Este pedido vai direto para a clínica parceira, e só um psicólogo vai lê-lo. Ele não tem ligação com as suas respostas ao questionário, e a empresa não tem acesso.
              </p>
              {modoTeste && (
                <p className="rounded-lg bg-surface2 px-3 py-2">
                  <b>Versão de teste.</b> Não use para um pedido real: nenhum psicólogo acompanha este canal na demonstração.
                </p>
              )}
              <label className="block">
                Como podemos te chamar
                <input required minLength={2} value={nome} onChange={(e) => setNome(e.target.value)} className="mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2" />
              </label>
              <label className="block">
                Telefone, WhatsApp ou e-mail
                <input required minLength={5} value={contato} onChange={(e) => setContato(e.target.value)} className="mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2" />
              </label>
              <label className="block">
                Se quiser, conte em poucas palavras o motivo (opcional)
                <textarea maxLength={500} rows={3} value={motivo} onChange={(e) => setMotivo(e.target.value)} className="mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2" />
              </label>
              {estado === "erro" && <p style={{ color: "var(--risco-critico)" }}>Não foi possível enviar agora. Tente de novo em instantes.</p>}
              <button type="submit" disabled={estado === "enviando"} className="btn w-full justify-center">
                {estado === "enviando" ? "Enviando..." : "Enviar pedido à clínica"}
              </button>
              <Emergencia />
            </form>
          )}
        </div>
      </dialog>
    </>
  );
}

function Emergencia() {
  return (
    <p className="rounded-lg border border-line px-3 py-2 text-xs text-muted">
      Se você está em sofrimento intenso ou pensa em se machucar, não espere: ligue <b className="text-ink">188</b> (CVV, 24 horas, gratuito) ou{" "}
      <b className="text-ink">192</b> (SAMU), ou procure o CAPS ou a UPA mais próxima.
    </p>
  );
}
