"use client";

import { PainelRetorno } from "@/components/modulos/Retorno";
import { CabecalhoPagina, Pagina } from "@/components/Shell";
import { useDemo } from "@/lib/demo/estado";

export default function RetornoDemo() {
  const { estado, mudarModulos } = useDemo();
  return (
    <Pagina>
      <CabecalhoPagina grupo="Saúde e prevenção" titulo="Retorno ao trabalho" descricao="Planos de retorno após afastamento, conduzidos pela clínica parceira, com combinados de trabalho que o RH e a liderança acompanham." />
      <PainelRetorno modo="empresa" retornos={estado.modulos.retornos.map(({ observacoes_clinicas: _o, acompanhamentos: _a, ...r }) => r)}
        onCriar={async (r) => mudarModulos((m) => ({ ...m, retornos: [{ id: `rt${Date.now()}`, ...r, setor: r.setor || null, adaptacoes: r.adaptacoes || null, observacoes_clinicas: null, acompanhamentos: [], proximo_contato: null, status: "PLANEJADO" }, ...m.retornos] }))} />
    </Pagina>
  );
}
