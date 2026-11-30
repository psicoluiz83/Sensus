"use client";

import { Questionario } from "@/components/Questionario";
import { useDemo } from "@/lib/demo/estado";
import { EMPRESA_DEMO } from "@/lib/demo/gerador";

export default function ColaboradorDemo() {
  const { novoAcolhimento } = useDemo();
  return (
    <Questionario
      empresa={`${EMPRESA_DEMO.nome} (fictícia)`}
      setor="Atendimento ao cliente"
      modoTeste
      textoTeste="Demonstração: suas respostas não são gravadas. Um pedido de apoio feito aqui aparece na tela da Clínica, só nesta sessão."
      onEnviar={() => new Promise((r) => setTimeout(r, 700))}
      onApoio={async (d) => {
        novoAcolhimento(d);
      }}
    />
  );
}
