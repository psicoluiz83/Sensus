"use client";

import { use, useEffect, useState } from "react";
import { CatalogoCursos } from "@/components/modulos/Capacita";
import { criarClienteNavegador } from "@/lib/supabase/client";

export default function CursosEmpresa({ params }: { params: Promise<{ codigo: string }> }) {
  const { codigo } = use(params);
  const [empresa, setEmpresa] = useState<string | null | undefined>(undefined);
  const [liberado, setLiberado] = useState(true);
  useEffect(() => {
    criarClienteNavegador().rpc("empresa_publica", { p_codigo: codigo }).then(({ data }) => setEmpresa((data as { empresa: string }[] | null)?.[0]?.empresa ?? null));
    criarClienteNavegador().rpc("modulos_empresa", { p_codigo: codigo }).then(({ data }) => { const m = data as string[] | null; if (m && !m.includes("*") && !m.includes("capacita")) setLiberado(false); });
  }, [codigo]);
  if (!liberado) return <main className="mx-auto max-w-md px-4 py-24 text-center"><h1 className="text-2xl">Indisponível</h1><p className="mt-2 text-muted">Os cursos ainda não está ativo nesta empresa. Fale com o RH ou com a CIPA.</p></main>;
  if (empresa === undefined) return <main className="py-24 text-center text-muted">Carregando…</main>;
  if (empresa === null) return <main className="mx-auto max-w-md px-4 py-24 text-center"><h1 className="text-2xl">Endereço inválido</h1></main>;
  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-10">
      <span className="eyebrow">Sensus Capacita</span>
      <h1 className="text-3xl">Cursos de {empresa}</h1>
      <p className="max-w-2xl text-muted">Cursos curtos, pelo celular, com avaliação final. Com 70% de acertos você recebe um certificado com código de verificação.</p>
      <CatalogoCursos href={(id) => `/capacita/${codigo}/${id}`} />
    </main>
  );
}
