"use client";

import Link from "next/link";
import { Inventario } from "@/components/Inventario";
import { useDemo } from "@/lib/demo/estado";

export default function PaginaInventario() {
  const { resultados, estado } = useDemo();
  return (
    <div className="min-h-dvh bg-neutral-200 py-6 print:bg-white print:py-0">
      <div className="mx-auto mb-4 flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 print:hidden">
        <Link href={estado.assinatura ? "/demo/empresa" : "/demo/clinica"} className="text-sm text-neutral-700 underline">← Voltar</Link>
        <button type="button" onClick={() => window.print()} className="btn text-sm">Imprimir ou salvar em PDF</button>
      </div>
      <Inventario
        resultados={resultados}
        ajustados={estado.ajustes}
        pareceres={estado.pareceres}
        parecerGeral={estado.parecerGeral}
        assinatura={estado.assinatura}
        plano={estado.plano}
      />
    </div>
  );
}
