"use client";

import { use, useEffect, useState } from "react";
import { CursoPlayer } from "@/components/modulos/Capacita";
import { cursoPorId, type CursoId } from "@/lib/cursos";
import { criarClienteNavegador } from "@/lib/supabase/client";

export default function Curso({ params }: { params: Promise<{ codigo: string; curso: string }> }) {
  const { codigo, curso } = use(params);
  const [sb] = useState(() => criarClienteNavegador());
  const [empresa, setEmpresa] = useState<string | null | undefined>(undefined);
  const [liberado, setLiberado] = useState(true);
  const c = cursoPorId.get(curso as CursoId);
  useEffect(() => {
    sb.rpc("empresa_publica", { p_codigo: codigo }).then(({ data }) => setEmpresa((data as { empresa: string }[] | null)?.[0]?.empresa ?? null));
    criarClienteNavegador().rpc("modulos_empresa", { p_codigo: codigo }).then(({ data }) => { const m = data as string[] | null; if (m && !m.includes("*") && !m.includes("capacita")) setLiberado(false); });
  }, [sb, codigo]);
  if (!liberado) return <main className="mx-auto max-w-md px-4 py-24 text-center"><h1 className="text-2xl">Indisponível</h1><p className="mt-2 text-muted">Os cursos ainda não está ativo nesta empresa. Fale com o RH ou com a CIPA.</p></main>;
  if (empresa === undefined) return <main className="py-24 text-center text-muted">Carregando…</main>;
  if (empresa === null || !c) return <main className="mx-auto max-w-md px-4 py-24 text-center"><h1 className="text-2xl">Curso não encontrado</h1></main>;
  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <CursoPlayer curso={c} empresa={empresa} hrefCertificado={(k) => `/certificado/${k}`}
        onConcluir={async (d) => {
          const { data, error } = await sb.rpc("concluir_curso", { p_codigo: codigo, p_curso: c.id, p_nome: d.nome, p_setor: d.setor, p_acertos: d.acertos, p_total: d.total });
          if (error) throw new Error(error.message);
          return data as string;
        }} />
    </main>
  );
}
