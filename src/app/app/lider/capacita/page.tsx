"use client";

import { CatalogoCursos } from "@/components/modulos/Capacita";
import { CabecalhoPagina, Pagina } from "@/components/Shell";
import { Aviso } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { ok, useCarga } from "@/lib/dados";

export default function CapacitaLider() {
  const { sb, perfil } = useAuth();
  const { dados } = useCarga(async () => ok(await sb.from("tenants").select("codigo_acolhimento").eq("id", perfil!.tenant_id!).single()) as { codigo_acolhimento: string }, [sb, perfil?.tenant_id]);
  return (
    <Pagina largura="max-w-5xl">
      <CabecalhoPagina grupo="Desenvolvimento" titulo="Cursos para líderes" descricao="Comece por Liderança que cuida. Ao concluir, o certificado vale como evidência da capacitação da empresa." />
      {dados ? <CatalogoCursos href={(id) => `/capacita/${dados.codigo_acolhimento}/${id}`} filtro={["LIDERANCA", "ASSEDIO", "SAUDE_MENTAL"]} /> : <Aviso>Carregando…</Aviso>}
    </Pagina>
  );
}
