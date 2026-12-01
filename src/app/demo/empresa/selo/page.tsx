"use client";

import { PainelSelo } from "@/components/modulos/Selo";
import { CabecalhoPagina, Pagina } from "@/components/Shell";
import { Aviso } from "@/components/ui";
import { useDemo } from "@/lib/demo/estado";
import { EMPRESA_DEMO } from "@/lib/demo/gerador";
import { calcularCriteriosSelo } from "@/lib/modulos";

export default function SeloDemo() {
  const { estado, mudarModulos } = useDemo();
  const c = calcularCriteriosSelo({
    inventario_vigente: !!estado.assinatura, acoes: estado.plano.length, acoes_concluidas: estado.plano.filter((p) => p.status === "CONCLUIDO").length,
    eficacia_aferida: estado.plano.filter((p) => p.eficacia).length, registros_participacao: estado.participacao.length, capacitacoes: estado.modulos.capacitacoes.length, canal_escuta: true,
  });
  return (
    <Pagina>
      <CabecalhoPagina grupo="Resultados para fora" titulo="Selo Sensus" descricao="Reconhecimento público, com página de verificação, para empresas que completam o ciclo de gestão dos riscos psicossociais." />
      {!c.apto && <Aviso>Para testar a emissão: assine o inventário no perfil Clínica, conclua metade das ações do plano, simule uma aferição de eficácia e registre mais uma participação.</Aviso>}
      <PainelSelo empresa={EMPRESA_DEMO.nome} criterios={c} selo={estado.modulos.selo} hrefSelo={() => "/demo/empresa/selo"}
        onEmitir={async () => mudarModulos((m) => ({ ...m, selo: { codigo: "DEMO2026", ano: new Date().getFullYear(), pontuacao: c.pontuacao, emitido_em: new Date().toISOString().slice(0, 10), valido_ate: new Date(Date.now() + 365 * 864e5).toISOString().slice(0, 10) } }))} />
    </Pagina>
  );
}
