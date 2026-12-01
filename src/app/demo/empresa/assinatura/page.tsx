"use client";

import { MeuPlano } from "@/components/MeuPlano";
import { CabecalhoPagina, Pagina } from "@/components/Shell";
import { Aviso } from "@/components/ui";
import { useDemo } from "@/lib/demo/estado";
import { PERFIS } from "@/lib/demo/gerador";

export default function AssinaturaDemo() {
  const { estado, definirPlano, saida } = useDemo();
  return (
    <Pagina>
      <CabecalhoPagina grupo="Conta" titulo="Meu plano" descricao="O que está incluído no plano, quanto já foi usado e o que cada plano libera." />
      <Aviso>Na demonstração, escolher um plano muda na hora os módulos liberados no menu. No sistema real, a mudança é feita pela Sagitas.</Aviso>
      <MeuPlano codigo={estado.planoContratado} rotuloEscolher="Testar este plano" onEscolher={definirPlano}
        uso={{ trabalhadores: PERFIS.reduce((s, p) => s + p.ghe.totalColaboradoresAtivos, 0), avaliacoes_ano: 1, pulsos_ano: 2, gestores: 2, lideres: saida.agrupamento.grupos.length - 1 }} />
    </Pagina>
  );
}
