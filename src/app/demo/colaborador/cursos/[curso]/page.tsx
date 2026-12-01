"use client";

import { use } from "react";
import { CursoPlayer } from "@/components/modulos/Capacita";
import { hoje } from "@/lib/dados";
import { useDemo } from "@/lib/demo/estado";
import { EMPRESA_DEMO } from "@/lib/demo/gerador";
import { cursoPorId, type CursoId } from "@/lib/cursos";

export default function CursoDemo({ params }: { params: Promise<{ curso: string }> }) {
  const { curso } = use(params);
  const { mudarModulos } = useDemo();
  const c = cursoPorId.get(curso as CursoId);
  if (!c) return <main className="py-24 text-center">Curso não encontrado.</main>;
  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <CursoPlayer curso={c} empresa={`${EMPRESA_DEMO.nome} (fictícia)`} hrefCertificado={(k) => `/demo/certificado/${k}`}
        onConcluir={async (d) => {
          const codigo = crypto.randomUUID().slice(0, 12).replace(/-/g, "").toUpperCase();
          mudarModulos((m) => ({ ...m, capacitacoes: [{ id: `cp${Date.now()}`, curso: c.id, nome_participante: d.nome.trim(), setor: d.setor || null, nota: Math.round((100 * d.acertos) / d.total), concluido_em: hoje(), codigo_certificado: codigo }, ...m.capacitacoes] }));
          return codigo;
        }} />
    </main>
  );
}
