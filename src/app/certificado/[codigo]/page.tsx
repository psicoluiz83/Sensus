"use client";

import { use, useEffect, useState } from "react";
import { Certificado } from "@/components/modulos/Capacita";
import { criarClienteNavegador } from "@/lib/supabase/client";

type Dados = { nome: string; curso: string; nota: number; concluido_em: string; empresa: string; codigo: string };

export default function VerCertificado({ params }: { params: Promise<{ codigo: string }> }) {
  const { codigo } = use(params);
  const [d, setD] = useState<Dados | null | undefined>(undefined);
  useEffect(() => {
    criarClienteNavegador().rpc("verificar_certificado", { p_codigo: codigo }).then(({ data }) => setD((data as Dados | null) ?? null));
  }, [codigo]);
  if (d === undefined) return <main className="py-24 text-center text-muted">Verificando…</main>;
  if (d === null) return <main className="mx-auto max-w-md px-4 py-24 text-center"><h1 className="text-2xl">Certificado não encontrado</h1><p className="mt-2 text-muted">Confira o código. Certificados emitidos pelo Sensus podem ser verificados nesta página.</p></main>;
  return (
    <main className="mx-auto max-w-4xl space-y-4 px-4 py-10">
      <p className="text-sm print:hidden" style={{ color: "var(--risco-baixo)" }}>✓ Certificado autêntico, emitido pelo Sensus.</p>
      <Certificado dados={d} />
    </main>
  );
}
