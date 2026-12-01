"use client";

import { useOrigem } from "@/lib/dados";

import Link from "next/link";
import { QR } from "@/components/QR";
import { CabecalhoPagina, Pagina } from "@/components/Shell";
import { Cartao, Indicador } from "@/components/ui";
import { useDemo } from "@/lib/demo/estado";
import { EMPRESA_DEMO, PERFIS } from "@/lib/demo/gerador";

export default function CampanhasDemo() {
  const origem = useOrigem();
  const { saida, estado } = useDemo();
  const total = PERFIS.reduce((s, p) => s + p.ghe.totalColaboradoresAtivos, 0);
  const resp = saida.agrupamento.geral?.nRespondentes ?? 0;
  const link = `${origem}/demo/colaborador`;
  return (
    <Pagina>
      <CabecalhoPagina grupo="Diagnóstico" titulo="Campanhas e coleta" descricao="Abertura da avaliação, divulgação com QR Code e convites, e acompanhamento da adesão sem saber quem respondeu." />
      <div className="grid gap-4 sm:grid-cols-3">
        <Indicador rotulo="Campanha" valor={<span className="text-lg">{EMPRESA_DEMO.campanha}</span>} detalhe={EMPRESA_DEMO.periodo} />
        <Indicador rotulo="Situação" valor={<span className="text-lg">{estado.assinatura ? "Validada e assinada" : "Em análise clínica"}</span>} />
        <Indicador rotulo="Adesão" valor={`${Math.round((100 * resp) / total)}%`} detalhe={`${resp} de ${total} trabalhadores`} />
      </div>
      <Cartao titulo="Divulgação">
        <div className="flex flex-wrap items-center gap-6">
          <QR texto={link} tamanho={140} rotulo="QR Code da pesquisa de demonstração" />
          <div className="flex-1 space-y-2 text-sm">
            <p>No sistema real, cada setor tem seu QR Code e seu cartaz para impressão, e os convites saem por WhatsApp, SMS ou e-mail com links de uso único. O link não identifica quem respondeu.</p>
            <p className="text-muted">Em locais com pouca internet, o modo totem em tablet permite que várias pessoas respondam, uma de cada vez, no mesmo aparelho.</p>
            <Link href="/demo/colaborador" className="btn text-sm">Responder como trabalhador</Link>
          </div>
        </div>
      </Cartao>
    </Pagina>
  );
}
