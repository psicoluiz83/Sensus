"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { LogOut, UserRound } from "lucide-react";
import { BotaoTema } from "@/components/BotaoTema";
import { GuiaRota } from "@/components/GuiaRota";
import { Shell, type SecaoMenu } from "@/components/Shell";
import { Marca } from "@/components/ui";
import { ROTULO_PAPEL, msgErro, useAuth, type Papel } from "@/lib/auth";
import { menuAdmin, menuClinica, menuEmpresa, menuLider } from "@/lib/menus";
import { BloqueioPlano, GatePlano } from "@/components/Planos";
import type { Modulo } from "@/lib/planos";
import { usePathname } from "next/navigation";

const MENUS: Record<Papel, (m: Modulo[] | null) => SecaoMenu[]> = {
  SUPER_ADMIN: menuAdmin,
  GESTOR_RH: (m) => menuEmpresa("/app/empresa", { modulos: m }),
  PSICOLOGO: () => menuClinica("/app/clinica"),
  LIDER: (m) => menuLider("/app/lider", m),
};

export const INICIO: Record<Papel, string> = {
  SUPER_ADMIN: "/app/admin",
  GESTOR_RH: "/app/empresa",
  PSICOLOGO: "/app/clinica",
  LIDER: "/app/lider",
};

export function Guarda({ children }: { children: React.ReactNode }) {
  const { carregando, sessao, perfil } = useAuth();

  useEffect(() => {
    if (!carregando && !sessao) window.location.href = "/entrar";
  }, [carregando, sessao]);

  if (carregando || !sessao) return <main className="py-24 text-center text-muted">Carregando…</main>;
  if (!perfil) return <SolicitarAcesso />;
  if (!perfil.ativo) return <Mensagem titulo="Acesso desativado" texto="Seu acesso foi desativado. Fale com a Sagitas se achar que é um engano." />;

  return <Area>{children}</Area>;
}

/** Módulos do plano da empresa do usuário (null = todos). */
function usePlanoEmpresa() {
  const { sb, perfil } = useAuth();
  const [modulos, setModulos] = useState<Modulo[] | null>(null);
  useEffect(() => {
    if (!perfil?.tenant_id) return;
    sb.from("tenants").select("plano:planos(codigo, modulos)").eq("id", perfil.tenant_id).maybeSingle()
      .then(({ data }) => {
        const pl = (data as unknown as { plano: { modulos: Modulo[] } | { modulos: Modulo[] }[] | null } | null)?.plano;
        setModulos((Array.isArray(pl) ? pl[0]?.modulos : pl?.modulos) ?? null);
      });
  }, [sb, perfil?.tenant_id]);
  return modulos;
}

function Area({ children }: { children: React.ReactNode }) {
  const { perfil } = useAuth();
  const modulos = usePlanoEmpresa();
  const caminho = usePathname();
  if (!perfil) return null;
  const liderBloqueado = perfil.role === "LIDER" && modulos && !modulos.includes("lider") && caminho.startsWith("/app/lider") && !caminho.endsWith("/ajuda");
  return (
    <Shell
      secoes={MENUS[perfil.role](modulos)}
      contexto={
        <div className="rounded-xl bg-surface2 px-3 py-2.5 text-xs">
          <span className="block font-bold uppercase tracking-wider text-acc-ink">{ROTULO_PAPEL[perfil.role]}</span>
          <span className="mt-0.5 block truncate text-muted">{perfil.nome}</span>
        </div>
      }
      rodape={
        <div className="flex items-center gap-1">
          <Link href="/app/conta" className="flex flex-1 items-center gap-2 truncate rounded-lg px-2 py-1.5 text-sm text-muted hover:text-ink" title={perfil.email}>
            <UserRound size={17} aria-hidden /> Minha conta
          </Link>
          <BotaoTema />
          <SairBotao />
        </div>
      }
    >
      <GuiaRota />
      {liderBloqueado ? <BloqueioPlano modulo="lider" hrefPlanos="/planos" /> : (
        <GatePlano base="/app/empresa" modulos={perfil.role === "GESTOR_RH" ? modulos : null} hrefPlanos="/app/empresa/assinatura">{children}</GatePlano>
      )}
    </Shell>
  );
}

