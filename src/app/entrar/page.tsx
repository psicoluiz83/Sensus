"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Logo } from "@/components/ui";
import { msgErro } from "@/lib/auth";
import { criarClienteNavegador } from "@/lib/supabase/client";

type Modo = "entrar" | "criar" | "recuperar" | "mfa";

export default function Entrar() {
  const sb = useMemo(() => criarClienteNavegador(), []);
  const [modo, setModo] = useState<Modo>("entrar");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [codigo, setCodigo] = useState("");
  const [msg, setMsg] = useState<{ tipo: "erro" | "ok"; texto: string } | null>(null);
  const [ocupado, setOcupado] = useState(false);

  async function exec(f: () => Promise<void>) {
    setOcupado(true);
    setMsg(null);
    try {
      await f();
    } catch (e) {
      setMsg({ tipo: "erro", texto: msgErro(e) });
    } finally {
      setOcupado(false);
    }
  }

  async function depoisDoLogin() {
    const { data } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
    if (data && data.nextLevel === "aal2" && data.currentLevel !== "aal2") {
      setModo("mfa");
      return;
    }
    window.location.href = "/app";
  }

  const enviar = (e: React.FormEvent) => {
    e.preventDefault();
    exec(async () => {
      if (modo === "entrar") {
        const { error } = await sb.auth.signInWithPassword({ email, password: senha });
        if (error) throw error;
        await depoisDoLogin();
      } else if (modo === "criar") {
        const { data, error } = await sb.auth.signUp({ email, password: senha, options: { emailRedirectTo: `${location.origin}/app` } });
        if (error) throw error;
        if (data.session) window.location.href = "/app";
        else setMsg({ tipo: "ok", texto: "Conta criada. Confira seu e-mail para confirmar e depois entre." });
      } else if (modo === "recuperar") {
        const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/redefinir` });
        if (error) throw error;
        setMsg({ tipo: "ok", texto: "Se o e-mail tiver conta, você vai receber um link para criar uma nova senha." });
      } else if (modo === "mfa") {
        const { data: fs, error: e1 } = await sb.auth.mfa.listFactors();
        if (e1) throw e1;
        const fator = fs.totp.find((f) => f.status === "verified");
        if (!fator) throw new Error("Nenhum autenticador encontrado.");
        const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: fator.id, code: codigo.trim() });
        if (error) throw new Error("Código inválido. Confira o horário do celular e tente de novo.");
        window.location.href = "/app";
      }
    });
  };

  const titulos: Record<Modo, string> = { entrar: "Entrar", criar: "Criar conta", recuperar: "Recuperar senha", mfa: "Verificação em duas etapas" };

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-10">
      <Link href="/" className="mb-8 flex items-center gap-2 font-display text-xl font-extrabold"><Logo /> Sensus</Link>
      <div className="card p-6">
        <h1 className="text-2xl">{titulos[modo]}</h1>
        {modo === "criar" && <p className="mt-2 text-sm text-muted">Depois de criar a conta, você informa seu perfil (RH, clínica ou liderança) e a Sagitas libera o acesso.</p>}
        {modo === "mfa" && <p className="mt-2 text-sm text-muted">Digite o código de 6 dígitos do seu aplicativo autenticador.</p>}
        <form onSubmit={enviar} className="mt-5 space-y-3">
          {modo !== "mfa" && (
            <label className="block text-sm">E-mail
              <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2.5" />
            </label>
          )}
          {(modo === "entrar" || modo === "criar") && (
            <label className="block text-sm">Senha {modo === "criar" && <span className="text-muted">(mínimo de 10 caracteres)</span>}
              <input type="password" required minLength={modo === "criar" ? 10 : 1} autoComplete={modo === "criar" ? "new-password" : "current-password"} value={senha} onChange={(e) => setSenha(e.target.value)} className="mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2.5" />
            </label>
          )}
          {modo === "mfa" && (
            <input inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" required value={codigo} onChange={(e) => setCodigo(e.target.value)} className="w-full rounded-lg border border-line bg-bg px-3 py-3 text-center font-mono text-2xl tracking-[.4em]" aria-label="Código" />
          )}
          {msg && <p className="text-sm" style={{ color: msg.tipo === "erro" ? "var(--risco-critico)" : "var(--risco-baixo)" }}>{msg.texto}</p>}
          <button type="submit" disabled={ocupado} className="btn w-full justify-center">{ocupado ? "Aguarde…" : titulos[modo]}</button>
        </form>
        {modo !== "mfa" && (
          <div className="mt-5 flex flex-wrap justify-between gap-2 text-sm">
            {modo !== "entrar" && <button type="button" onClick={() => { setModo("entrar"); setMsg(null); }} className="underline">Já tenho conta</button>}
            {modo !== "criar" && <button type="button" onClick={() => { setModo("criar"); setMsg(null); }} className="underline">Criar conta</button>}
            {modo !== "recuperar" && <button type="button" onClick={() => { setModo("recuperar"); setMsg(null); }} className="underline">Esqueci a senha</button>}
          </div>
        )}
      </div>
      <p className="mt-6 text-center text-xs text-muted">Quer só conhecer? <Link href="/demo" className="underline">Abra a demonstração</Link>, sem cadastro.</p>
    </main>
  );
}
