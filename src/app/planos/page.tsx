"use client";

import Link from "next/link";
import { TabelaPlanos } from "@/components/Planos";
import { Topo } from "@/components/ui";
import { planoPorCodigo } from "@/lib/planos";

const FAQ: [string, string][] = [
  ["O inventário assinado está incluído?", "Sim, em todos os planos. A análise técnica e a assinatura do inventário pelo psicólogo da clínica parceira fazem parte da mensalidade, no número de avaliações do plano."],
  ["Posso mudar de plano depois?", "Sim. A mudança para um plano maior vale no mesmo mês; para um menor, na renovação. Os dados e o histórico continuam os mesmos."],
  ["E se a empresa passar do limite de trabalhadores?", "Cobramos o valor por trabalhador adicional do plano. Acima do limite do Base ou do Profissional, recomendamos o plano seguinte, que sai mais barato por pessoa."],
  ["Micro e pequenas empresas pagam?", "Até 10 trabalhadores, o Sensus Essencial faz uma avaliação preliminar gratuita, sem login. Para cumprir a NR-1 com inventário assinado, o plano Base atende."],
  ["Como é cobrado?", "Mensalidade com contrato anual, por boleto ou PIX, com nota fiscal. Sem taxa de implantação."],
];

export default function Planos() {
  const contato = (nome: string) => window.open(`https://wa.me/5548920021874?text=${encodeURIComponent(`Olá! Tenho interesse no plano ${nome} do Sensus.`)}`, "_blank");
  return (
    <>
      <Topo>
        <Link href="/demo" className="hidden rounded-full px-3 py-2 text-sm text-muted hover:text-ink sm:inline">Demonstração</Link>
        <Link href="/entrar" className="rounded-full border border-line px-3 py-2 text-sm">Entrar</Link>
      </Topo>
      <main className="mx-auto max-w-6xl space-y-12 px-4 py-12 sm:px-6">
        <div className="max-w-3xl">
          <span className="eyebrow">Planos e preços</span>
          <h1 className="mt-4 text-3xl sm:text-5xl">Um plano para cada fase da gestão psicossocial</h1>
          <p className="mt-4 text-lg text-muted">Todos incluem o inventário de riscos analisado e assinado por psicólogo, sigilo por desenho e a Jornada NR-1 guiada. Mova o controle para estimar o valor para a sua empresa.</p>
          <p className="mt-3 text-sm"><Link href="/demo/empresa" className="font-bold underline">Abra a demonstração</Link> e troque o plano no menu para ver o que cada um libera.</p>
        </div>
        <TabelaPlanos onEscolher={(c) => contato(planoPorCodigo.get(c)!.nome)} rotuloEscolher="Falar com a Sagitas" />
        <section>
          <h2 className="text-2xl">Perguntas frequentes</h2>
          <dl className="mt-4 grid gap-4 md:grid-cols-2">
            {FAQ.map(([p, r]) => <div key={p} className="card p-5"><dt className="font-semibold">{p}</dt><dd className="mt-1 text-sm text-muted">{r}</dd></div>)}
          </dl>
        </section>
      </main>
    </>
  );
}
