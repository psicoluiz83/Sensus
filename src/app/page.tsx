import Link from "next/link";
import { Topo } from "@/components/ui";
import { MODULOS } from "@/lib/planos";

const perfis = [
  { titulo: "Empresa (RH, SESMT, SST)", texto: "Cadastra setores e GHEs, dispara a pesquisa, acompanha a adesão e conduz o plano de ação com evidências.", href: "/demo/empresa" },
  { titulo: "Clínica parceira", texto: "Analisa os resultados, ajusta a classificação com parecer técnico e assina o Inventário de Riscos com o CRP.", href: "/demo/clinica" },
  { titulo: "Trabalhador", texto: "Responde de forma anônima pelo celular, sem senha, e pode pedir escuta psicológica direto à clínica.", href: "/demo/colaborador" },
];

const garantias = [
  "Nenhum resultado individual. Setores com menos de 5 respostas são agrupados automaticamente.",
  "A resposta não guarda vínculo com o convite, com o nome nem com o horário de envio.",
  "O inventário só fica disponível ao RH depois de validado e assinado pelo psicólogo.",
  "Pedidos de acolhimento são vistos apenas pela clínica, nunca pela empresa.",
];

export default function Inicio() {
  return (
    <>
      <Topo>
        <a href="https://sagitas.com.br/sensus/" className="hidden rounded-full px-3 py-2 text-sm text-muted hover:text-ink sm:inline">Conheça o Sensus</a>
        <Link href="/planos" className="hidden rounded-full px-3 py-2 text-sm text-muted hover:text-ink sm:inline">Planos</Link>
        <Link href="/entrar" className="rounded-full border border-line px-3 py-2 text-sm">Entrar</Link>
      </Topo>
      <main className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
        <section className="faixa mt-6 px-6 py-14 sm:px-12 sm:py-20" style={{ ["--cor" as string]: "var(--sensus)" }}>
          <span className="eyebrow">NR-1 · GRO · PGR</span>
          <h1 className="mt-5 max-w-3xl text-4xl sm:text-6xl">Riscos psicossociais medidos com <em className="degrade not-italic">método, sigilo e assinatura técnica.</em></h1>
          <p className="faixa-sub mt-6 max-w-2xl text-lg">
            O Sensus une software e clínica: a empresa coleta e acompanha, o psicólogo valida e assina, e o trabalhador participa sem se expor.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/demo" className="btn">Abrir a demonstração</Link>
            <Link href="/r/teste-sensus-2026" className="rounded-full border px-5 py-3 font-bold" style={{ borderColor: "var(--band-line)" }}>Responder ao questionário de teste</Link>
          </div>
          <p className="mt-4 text-sm">Micro ou pequena empresa? Use o <Link href="/essencial" className="font-bold underline">Sensus Essencial</Link>, grátis até 10 trabalhadores.</p>
          <p className="faixa-sub mt-3 text-sm">Versão de testes. A demonstração usa uma empresa fictícia e guarda o que você fizer só neste navegador, com renovação todos os dias às 23:59. O questionário de teste grava respostas anônimas numa campanha de teste no servidor.</p>
        </section>

        <section className="mt-8 grid gap-4 sm:grid-cols-3">
          {perfis.map((p) => (
            <Link key={p.titulo} href={p.href} className="card cartao-cor block p-6 transition hover:-translate-y-0.5" style={{ ["--cor" as string]: ["var(--c-diag)", "var(--c-saude)", "var(--c-gestao)"][perfis.indexOf(p)] }}>
              <h2 className="text-lg">{p.titulo}</h2>
              <p className="mt-2 text-muted">{p.texto}</p>
            </Link>
          ))}
        </section>

        <section className="mt-16">
          <h2 className="text-2xl">Sigilo por desenho</h2>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {garantias.map((g) => (
              <li key={g} className="card flex gap-3 p-5">
                <span aria-hidden className="mt-2 h-2 w-2 shrink-0 rounded-full bg-acc" />
                <span>{g}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-16">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-2xl">Tudo o que a NR-1 pede, em um só lugar</h2>
            <Link href="/planos" className="text-sm font-bold underline">Ver planos e preços</Link>
          </div>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {MODULOS.filter((m) => m.id !== "ajuda").map((m) => (
              <li key={m.id} className="card cartao-cor p-4 text-sm" style={{ ["--cor" as string]: ["var(--c-inicio)", "var(--c-diag)", "var(--c-gestao)", "var(--c-saude)", "var(--c-fora)", "var(--c-conta)"][MODULOS.indexOf(m) % 6] }}><b className="block">{m.nome}</b><span className="text-muted">{m.descricao}</span></li>
            ))}
          </ul>
        </section>

        <footer className="mt-24 flex flex-wrap justify-between gap-3 text-sm text-muted">
          <span>Um sistema <a href="https://sagitas.com.br/" className="underline">Sagitas</a> · Laguna/SC</span>
          <span>Base normativa: NR-1 (cap. 1.5), Guia MTE de Fatores Psicossociais (2025), LGPD</span>
        </footer>
      </main>
    </>
  );
}
