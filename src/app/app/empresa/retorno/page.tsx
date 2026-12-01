"use client";

import { PainelRetorno } from "@/components/modulos/Retorno";
import { CabecalhoPagina, Pagina } from "@/components/Shell";
import { Aviso } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { useCarga } from "@/lib/dados";
import { carregarRetornosEmpresa } from "@/lib/modulosDb";
import { useEmpresa } from "../contexto";

export default function RetornoEmpresa() {
  const { sb } = useAuth();
  const { tenant } = useEmpresa();
  const { dados, erro, recarregar } = useCarga(() => carregarRetornosEmpresa(sb, tenant.id), [sb, tenant.id]);
  return (
    <Pagina>
      <CabecalhoPagina grupo="Saúde e prevenção" titulo="Retorno ao trabalho" descricao="Planos de retorno após afastamento, conduzidos pela clínica parceira, com combinados de trabalho que o RH e a liderança acompanham." />
      {erro && <Aviso tom="alerta">{erro}</Aviso>}
      {dados && <PainelRetorno modo="empresa" retornos={dados} onCriar={async (r) => {
        const { error } = await sb.from("planos_retorno").insert({ tenant_id: tenant.id, nome_colaborador: r.nome_colaborador, setor: r.setor || null, data_afastamento: r.data_afastamento || null, data_retorno: r.data_retorno, adaptacoes: r.adaptacoes || null });
        if (error) return alert(error.message);
        await recarregar();
      }} />}
    </Pagina>
  );
}
