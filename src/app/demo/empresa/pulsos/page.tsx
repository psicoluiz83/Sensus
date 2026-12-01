"use client";

import { CabecalhoPagina, Pagina } from "@/components/Shell";
import { PulsosDemo } from "../PulsosDemo";

export default function PulsosPagina() {
  return (
    <Pagina>
      <CabecalhoPagina grupo="Diagnóstico" titulo="Pulsos e tendência" descricao="Avaliações curtas entre uma avaliação completa e outra, para acompanhar a tendência e aferir a eficácia das ações." />
      <PulsosDemo />
    </Pagina>
  );
}
