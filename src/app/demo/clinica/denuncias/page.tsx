"use client";

import { PainelDenuncias } from "@/components/modulos/Denuncias";
import { CabecalhoPagina, Pagina } from "@/components/Shell";
import { Aviso } from "@/components/ui";
import { useAcoesDenunciaDemo } from "@/lib/demo/acoes";
import { useDemo } from "@/lib/demo/estado";
import { EMPRESA_DEMO } from "@/lib/demo/gerador";

export default function DenunciasClinicaDemo() {
  const { estado } = useDemo();
  const acoes = useAcoesDenunciaDemo();
  return (
    <Pagina largura="max-w-7xl">
      <CabecalhoPagina grupo="Atendimento" titulo="Denúncias" descricao="Canais de denúncia das empresas que escolheram a clínica como instância independente de apuração." />
      {estado.modulos.operador === "CLINICA"
        ? <PainelDenuncias mostrarEmpresa denuncias={estado.modulos.denuncias.map((d) => ({ ...d, empresa: EMPRESA_DEMO.nome }))} {...acoes} />
        : <Aviso>A empresa fictícia escolheu operar o canal com uma comissão interna, então a clínica não recebe os relatos. Troque em Empresa, Canal de denúncias.</Aviso>}
    </Pagina>
  );
}
