"use client";

import { createContext, useContext } from "react";
import { Aviso } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { ok, useCarga, type Campanha, type Ghe, type Tenant } from "@/lib/dados";

interface Ctx {
  tenant: Tenant;
  ghes: Ghe[];
  campanhas: Campanha[];
  recarregar: () => Promise<void>;
}
const EmpresaCtx = createContext<Ctx | null>(null);

export function EmpresaProvider({ children }: { children: React.ReactNode }) {
  const { sb, perfil } = useAuth();
  const { dados, erro, recarregar } = useCarga(async () => {
    if (!perfil?.tenant_id) throw new Error("Seu perfil não está ligado a uma empresa.");
    const [t, g, c] = await Promise.all([
      sb.from("tenants").select("*").eq("id", perfil.tenant_id).single(),
      sb.from("ghes").select("*").eq("tenant_id", perfil.tenant_id).order("nome_setor"),
      sb.from("campanhas_avaliacao").select("*").eq("tenant_id", perfil.tenant_id).order("created_at", { ascending: false }),
    ]);
    return { tenant: ok(t) as Tenant, ghes: ok(g) as Ghe[], campanhas: ok(c) as Campanha[] };
  }, [sb, perfil?.tenant_id]);

  if (erro) return <main className="mx-auto max-w-3xl px-4 py-10"><Aviso tom="alerta">{erro}</Aviso></main>;
  if (!dados) return <main className="py-24 text-center text-muted">Carregando…</main>;
  return <EmpresaCtx.Provider value={{ ...dados, recarregar }}>{children}</EmpresaCtx.Provider>;
}

export function useEmpresa() {
  const c = useContext(EmpresaCtx);
  if (!c) throw new Error("useEmpresa fora do EmpresaProvider");
  return c;
}
