import Link from "next/link";
import { EMPRESA_DEMO } from "@/lib/demo/gerador";

const PERFIS = [
  { href: "/demo/empresa", titulo: "Empresa (RH, SESMT, SST)", texto: "Comece pela Jornada NR-1: ela mostra cada etapa, o próximo passo e o porquê. Depois explore resultados, plano de ação, canais, custos, cursos e o Selo.", passo: "Comece por aqui" },
  { href: "/demo/clinica", titulo: "Clínica parceira (psicólogo)", texto: "Auditoria da classificação com justificativa, assistente de redação do parecer, assinatura do inventário, canal de escuta, denúncias e retorno ao trabalho.", passo: "Depois, valide e assine" },
  { href: "/demo/lider", titulo: "Liderança", texto: "Resultado agregado da própria equipe, ações práticas por fator e cursos para líderes.", passo: "Veja o que o líder vê" },
  { href: "/demo/colaborador", titulo: "Trabalhador", texto: "Questionário acessível no celular, pedido de apoio psicológico, canal de denúncias com protocolo e cursos com certificado.", passo: "Experimente responder" },
];

const MODULOS = [
  ["Jornada NR-1", "O ciclo completo em 11 etapas, com situação e próximo passo."],
  ["Diagnóstico e inventário", "Questionário de 73 itens, matriz 5x5, análise clínica e assinatura."],
  ["Plano de ação e eficácia", "5W2H com evidências e aferição por pulsos."],
  ["Canal de denúncias", "Anônimo, com protocolo e senha, operado pela clínica ou pela empresa."],
  ["Canal de escuta", "Pedido de apoio direto à clínica, sem passar pelo RH."],
  ["Custo e previdência", "Afastamentos agregados, custo estimado e efeito no FAP."],
  ["Sensus Capacita", "Cursos com avaliação e certificado verificável."],
  ["Retorno ao trabalho", "Plano conduzido pela clínica com combinados para a liderança."],
  ["Selo Sensus", "Reconhecimento público com página de verificação."],
  ["Integração SST e PGR", "Exportação em CSV e JSON e texto pronto para o PGR."],
];

export default function HubDemo() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-8">
      <span className="eyebrow">Demonstração</span>
      <h1 className="mt-4 text-3xl sm:text-4xl">{EMPRESA_DEMO.nome}, uma empresa fictícia com 149 trabalhadores</h1>
      <p className="mt-3 max-w-3xl text-muted">
        No menu lateral, troque o plano simulado (Base, Profissional ou Integral) para ver quais módulos cada um libera; veja os <Link href="/planos" className="font-bold underline">planos e preços</Link>. Os resultados foram calculados pelo motor de risco real do Sensus, a partir de 108 respostas sintéticas. Escolha um perfil no menu ou nos cartões abaixo. Tudo o que você fizer fica salvo neste navegador e é apagado todos os dias às 23:59.
      </p>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {PERFIS.map((p, i) => (
          <Link key={p.href} href={p.href} className="card cartao-cor group flex flex-col p-6 transition hover:-translate-y-0.5" style={{ ["--cor" as string]: ["var(--c-diag)", "var(--c-saude)", "var(--c-gestao)", "var(--c-fora)"][i] }}>
            <span className="font-mono text-xs text-muted">{i + 1} · {p.passo}</span>
            <h2 className="mt-2 text-xl">{p.titulo}</h2>
            <p className="mt-2 flex-1 text-sm text-muted">{p.texto}</p>
            <span className="mt-4 text-sm font-bold" style={{ color: "var(--cor)" }}>Entrar →</span>
          </Link>
        ))}
      </div>
      <h2 className="mt-12 text-xl">O que você encontra</h2>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {MODULOS.map(([t, d]) => (
          <li key={t} className="card cartao-cor p-4 text-sm" style={{ ["--cor" as string]: ["var(--c-inicio)", "var(--c-diag)", "var(--c-gestao)", "var(--c-saude)", "var(--c-fora)", "var(--c-conta)"][MODULOS.findIndex(([x]) => x === t) % 6] }}><b className="block">{t}</b><span className="text-muted">{d}</span></li>
        ))}
      </ul>
      <div className="card mt-10 p-6">
        <h2 className="text-lg">Questionário de teste com gravação real</h2>
        <p className="mt-2 text-sm text-muted">Este link grava as respostas no banco do Sensus, numa campanha de teste, com todas as regras de anonimato ativas.</p>
        <Link href="/r/teste-sensus-2026" className="btn mt-4 text-sm">Responder ao questionário de teste</Link>
      </div>
    </main>
  );
}
