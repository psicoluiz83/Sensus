import Link from "next/link";
import { EMPRESA_DEMO } from "@/lib/demo/gerador";

const PERFIS = [
  {
    href: "/demo/empresa",
    titulo: "Empresa (RH, SESMT, SST)",
    texto: "Adesão por setor, matriz de risco 5x5, radar por fator, plano de ação em Kanban e o inventário depois de assinado.",
    passo: "Comece por aqui",
  },
  {
    href: "/demo/clinica",
    titulo: "Clínica parceira (psicólogo)",
    texto: "Fila de empresas, auditoria da classificação com justificativa, parecer técnico, assinatura do inventário e canal de escuta.",
    passo: "Depois, valide e assine",
  },
  {
    href: "/demo/colaborador",
    titulo: "Trabalhador",
    texto: "Termo LGPD, questionário por etapas no celular e o botão de apoio psicológico. A sua resposta entra no painel do RH, e um pedido de apoio aparece na tela da clínica.",
    passo: "Experimente responder",
  },
];

export default function HubDemo() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <span className="eyebrow">Demonstração</span>
      <h1 className="mt-4 text-3xl sm:text-4xl">{EMPRESA_DEMO.nome}, uma empresa fictícia com 149 trabalhadores</h1>
      <p className="mt-3 max-w-3xl text-muted">
        Os resultados foram calculados pelo motor de risco real do Sensus, a partir de 108 respostas sintéticas ao questionário de 73 perguntas. Alguns setores têm menos de 5 respostas, para você ver o agrupamento automático em ação. Tudo o que você fizer aqui (respostas, ajustes, assinatura, plano de ação, pedidos de apoio) fica salvo neste navegador e é apagado todos os dias às 23:59.
      </p>
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {PERFIS.map((p, i) => (
          <Link key={p.href} href={p.href} className="card group flex flex-col p-6 transition hover:-translate-y-0.5">
            <span className="font-mono text-xs text-muted">{i + 1} · {p.passo}</span>
            <h2 className="mt-2 text-xl">{p.titulo}</h2>
            <p className="mt-2 flex-1 text-sm text-muted">{p.texto}</p>
            <span className="mt-4 text-sm font-bold text-acc-ink">Entrar →</span>
          </Link>
        ))}
      </div>
      <div className="card mt-8 p-6">
        <h2 className="text-lg">Questionário de teste com gravação real</h2>
        <p className="mt-2 text-sm text-muted">
          Quer ver a coleta de verdade? Este link grava as respostas no banco do Sensus, numa campanha de teste, com todas as regras de anonimato ativas: o link não guarda quem respondeu, e a resposta fica sem horário.
        </p>
        <Link href="/r/teste-sensus-2026" className="btn mt-4 text-sm">Responder ao questionário de teste</Link>
      </div>
    </main>
  );
}
