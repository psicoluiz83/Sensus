"use client";

import { CatalogoCursos, ListaCapacitacoes } from "@/components/modulos/Capacita";
import { QR } from "@/components/QR";
import { CabecalhoPagina, Pagina } from "@/components/Shell";
import { Aviso, Cartao } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { useCarga, useOrigem } from "@/lib/dados";
import { carregarCapacitacoes } from "@/lib/modulosDb";
import { useEmpresa } from "../contexto";

export default function CapacitaEmpresa() {
  const origem = useOrigem();
  const { sb } = useAuth();
  const { tenant } = useEmpresa();
  const { dados, erro } = useCarga(() => carregarCapacitacoes(sb, tenant.id), [sb, tenant.id]);
  const link = `${origem}/capacita/${tenant.codigo_acolhimento}`;
  return (
    <Pagina>
      <CabecalhoPagina grupo="Saúde e prevenção" titulo="Sensus Capacita" descricao="Cursos curtos com avaliação e certificado verificável, para cumprir a capacitação anual sobre assédio e preparar lideranças, RH e CIPA." />
      {erro && <Aviso tom="alerta">{erro}</Aviso>}
      <Cartao titulo="Link dos cursos para a equipe">
        <div className="flex flex-wrap items-center gap-6">
          <QR texto={link} tamanho={130} rotulo="QR Code dos cursos" />
          <div className="flex-1 text-sm">
            <code className="block break-all rounded bg-surface2 p-2 text-xs">{link}</code>
            <p className="mt-2 text-muted">Os cursos abrem no celular, sem login. Ao ser aprovado, o participante informa o nome e recebe o certificado; o registro aparece abaixo como evidência.</p>
          </div>
        </div>
      </Cartao>
      <Cartao titulo="Cursos disponíveis"><CatalogoCursos href={(id) => `/capacita/${tenant.codigo_acolhimento}/${id}`} /></Cartao>
      <Cartao titulo="Certificados emitidos">{dados ? <ListaCapacitacoes lista={dados} hrefCertificado={(c) => `/certificado/${c}`} /> : <p className="text-sm text-muted">Carregando…</p>}</Cartao>
    </Pagina>
  );
}
