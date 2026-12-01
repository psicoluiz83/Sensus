"use client";

import Link from "next/link";
import { use } from "react";
import { Certificado } from "@/components/modulos/Capacita";
import { Topo } from "@/components/ui";
import { useDemo } from "@/lib/demo/estado";
import { EMPRESA_DEMO } from "@/lib/demo/gerador";

export default function CertificadoDemo({ params }: { params: Promise<{ codigo: string }> }) {
  const { codigo } = use(params);
  const { estado } = useDemo();
  const c = estado.modulos.capacitacoes.find((x) => x.codigo_certificado === codigo);
  return (
    <>
      <Topo><Link href="/demo/empresa/capacita" className="rounded-full border border-line px-3 py-2 text-sm">Voltar à demonstração</Link></Topo>
      <main className="mx-auto max-w-4xl space-y-4 px-4 py-10">
        {c ? (
          <>
            <p className="text-sm text-muted print:hidden">Certificado de demonstração (empresa fictícia). Os certificados reais são verificados em sensus.sagitas.com.br/certificado/código.</p>
            <Certificado dados={{ nome: c.nome_participante, curso: c.curso, nota: c.nota, concluido_em: c.concluido_em, empresa: `${EMPRESA_DEMO.nome} (fictícia)`, codigo: c.codigo_certificado }} />
          </>
        ) : <p className="py-24 text-center">Certificado não encontrado neste navegador.</p>}
      </main>
    </>
  );
}