function SairBotao() {
  const { sair } = useAuth();
  return (
    <button type="button" onClick={sair} className="rounded-lg p-2 text-muted hover:text-ink" aria-label="Sair" title="Sair">
      <LogOut size={17} />
    </button>
  );
}

function Mensagem({ titulo, texto, children }: { titulo: string; texto: string; children?: React.ReactNode }) {
  const { sair } = useAuth();
  return (
    <main className="mx-auto max-w-lg px-4 py-20">
      <Marca />
      <h1 className="mt-8 text-2xl">{titulo}</h1>
      <p className="mt-3 text-muted">{texto}</p>
      {children}
      <button type="button" onClick={sair} className="mt-8 text-sm underline">Sair</button>
    </main>
  );
}

function SolicitarAcesso() {
  const { sb, sessao, solicitacao, recarregar } = useAuth();
  const [f, setF] = useState({ nome: "", perfil: "GESTOR_RH", organizacao: "", cnpj: "", crp: "", telefone: "", mensagem: "" });
  const [erro, setErro] = useState<string | null>(null);
  const [editar, setEditar] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    const { error } = await sb.rpc("solicitar_acesso", {
      p_nome: f.nome, p_perfil: f.perfil, p_organizacao: f.organizacao, p_cnpj: f.cnpj, p_crp: f.crp, p_telefone: f.telefone, p_mensagem: f.mensagem,
    });
    if (error) return setErro(msgErro(error));
    setEditar(false);
    await recarregar();
  }

  if (solicitacao && !editar) {
    const texto =
      solicitacao.status === "RECUSADA"
        ? "Sua solicitação não foi aprovada. Se quiser, revise os dados e envie de novo, ou fale com a Sagitas pelo WhatsApp (48) 92002-1874."
        : "Recebemos sua solicitação. A equipe da Sagitas confere os dados e libera o acesso; você recebe a confirmação por WhatsApp ou e-mail. Depois, é só voltar a esta página.";
    return (
      <Mensagem titulo={solicitacao.status === "RECUSADA" ? "Solicitação não aprovada" : "Acesso em análise"} texto={texto}>
        <div className="mt-6 flex gap-3">
          <button type="button" className="btn text-sm" onClick={() => recarregar()}>Verificar de novo</button>
          <button type="button" className="rounded-full border border-line px-4 py-2 text-sm" onClick={() => setEditar(true)}>Revisar dados</button>
        </div>
      </Mensagem>
    );
  }

  const campo = (k: keyof typeof f, rotulo: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="block text-sm">{rotulo}
      <input value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} className="mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2.5" {...extra} />
    </label>
  );

  return (
    <main className="mx-auto max-w-lg px-4 py-12">
      <Marca />
      <h1 className="mt-8 text-2xl">Solicitar acesso</h1>
      <p className="mt-2 text-sm text-muted">Conta criada para {sessao?.user.email}. Conte quem você é para liberarmos o perfil certo.</p>
      <form onSubmit={enviar} className="card mt-6 space-y-3 p-6">
        {campo("nome", "Nome completo", { required: true, minLength: 3 })}
        <label className="block text-sm">Perfil
          <select value={f.perfil} onChange={(e) => setF({ ...f, perfil: e.target.value })} className="mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2.5">
            <option value="GESTOR_RH">RH, SESMT ou SST de uma empresa</option>
            <option value="PSICOLOGO">Psicólogo(a) de clínica parceira</option>
            <option value="LIDER">Liderança de equipe</option>
            <option value="OUTRO">Outro</option>
          </select>
        </label>
        {campo("organizacao", f.perfil === "PSICOLOGO" ? "Clínica" : "Empresa", { required: true })}
        {campo("cnpj", "CNPJ")}
        {f.perfil === "PSICOLOGO" && campo("crp", "CRP (ex.: 12/34567)", { required: true, pattern: "\\d{2}/\\d{3,6}" })}
        {campo("telefone", "WhatsApp", { required: true })}
        <label className="block text-sm">Mensagem (opcional)
          <textarea value={f.mensagem} onChange={(e) => setF({ ...f, mensagem: e.target.value })} rows={3} className="mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2.5" />
        </label>
        {erro && <p className="text-sm" style={{ color: "var(--risco-critico)" }}>{erro}</p>}
        <button className="btn w-full justify-center">Enviar solicitação</button>
      </form>
    </main>
  );
}
