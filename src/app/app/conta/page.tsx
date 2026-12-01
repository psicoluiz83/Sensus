"use client";

import { useEffect, useState } from "react";
import { Cartao } from "@/components/ui";
import { ROTULO_PAPEL, msgErro, useAuth } from "@/lib/auth";
import { CabecalhoPagina } from "@/components/Shell";

interface Fator { id: string; status: string; friendly_name?: string | null }

export default function Conta() {
  const { sb, perfil, sair } = useAuth();
  const [fatores, setFatores] = useState<Fator[]>([]);
  const [novo, setNovo] = useState<{ id: string; qr: string; segredo: string } | null>(null);
  const [codigo, setCodigo] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  async function listar() {
    const { data } = await sb.auth.mfa.listFactors();
    setFatores((data?.totp ?? []) as Fator[]);
  }
  useEffect(() => {
    listar();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function ativar() {
    setMsg(null);
    // remove tentativas anteriores não verificadas
    for (const f of fatores.filter((x) => x.status !== "verified")) await sb.auth.mfa.unenroll({ factorId: f.id });
    const { data, error } = await sb.auth.mfa.enroll({ factorType: "totp", friendlyName: `Sensus ${new Date().toLocaleDateString("pt-BR")}` });
    if (error) return setMsg(msgErro(error));
    setNovo({ id: data.id, qr: data.totp.qr_code, segredo: data.totp.secret });
  }

  async function confirmar(e: React.FormEvent) {
    e.preventDefault();
    if (!novo) return;
    const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: novo.id, code: codigo.trim() });
    if (error) return setMsg("Código inválido. Confira o horário do celular e tente de novo.");
    setNovo(null);
    setCodigo("");
    setMsg("Verificação em duas etapas ativada. Ela será pedida nos próximos acessos.");
    listar();
  }

  async function remover(id: string) {
    if (!confirm("Desativar a verificação em duas etapas?")) return;
    const { error } = await sb.auth.mfa.unenroll({ factorId: id });
    if (error) return setMsg(msgErro(error));
    listar();
  }

  if (!perfil) return null;
  const ativo = fatores.some((f) => f.status === "verified");

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6">
      <CabecalhoPagina grupo="Conta" titulo="Minha conta" />
      <Cartao titulo="Dados">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
          <dt className="text-muted">Nome</dt><dd>{perfil.nome}</dd>
          <dt className="text-muted">E-mail</dt><dd>{perfil.email}</dd>
          <dt className="text-muted">Perfil</dt><dd>{ROTULO_PAPEL[perfil.role]}</dd>
          {perfil.crp_registro && (<><dt className="text-muted">CRP</dt><dd className="font-mono">{perfil.crp_registro}</dd></>)}
        </dl>
      </Cartao>
      <Cartao titulo="Verificação em duas etapas">
        <p className="text-sm text-muted">
          Recomendada para RH e obrigatória, na prática, para quem assina documentos: além da senha, o acesso pede um código do aplicativo autenticador (Google Authenticator, Microsoft Authenticator, Authy etc.).
        </p>
        {ativo ? (
          <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
            <span className="font-bold" style={{ color: "var(--risco-baixo)" }}>✓ Ativada</span>
            {fatores.filter((f) => f.status === "verified").map((f) => (
              <button key={f.id} type="button" onClick={() => remover(f.id)} className="rounded-full border border-line px-3 py-1.5">Desativar</button>
            ))}
          </div>
        ) : novo ? (
          <form onSubmit={confirmar} className="mt-4 space-y-3">
            <p className="text-sm">Escaneie o QR Code no aplicativo e digite o código gerado.</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={novo.qr} alt="QR Code para o aplicativo autenticador" className="h-44 w-44 rounded-lg bg-white p-2" />
            <p className="text-xs text-muted">Sem câmera? Digite a chave: <span className="break-all font-mono">{novo.segredo}</span></p>
            <input inputMode="numeric" pattern="\d{6}" required value={codigo} onChange={(e) => setCodigo(e.target.value)} className="w-40 rounded-lg border border-line bg-bg px-3 py-2 text-center font-mono text-xl tracking-widest" aria-label="Código" />
            <button className="btn ml-2">Confirmar</button>
          </form>
        ) : (
          <button type="button" onClick={ativar} className="btn mt-4 text-sm">Ativar</button>
        )}
        {msg && <p className="mt-3 text-sm">{msg}</p>}
      </Cartao>
      <button type="button" onClick={sair} className="rounded-full border border-line px-4 py-2 text-sm">Sair</button>
    </main>
  );
}
