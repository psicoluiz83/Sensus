"use client";

import { ConfigCanal, IndicadoresDenuncia, PainelDenuncias } from "@/components/modulos/Denuncias";
import { CabecalhoPagina, Pagina } from "@/components/Shell";
import { Aviso, Cartao } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { useCarga, useOrigem } from "@/lib/dados";
import { atualizarDenuncia, carregarDenuncias, indicadoresDenuncias, responderDenuncia } from "@/lib/modulosDb";
import { useEmpresa } from "../contexto";

export default function DenunciasEmpresa() {
  const origem = useOrigem();
  const { sb } = useAuth();
  const { tenant, recarregar: recarregarEmpresa } = useEmpresa();
  const operaEmpresa = tenant.canal_denuncia_operador === "EMPRESA";
  const { dados, erro, recarregar } = useCarga(async () => ({
    indicadores: await indicadoresDenuncias(sb, tenant.id),
    denuncias: operaEmpresa ? await carregarDenuncias(sb) : [],
  }), [sb, tenant.id, operaEmpresa]);
  const link = `${origem}/denuncia/${tenant.codigo_acolhimento}`;

  return (
    <Pagina>
      <CabecalhoPagina grupo="Saúde e prevenção" titulo="Canal de denúncias" descricao="Recebimento anônimo de relatos de assédio, discriminação e violência, com protocolo, acompanhamento e apuração, como exige a Lei 14.457/2022." />
      {erro && <Aviso tom="alerta">{erro}</Aviso>}
      <Cartao titulo="Configuração e divulgação">
        <ConfigCanal operador={tenant.canal_denuncia_operador} link={link} onMudar={async (o) => {
          if (!confirm(o === "EMPRESA" ? "A partir de agora o RH passa a ler os relatos e responder às denúncias. Confirmar?" : "A clínica parceira passa a receber e apurar as denúncias, e o RH verá só indicadores. Confirmar?")) return;
          const { error } = await sb.rpc("configurar_canal_denuncia", { p_tenant: tenant.id, p_operador: o });
          if (error) return alert(error.message);
          await recarregarEmpresa();
        }} />
      </Cartao>
      <Cartao titulo="Indicadores">{dados ? <IndicadoresDenuncia indicadores={dados.indicadores} /> : <p className="text-sm text-muted">Carregando…</p>}</Cartao>
      {operaEmpresa ? (
        dados && <PainelDenuncias denuncias={dados.denuncias}
          onResponder={async (id, t) => { await responderDenuncia(sb, id, t); await recarregar(); }}
          onAtualizar={async (id, p) => { await atualizarDenuncia(sb, id, p); await recarregar(); }} />
      ) : (
        <Aviso>A clínica parceira opera este canal. Os relatos ficam com ela, e a empresa acompanha só os indicadores acima. Quando uma apuração indicar causa organizacional, a clínica recomenda ações para o plano.</Aviso>
      )}
    </Pagina>
  );
}
