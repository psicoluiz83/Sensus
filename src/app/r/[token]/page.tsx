"use client";

import { use, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Questionario } from "@/components/Questionario";
import { criarClienteNavegador } from "@/lib/supabase/client";

interface Campanha {
  campanha_id: string;
  titulo: string;
  instrumento: string;
  empresa: string;
  setor: string;
  codigo_acolhimento: string;
  tipo: string;
  dimensoes: string[] | null;
  coletivo: boolean;
}

/** Questionário real: abre pelo token (convite de uso único ou QR Code do setor) e grava via RPC. */
export default function ResponderPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const busca = useSearchParams();
  const [camp, setCamp] = useState<Campanha | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    const sb = criarClienteNavegador();
    sb.rpc("abrir_questionario", { p_token: token }).then(({ data, error }) => {
      if (error) return setErro("Não foi possível abrir o questionário agora. Tente novamente em instantes.");
      const c = (data as Campanha[] | null)?.[0];
      if (!c) return setErro("Este link não é válido, já foi usado ou a pesquisa está fora do período de coleta.");
      setCamp(c);
    });
  }, [token]);

  if (erro)
    return (
      <main className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="text-2xl">Link indisponível</h1>
        <p className="mt-3 text-muted">{erro}</p>
        <p className="mt-6 text-xs text-muted">Se precisar de ajuda agora: CVV 188 (24 horas, gratuito) ou SAMU 192.</p>
      </main>
    );
  if (!camp) return <main className="py-24 text-center text-muted">Abrindo o questionário…</main>;

  const teste = camp.empresa.includes("TESTE");
  return (
    <Questionario
      empresa={camp.empresa}
      setor={camp.setor}
      modoTeste={teste}
      dimensoes={camp.dimensoes}
      totem={camp.coletivo && busca.get("modo") === "tablet"}
      textoTeste="Campanha de teste do Sensus: as respostas são gravadas de verdade no banco, sem nada que identifique você."
      onEnviar={async (respostas) => {
        const { error } = await criarClienteNavegador().rpc("registrar_respostas", {
          p_token: token,
          p_consentimento: true,
          p_respostas: respostas,
        });
        if (error) throw error;
      }}
      onApoio={async (d) => {
        const { error } = await criarClienteNavegador().rpc("solicitar_acolhimento", {
          p_codigo: camp.codigo_acolhimento,
          p_nome: d.nome,
          p_contato: d.contato,
          p_motivo: d.motivo,
        });
        if (error) throw error;
      }}
    />
  );
}
