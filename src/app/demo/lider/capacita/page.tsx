"use client";

import { CatalogoCursos } from "@/components/modulos/Capacita";
import { CabecalhoPagina, Pagina } from "@/components/Shell";

export default function CapacitaLiderDemo() {
  return (
    <Pagina largura="max-w-5xl">
      <CabecalhoPagina grupo="Desenvolvimento" titulo="Cursos para líderes" descricao="Comece por Liderança que cuida. Ao concluir, o certificado vale como evidência da capacitação da empresa." />
      <CatalogoCursos href={(id) => `/demo/colaborador/cursos/${id}`} filtro={["LIDERANCA", "ASSEDIO", "SAUDE_MENTAL"]} />
    </Pagina>
  );
}
