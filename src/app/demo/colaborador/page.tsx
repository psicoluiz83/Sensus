"use client";

import Link from "next/link";
import { useState } from "react";
import { Questionario } from "@/components/Questionario";
import { useDemo } from "@/lib/demo/estado";
import { EMPRESA_DEMO, PERFIS } from "@/lib/demo/gerador";

export default function ColaboradorDemo() {
  const { novoAcolhimento, adicionarRespostas, estado, revogar } = useDemo();
  const [setor, setSetor] = useState<string | null>(null);
  const [rodada, setRodada] = useState(0);
  const perfil = PERFIS.find((p) => p.ghe.id === setor);

  if (estado.assinatura)
    return (
      <main className="mx-auto max-w-xl space-y-4 px-4 py-12">
        <h1 className="text-2xl">Coleta encerrada</h1>
        <p className="text-muted">O psicólogo já assinou o inventário desta campanha, e no sistema real a coleta fecha nesse momento. Para responder de novo no teste, revogue a assinatura (ela pode ser refeita depois) ou use Reiniciar no topo.</p>
        <button type="button" onClick={revogar} className="btn">Revogar a assinatura e reabrir a coleta</button>
      </main>
    );

  if (!perfil)
    return (
      <main className="mx-auto max-w-xl space-y-4 px-4 py-10">
        <h1 className="text-2xl">Em qual setor você trabalha?</h1>
        <p className="text-sm text-muted">
          No sistema real o setor vem do link ou do QR Code. Aqui, escolha um para ver a sua resposta entrar nos números do RH e da clínica. As respostas ficam só neste navegador e são apagadas às 23:59.
        </p>
        <div className="grid gap-2">
          {PERFIS.map((p) => (
            <button key={p.ghe.id} type="button" onClick={() => setSetor(p.ghe.id)} className="card flex items-center justify-between px-4 py-3 text-left hover:border-acc">
              <span>{p.ghe.nome}</span>
              <span className="text-xs text-muted">{p.ghe.totalColaboradoresAtivos} trabalhadores</span>
            </button>
          ))}
        </div>
      </main>
    );

  return (
    <Questionario
      key={rodada}
      empresa={`${EMPRESA_DEMO.nome} (fictícia)`}
      setor={perfil.ghe.nome}
      modoTeste
      textoTeste="Versão de teste: as respostas ficam salvas só neste navegador, entram no painel da empresa fictícia e são apagadas às 23:59."
      onEnviar={async (respostas) => {
        adicionarRespostas(perfil.ghe.id, respostas);
      }}
      onApoio={async (d) => {
        novoAcolhimento(d);
      }}
      posEnvio={
        <div className="flex flex-wrap justify-center gap-3 pt-2 text-sm">
          <Link href="/demo/empresa" className="btn">Ver o resultado no painel do RH</Link>
          <button type="button" className="rounded-full border border-line px-4 py-2" onClick={() => { setRodada(rodada + 1); setSetor(null); }}>
            Responder de novo como outra pessoa
          </button>
        </div>
      }
    />
  );
}
