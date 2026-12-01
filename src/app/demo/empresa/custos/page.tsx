"use client";

import { PainelCustos } from "@/components/modulos/Custos";
import { CabecalhoPagina, Pagina } from "@/components/Shell";
import { useDemo } from "@/lib/demo/estado";

export default function CustosDemo() {
  const { estado, mudarModulos } = useDemo();
  return (
    <Pagina largura="max-w-7xl">
      <CabecalhoPagina grupo="Saúde e prevenção" titulo="Custo e previdência" descricao="Quanto os afastamentos custam à empresa e como os casos acidentários pesam no FAP. Use os números para dimensionar o retorno da prevenção." />
      <PainelCustos afastamentos={estado.modulos.afastamentos} params={estado.modulos.params}
        onSalvarParams={async (p) => mudarModulos((m) => ({ ...m, params: p }))}
        onAdicionar={async (a) => mudarModulos((m) => ({ ...m, afastamentos: [...m.afastamentos, { ...a, id: `af${Date.now()}` }] }))}
        onRemover={async (id) => mudarModulos((m) => ({ ...m, afastamentos: m.afastamentos.filter((x) => x.id !== id) }))} />
    </Pagina>
  );
}
