"use client";

import { PainelDenuncias } from "@/components/modulos/Denuncias";
import { CabecalhoPagina, Pagina } from "@/components/Shell";
import { Aviso } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { useCarga } from "@/lib/dados";
import { atualizarDenuncia, carregarDenuncias, responderDenuncia } from "@/lib/modulosDb";

export default function DenunciasClinica() {
  const { sb } = useAuth();
  const { dados, erro, recarregar } = useCarga(() => carregarDenuncias(sb), [sb]);
  return (
    <Pagina largura="max-w-7xl">
      <CabecalhoPagina grupo="Atendimento" titulo="Denúncias" descricao="Canais de denúncia das empresas que escolheram a clínica como instância independente de apuração." />
      {erro && <Aviso tom="alerta">{erro}</Aviso>}
      {dados && (dados.length === 0 ? <Aviso>Nenhuma denúncia recebida pelas empresas atendidas pela clínica.</Aviso> :
        <PainelDenuncias mostrarEmpresa denuncias={dados}
          onResponder={async (id, t) => { await responderDenuncia(sb, id, t); await recarregar(); }}
          onAtualizar={async (id, p) => { await atualizarDenuncia(sb, id, p); await recarregar(); }} />)}
    </Pagina>
  );
}
