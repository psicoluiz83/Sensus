"use client";

import { useOrigem } from "@/lib/dados";

import { PainelEscutaEmpresa } from "@/components/modulos/Apoio";
import { CabecalhoPagina, Pagina } from "@/components/Shell";
import { useDemo } from "@/lib/demo/estado";
import { ESCUTA_HISTORICO } from "@/lib/demo/modulosDemo";

export default function EscutaDemo() {
  const origem = useOrigem();
  const { estado } = useDemo();
  const agora = new Date();
  const ind = [estado.acolhimentos.length, ...ESCUTA_HISTORICO].map((n, i) => {
    const d = new Date(agora.getFullYear(), agora.getMonth() - i, 1);
    const sup = (x: number) => (x >= 1 && x <= 2 ? null : x);
    return { mes: d.toISOString().slice(0, 10), pedidos: sup(n), atendidos: sup(i === 0 ? estado.acolhimentos.filter((a) => ["ATENDIDA", "ENCAMINHADA", "ENCERRADA"].includes(a.status)).length : Math.max(0, n - 1)) };
  });
  const link = `${origem}/demo/colaborador/apoio`;
  return (
    <Pagina>
      <CabecalhoPagina grupo="Saúde e prevenção" titulo="Canal de escuta psicológica" descricao="Pedidos de apoio vão direto para a clínica parceira. A empresa acompanha só os números, para dimensionar a demanda sem expor ninguém." />
      <PainelEscutaEmpresa indicadores={ind} link={link} />
    </Pagina>
  );
}
