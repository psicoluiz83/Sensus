"use client";

import { useEffect, useMemo, useState } from "react";
import { Logo } from "@/components/ui";
import { msgErro } from "@/lib/auth";
import { criarClienteNavegador } from "@/lib/supabase/client";

export default function Redefinir() {
  const sb = useMemo(() => criarClienteNavegador(), []);
  const [pronto, setPronto] = useState(false);
  const [senha, setSenha] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    const code = new URLSearchParams(location.search).get("code");
    (code ? sb.auth.exchangeCodeForSession(code) : sb.auth.getSession()).finally(() => setPronto(true));
  }, [sb]);

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await sb.auth.updateUser({ password: senha });
    if (error) return setMsg(msgErro(error));
    window.location.href = "/app";
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4">
      <div className="mb-6 flex items-center gap-2 font-display text-xl font-extrabold"><Logo /> Sensus</div>
      <form onSubmit={salvar} className="card space-y-3 p-6">
        <h1 className="text-2xl">Nova senha</h1>
        {!pronto ? <p className="text-muted">Validando o link…</p> : (
          <>
            <input type="password" minLength={10} required value={senha} onChange={(e) => setSenha(e.target.value)} placeholder="Mínimo de 10 caracteres" className="w-full rounded-lg border border-line bg-bg px-3 py-2.5" />
            {msg && <p className="text-sm" style={{ color: "var(--risco-critico)" }}>{msg}</p>}
            <button className="btn w-full justify-center">Salvar e entrar</button>
          </>
        )}
      </form>
    </main>
  );
}
