"use client";

import { CatalogoCursos, ListaCapacitacoes } from "@/components/modulos/Capacita";
import { CabecalhoPagina, Pagina } from "@/components/Shell";
import { Cartao } from "@/components/ui";
import { useDemo } from "@/lib/demo/estado";

export default function CapacitaDemo() {
  const { estado } = useDemo();
  return (
    <Pagina>
      <CabecalhoPagina grupo="Saúde e prevenção" titulo="Sensus Capacita" descricao="Cursos curtos com avaliação e certificado verificável, para cumprir a capacitação anual sobre assédio e preparar lideranças, RH e CIPA." />
      <Cartao titulo="Cursos disponíveis"><CatalogoCursos href={(id) => `/demo/colaborador/cursos/${id}`} /></Cartao>
      <Cartao titulo="Certificados emitidos"><ListaCapacitacoes lista={estado.modulos.capacitacoes} hrefCertificado={(c) => `/demo/certificado/${c}`} /></Cartao>
    </Pagina>
  );
}
