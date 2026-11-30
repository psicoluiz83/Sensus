import { BotaoTema } from "@/components/BotaoTema";

const perfis = [
  {
    titulo: "Empresa (RH, SESMT, SST)",
    texto: "Cadastra setores e GHEs, dispara a pesquisa, acompanha a adesão e conduz o plano de ação com evidências.",
  },
  {
    titulo: "Clínica parceira",
    texto: "Analisa os resultados, ajusta a classificação com parecer técnico e assina o Inventário de Riscos com o CRP.",
  },
  {
    titulo: "Colaborador",
    texto: "Responde de forma anônima pelo celular, sem senha, e pode pedir escuta psicológica direto à clínica.",
  },
];

const garantias = [
  "Nenhum resultado individual. Setores com menos de 5 respostas são agrupados automaticamente.",
  "A resposta não guarda vínculo com o convite, com o nome nem com o horário de envio.",
  "O inventário só fica disponível ao RH depois de validado e assinado pelo psicólogo.",
  "Pedidos de acolhimento são vistos apenas pela clínica, nunca pela empresa.",
];

export default function Inicio() {
  return (
    <main className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
      <header className="flex items-center justify-between py-6">
        <span className="font-display text-xl font-extrabold tracking-tight">
          Sensus<span className="text-acc">.</span>
        </span>
        <BotaoTema />
      </header>

      <section className="py-16 sm:py-24">
        <span className="eyebrow">NR-1 · GRO · PGR</span>
        <h1 className="mt-5 max-w-3xl text-4xl sm:text-6xl">
          Riscos psicossociais medidos com método, sigilo e assinatura técnica.
        </h1>
        <p className="mt-6 max-w-2xl text-lg text-muted">
          O Sensus une software e clínica: a empresa coleta e acompanha, o psicólogo valida e assina, e o colaborador
          participa sem se expor.
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {perfis.map((p) => (
          <article key={p.titulo} className="card p-6">
            <h2 className="text-lg">{p.titulo}</h2>
            <p className="mt-2 text-muted">{p.texto}</p>
          </article>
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

      <footer className="mt-24 text-sm text-muted">Um sistema Sagitas · Laguna/SC</footer>
    </main>
  );
}
