"use client";

import { PainelRetorno } from "@/components/modulos/Retorno";
import { CabecalhoPagina, Pagina } from "@/components/Shell";
import { useDemo } from "@/lib/demo/estado";

export default function RetornoClinicaDemo() {
  const { estado, mudarModulos } = useDemo();
  return (
    <Pagina>
      <CabecalhoPagina grupo="Atendimento" titulo="Retorno ao trabalho" descricao="Planos de retorno após afastamento: contato prévio, combinados de trabalho com a liderança e acompanhamento até a estabilidade." />
      <PainelRetorno modo="clinica" retornos={estado.modulos.retornos}
        onCriar={async (r) => mudarModulos((m) => ({ ...m, retornos: [{ id: `rt${Date.now()}`, ...r, setor: r.setor || null, adaptacoes: r.adaptacoes || null, observacoes_clinicas: null, acompanhamentos: [], proximo_contato: null, status: "PLANEJADO" }, ...m.retornos] }))}
        onAtualizar={async (id, p) => mudarModulos((m) => ({ ...m, retornos: m.retornos.map((x) => (x.id === id ? { ...x, ...p } : x)) }))} />
    </Pagina>
  );
}
