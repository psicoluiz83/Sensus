"use client";

import { Cartao } from "@/components/ui";
import { ROTULO_PAPEL, msgErro, useAuth, type Perfil } from "@/lib/auth";
import { ok, useCarga, type Clinica, type Tenant } from "@/lib/dados";
import { CabecalhoPagina } from "@/components/Shell";

export default function Usuarios() {
  const { sb, perfil: eu } = useAuth();
  const { dados, recarregar } = useCarga(async () => {
    const [u, t, c] = await Promise.all([
      sb.from("users").select("*").order("nome"),
      sb.from("tenants").select("id,razao_social,nome_fantasia"),
      sb.from("clinicas_parceiras").select("id,razao_social,nome_fantasia"),
    ]);
    return { users: ok(u) as Perfil[], tenants: ok(t) as Tenant[], clinicas: ok(c) as Clinica[] };
  }, [sb]);

  async function alternar(u: Perfil) {
    if (u.id === eu?.id) return alert("Você não pode desativar o próprio acesso.");
    const { error } = await sb.from("users").update({ ativo: !u.ativo }).eq("id", u.id);
    if (error) alert(msgErro(error));
    recarregar();
  }

  const org = (u: Perfil) =>
    u.tenant_id
      ? dados?.tenants.find((t) => t.id === u.tenant_id)?.nome_fantasia ?? dados?.tenants.find((t) => t.id === u.tenant_id)?.razao_social
      : u.clinica_id
        ? dados?.clinicas.find((c) => c.id === u.clinica_id)?.nome_fantasia ?? dados?.clinicas.find((c) => c.id === u.clinica_id)?.razao_social
        : "Sagitas";

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <CabecalhoPagina grupo="Administração" titulo="Usuários" />
      <Cartao>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="text-left text-xs text-muted"><tr><th className="py-2">Nome</th><th>E-mail</th><th>Perfil</th><th>Organização</th><th /></tr></thead>
            <tbody>
              {dados?.users.map((u) => (
                <tr key={u.id} className="border-t border-line">
                  <td className="py-2">{u.nome}</td><td>{u.email}</td><td>{ROTULO_PAPEL[u.role]}{u.crp_registro ? ` · CRP ${u.crp_registro}` : ""}</td><td>{org(u)}</td>
                  <td className="text-right"><button type="button" onClick={() => alternar(u)} className="rounded-full border border-line px-3 py-1 text-xs">{u.ativo ? "Desativar" : "Reativar"}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-muted">Para mudar perfil, empresa ou equipes de um usuário, peça que ele envie uma nova solicitação pela conta dele, ou aprove de novo em Acessos.</p>
      </Cartao>
    </main>
  );
}
