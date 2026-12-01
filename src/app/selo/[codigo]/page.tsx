"use client";

import { use, useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { SeloVisual } from "@/components/modulos/Selo";
import { Cartao } from "@/components/ui";
import { dataBR } from "@/lib/dados";
import { LINHAS_SELO, type CriteriosSelo } from "@/lib/modulos";
import { criarClienteNavegador } from "@/lib/supabase/client";

type Dados = { empresa: string; ano: number; pontuacao: number; criterios: CriteriosSelo; emitido_em: string; valido_ate: string; vigente: boolean; codigo: string };

export default function VerSelo({ params }: { params: Promise<{ codigo: string }> }) {
  const { codigo } = use(params);
  const [d, setD] = useState<Dados | null | undefined>(undefined);
  useEffect(() => {
    criarClienteNavegador().rpc("verificar_selo", { p_codigo: codigo }).then(({ data }) => setD((data as Dados | null) ?? null));
  }, [codigo]);
  if (d === undefined) return <main className="py-24 text-center text-muted">Verificando…</main>;
  if (d === null) return <main className="mx-auto max-w-md px-4 py-24 text-center"><h1 className="text-2xl">Selo não encontrado</h1></main>;
  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-10">
      <div className="grid gap-6 md:grid-cols-[18rem_1fr] md:items-start">
        <SeloVisual empresa={d.empresa} ano={d.ano} ativo={d.vigente} />
        <div className="space-y-3">
          <p className="text-sm font-bold" style={{ color: d.vigente ? "var(--risco-baixo)" : "var(--risco-critico)" }}>{d.vigente ? "Selo vigente" : "Selo vencido"}</p>
          <h1 className="text-3xl">{d.empresa}</h1>
          <p className="text-muted">Emitido em {dataBR(d.emitido_em)}, válido até {dataBR(d.valido_ate)}. Pontuação {d.pontuacao} de 100, calculada a partir dos registros da empresa no Sensus, com inventário de riscos psicossociais validado e assinado por psicólogo.</p>
          <Cartao titulo="Critérios atendidos">
            <ul className="space-y-1.5 text-sm">
              {LINHAS_SELO.filter((l) => l.ok(d.criterios)).map((l) => <li key={l.chave} className="flex gap-2"><CheckCircle2 size={17} style={{ color: "var(--risco-baixo)" }} className="shrink-0" />{l.rotulo}</li>)}
            </ul>
          </Cartao>
          <p className="font-mono text-xs text-muted">Código {d.codigo}</p>
        </div>
      </div>
    </main>
  );
}
