"use client";

import { MeuPlano, type UsoPlano } from "@/components/MeuPlano";
import { CabecalhoPagina, Pagina } from "@/components/Shell";
import { Aviso } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { ok, useCarga } from "@/lib/dados";
import { planoPorCodigo, type CodigoPlano } from "@/lib/planos";
import { useEmpresa } from "../contexto";

export default function AssinaturaEmpresa() {
  const { sb } = useAuth();
  const { tenant } = useEmpresa();
  const { dados, erro } = useCarga(async () => {
    const [t, u] = await Promise.all([
      sb.from("tenants").select("plano:planos(codigo)").eq("id", tenant.id).single(),
      sb.rpc("uso_plano", { p_tenant: tenant.id }),
    ]);
    const pl = (ok(t) as unknown as { plano: { codigo: CodigoPlano } | { codigo: CodigoPlano }[] | null }).plano;
    return { codigo: (Array.isArray(pl) ? pl[0]?.codigo : pl?.codigo) ?? null, uso: ok(u) as UsoPlano };
  }, [sb, tenant.id]);
  return (
    <Pagina>
      <CabecalhoPagina grupo="Conta" titulo="Meu plano" descricao="O que está incluído no seu plano, quanto já foi usado e o que cada plano libera." />
      {erro && <Aviso tom="alerta">{erro}</Aviso>}
      {dados && <MeuPlano codigo={dados.codigo} uso={dados.uso} rotuloEscolher="Solicitar mudança"
        onEscolher={(c) => window.open(`https://wa.me/5548920021874?text=${encodeURIComponent(`Olá! Quero mudar o plano do Sensus da empresa ${tenant.nome_fantasia ?? tenant.razao_social} para o ${planoPorCodigo.get(c)!.nome}.`)}`, "_blank")} />}
    </Pagina>
  );
}
