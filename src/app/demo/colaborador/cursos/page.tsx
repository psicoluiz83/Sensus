"use client";

import { CatalogoCursos } from "@/components/modulos/Capacita";
import { EMPRESA_DEMO } from "@/lib/demo/gerador";

export default function CursosDemo() {
  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-10">
      <span className="eyebrow">Sensus Capacita</span>
      <h1 className="text-3xl">Cursos de {EMPRESA_DEMO.nome}</h1>
      <p className="max-w-2xl text-muted">Cursos curtos, pelo celular, com avaliação final. Com 70% de acertos você recebe um certificado com código de verificação.</p>
      <CatalogoCursos href={(id) => `/demo/colaborador/cursos/${id}`} />
    </main>
  );
}
