"use client";

import { useOrigem } from "@/lib/dados";

import { ConfigCanal, IndicadoresDenuncia, PainelDenuncias } from "@/components/modulos/Denuncias";
import { CabecalhoPagina, Pagina } from "@/components/Shell";
import { Aviso, Cartao } from "@/components/ui";
import { useDemo } from "@/lib/demo/estado";
import { indicadoresDemo, useAcoesDenunciaDemo } from "@/lib/demo/acoes";

export default function DenunciasDemo() {
  const origem = useOrigem();
  const { estado, mudarModulos } = useDemo();
  const m = estado.modulos;
  const acoes = useAcoesDenunciaDemo();
  const link = `${origem}/demo/colaborador/denuncia`;
  return (
    <Pagina>
      <CabecalhoPagina grupo="Saúde e prevenção" titulo="Canal de denúncias" descricao="Recebimento anônimo de relatos de assédio, discriminação e violência, com protocolo, acompanhamento e apuração, como exige a Lei 14.457/2022." />
      <Cartao titulo="Configuração e divulgação">
        <ConfigCanal operador={m.operador} link={link} onMudar={async (o) => mudarModulos((x) => ({ ...x, operador: o }))} />
      </Cartao>
      <Cartao titulo="Indicadores"><IndicadoresDenuncia indicadores={indicadoresDemo(m.denuncias)} /></Cartao>
      {m.operador === "EMPRESA" ? <PainelDenuncias denuncias={m.denuncias} {...acoes} /> : (
        <Aviso>A clínica parceira opera este canal: o RH vê só os indicadores acima. Para ver a caixa de apuração, troque o perfil para Clínica parceira no menu, ou escolha Comissão interna da empresa acima.</Aviso>
      )}
    </Pagina>
  );
}
