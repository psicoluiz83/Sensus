"use client";

import type { Session } from "@supabase/supabase-js";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { criarClienteNavegador } from "@/lib/supabase/client";

export type Papel = "SUPER_ADMIN" | "PSICOLOGO" | "GESTOR_RH" | "LIDER";

export interface Perfil {
  id: string;
  tenant_id: string | null;
  clinica_id: string | null;
  role: Papel;
  nome: string;
  email: string;
  crp_registro: string | null;
  ativo: boolean;
  ghes_liderados: string[];
}

export interface Solicitacao {
  id: string;
  status: "PENDENTE" | "APROVADA" | "RECUSADA";
  perfil_desejado: string;
  nome: string;
  organizacao: string | null;
  created_at: string;
}

interface Ctx {
  sb: ReturnType<typeof criarClienteNavegador>;
  carregando: boolean;
  sessao: Session | null;
  perfil: Perfil | null;
  solicitacao: Solicitacao | null;
  recarregar: () => Promise<void>;
  sair: () => Promise<void>;
}

const AuthCtx = createContext<Ctx | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const sb = useMemo(() => criarClienteNavegador(), []);
  const [carregando, setCarregando] = useState(true);
  const [sessao, setSessao] = useState<Session | null>(null);
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [solicitacao, setSolicitacao] = useState<Solicitacao | null>(null);

  const carregarPerfil = useCallback(
    async (s: Session | null) => {
      if (!s) {
        setPerfil(null);
        setSolicitacao(null);
        return;
      }
      const [{ data: p }, { data: sol }] = await Promise.all([
        sb.from("users").select("*").eq("id", s.user.id).maybeSingle(),
        sb.from("solicitacoes_acesso").select("id,status,perfil_desejado,nome,organizacao,created_at").eq("user_id", s.user.id).maybeSingle(),
      ]);
      setPerfil((p as Perfil) ?? null);
      setSolicitacao((sol as Solicitacao) ?? null);
    },
    [sb],
  );

  useEffect(() => {
    let vivo = true;
    sb.auth.getSession().then(async ({ data }) => {
      if (!vivo) return;
      setSessao(data.session);
      await carregarPerfil(data.session);
      setCarregando(false);
    });
    const { data: sub } = sb.auth.onAuthStateChange((_ev, s) => {
      setSessao(s);
      carregarPerfil(s);
    });
    return () => {
      vivo = false;
      sub.subscription.unsubscribe();
    };
  }, [sb, carregarPerfil]);

  const valor: Ctx = {
    sb,
    carregando,
    sessao,
    perfil,
    solicitacao,
    recarregar: () => carregarPerfil(sessao),
    sair: async () => {
      await sb.auth.signOut();
      window.location.href = "/entrar";
    },
  };
  return <AuthCtx.Provider value={valor}>{children}</AuthCtx.Provider>;
}

export function useAuth() {
  const c = useContext(AuthCtx);
  if (!c) throw new Error("useAuth fora do AuthProvider");
  return c;
}

export const ROTULO_PAPEL: Record<Papel, string> = {
  SUPER_ADMIN: "Super Admin",
  PSICOLOGO: "Psicólogo(a)",
  GESTOR_RH: "Gestor(a) RH / SST",
  LIDER: "Liderança",
};

/** Mensagem legível para erros do Supabase/PostgREST. */
export function msgErro(e: unknown): string {
  const m = (e as { message?: string })?.message ?? String(e);
  if (/Invalid login credentials/i.test(m)) return "E-mail ou senha incorretos.";
  if (/User already registered/i.test(m)) return "Este e-mail já tem conta. Use Entrar ou Esqueci a senha.";
  if (/Password should be at least/i.test(m)) return "A senha precisa ter pelo menos 10 caracteres.";
  if (/rate limit/i.test(m)) return "Muitas tentativas em pouco tempo. Aguarde alguns minutos.";
  if (/row-level security|permission denied/i.test(m)) return "Você não tem permissão para esta ação.";
  return m;
}
