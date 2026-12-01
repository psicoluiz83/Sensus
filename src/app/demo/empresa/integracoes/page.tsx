"use client";

import { PainelIntegracoes } from "@/components/modulos/Integracoes";
import { CabecalhoPagina, Pagina } from "@/components/Shell";
import { dataBR } from "@/lib/dados";
import { useDemo } from "@/lib/demo/estado";
import { EMPRESA_DEMO } from "@/lib/demo/gerador";

export default function IntegracoesDemo() {
  const { resultados, estado } = useDemo();
  const notas = new Map(Object.entries(estado.ajustes).map(([k, a]) => [k, { justificativa: a.justificativa, parecer: estado.pareceres[k] ?? null }]));
  return (
    <Pagina>
      <CabecalhoPagina grupo="Resultados para fora" titulo="Integração com SST e PGR" descricao="Leve o inventário psicossocial e o plano de ação para o PGR da empresa e para o software de SST, sem redigitar." />
      <PainelIntegracoes dados={{
        empresa: { nome: EMPRESA_DEMO.nome, cnpj: EMPRESA_DEMO.cnpj }, campanha: EMPRESA_DEMO.campanha, resultados, notas,
        plano: estado.plano.map((p) => ({ oQue: p.oQue, porQue: p.porQue, quem: p.quem, quando: dataBR(p.quando), como: p.como, status: p.status, eficacia: p.eficacia ?? null })),
        assinatura: estado.assinatura ? { nome: estado.assinatura.nome, crp: estado.assinatura.crp, data: estado.assinatura.em, hash: estado.assinatura.hash } : null,
      }} />
    </Pagina>
  );
}
