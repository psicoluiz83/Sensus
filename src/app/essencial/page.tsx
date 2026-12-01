"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Logo, Topo } from "@/components/ui";
import { MEDIDAS, ROTULO_HIERARQUIA, dimPorCodigo } from "@/lib/instrumento";

/**
 * Sensus Essencial: avaliação preliminar dos fatores psicossociais para micro e
 * pequenas empresas (até 10 trabalhadores, gratuita). Tudo fica no navegador.
 */
const PERGUNTAS: { cod: string; texto: string }[] = [
  { cod: "SOB", texto: "As pessoas costumam fazer horas extras, pular pausas ou levar trabalho para casa para dar conta?" },
  { cod: "SUB", texto: "Há funções com longos períodos sem tarefa ou com trabalho muito repetitivo?" },
  { cod: "CON", texto: "As pessoas têm pouca liberdade para organizar a ordem e o ritmo do próprio trabalho?" },
  { cod: "PAP", texto: "Há dúvida sobre quem faz o quê, ou ordens contraditórias de pessoas diferentes?" },
  { cod: "SUP", texto: "Falta apoio da chefia, treinamento ou ferramentas para fazer o trabalho?" },
  { cod: "REC", texto: "Há queixas de falta de reconhecimento, salário incompatível ou falta de perspectiva?" },
  { cod: "JUS", texto: "Há percepção de favorecimento ou de regras aplicadas de forma desigual?" },
  { cod: "MUD", texto: "Houve mudanças recentes (sistemas, metas, horários, estrutura) sem aviso ou preparo?" },
  { cod: "REL", texto: "Há conflitos frequentes entre colegas ou com a chefia?" },
  { cod: "COM", texto: "A informação chega atrasada ou confusa, ou é difícil se comunicar (ruído, distância, turnos)?" },
  { cod: "ISO", texto: "Alguém trabalha sozinho, em local afastado ou em teletrabalho a maior parte do tempo?" },
  { cod: "EVT", texto: "A atividade expõe a assaltos, agressões, ameaças, acidentes graves ou situações traumáticas?" },
  { cod: "ASS", texto: "Já houve relato ou suspeita de humilhação, assédio moral, assédio sexual ou discriminação?" },
  { cod: "EMO", texto: "O trabalho envolve atender pessoas em sofrimento, irritadas ou agressivas?" },
  { cod: "JOR", texto: "Há turnos, plantões, trabalho noturno ou escalas que atrapalham o descanso e a vida familiar?" },
  { cod: "INS", texto: "Há medo de demissão ou sensação de instabilidade no emprego?" },
];
const OPCOES = ["Não ocorre", "Às vezes", "Com frequência"];
const CHAVE = "sensus-essencial-v1";

interface Estado {
  empresa: { nome: string; cnpj: string; trabalhadores: string; atividade: string; responsavel: string; cidade: string };
  respostas: Record<string, number>;
  consulta: { data: string; participantes: string; resumo: string };
  medidas: Record<string, { adotar: boolean; quem: string; prazo: string }>;
}
const inicial: Estado = {
  empresa: { nome: "", cnpj: "", trabalhadores: "", atividade: "", responsavel: "", cidade: "" },
  respostas: {},
  consulta: { data: "", participantes: "", resumo: "" },
  medidas: {},
};

const situacao = (cod: string, v: number | undefined) => {
  if (v === undefined) return null;
  const critico = cod === "ASS" || cod === "EVT";
  if (v === 0) return { rot: "Ausente", cor: "var(--risco-baixo)", acao: false };
  if (v === 1 && !critico) return { rot: "Atenção", cor: "var(--risco-medio)", acao: true };
  return { rot: critico ? "Presente: prioridade" : "Presente", cor: critico ? "var(--risco-critico)" : "var(--risco-alto)", acao: true };
};

export default function Essencial() {
  const [e, setE] = useState<Estado>(inicial);
  const [passo, setPasso] = useState(1);
  const [pronto, setPronto] = useState(false);

  useEffect(() => {
    try {
      const s = localStorage.getItem(CHAVE);
      if (s) setE({ ...inicial, ...JSON.parse(s) });
    } catch { /* sem armazenamento */ }
    setPronto(true);
  }, []);
  useEffect(() => {
    if (!pronto) return;
    try { localStorage.setItem(CHAVE, JSON.stringify(e)); } catch { /* ignora */ }
  }, [e, pronto]);

  const n = Number(e.empresa.trabalhadores) || 0;
  const presentes = useMemo(() => PERGUNTAS.filter((p) => situacao(p.cod, e.respostas[p.cod])?.acao), [e.respostas]);
  const respondidas = Object.keys(e.respostas).length;
  const set = <K extends keyof Estado>(k: K, v: Estado[K]) => setE({ ...e, [k]: v });
  const ENT = "mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm";

  return (
    <>
      <div className="print:hidden"><Topo><Link href="/" className="rounded-full px-3 py-2 text-sm text-muted hover:text-ink">Sensus completo</Link></Topo></div>
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 print:hidden">
        <span className="eyebrow">Sensus Essencial · grátis até 10 trabalhadores</span>
        <h1 className="mt-4 text-3xl sm:text-4xl">Avaliação preliminar dos fatores psicossociais</h1>
        <p className="mt-3 text-muted">Para micro e pequenas empresas. Em 15 minutos você identifica os fatores de risco psicossocial do seu negócio, escolhe medidas simples e imprime o documento. Os dados ficam só neste navegador.</p>

        <ol className="mt-6 flex flex-wrap gap-2 text-sm">
          {["Empresa", "Fatores", "Conversa com a equipe", "Medidas", "Documento"].map((t, i) => (
            <li key={t}><button type="button" onClick={() => setPasso(i + 1)} className="rounded-full px-3 py-1.5" style={{ background: passo === i + 1 ? "var(--acc-soft)" : "var(--surface2)", color: passo === i + 1 ? "var(--acc-ink)" : "var(--muted)" }}>{i + 1}. {t}</button></li>
          ))}
        </ol>

        <section className="card mt-6 p-6">
          {passo === 1 && (
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm sm:col-span-2">Nome da empresa<input value={e.empresa.nome} onChange={(x) => set("empresa", { ...e.empresa, nome: x.target.value })} className={ENT} /></label>
              <label className="text-sm">CNPJ<input value={e.empresa.cnpj} onChange={(x) => set("empresa", { ...e.empresa, cnpj: x.target.value })} className={ENT} /></label>
              <label className="text-sm">Número de trabalhadores<input type="number" min={1} value={e.empresa.trabalhadores} onChange={(x) => set("empresa", { ...e.empresa, trabalhadores: x.target.value })} className={ENT} /></label>
              <label className="text-sm sm:col-span-2">Atividade principal (o que a equipe faz no dia a dia)<textarea rows={2} value={e.empresa.atividade} onChange={(x) => set("empresa", { ...e.empresa, atividade: x.target.value })} className={ENT} /></label>
              <label className="text-sm">Responsável pela avaliação<input value={e.empresa.responsavel} onChange={(x) => set("empresa", { ...e.empresa, responsavel: x.target.value })} className={ENT} /></label>
              <label className="text-sm">Cidade<input value={e.empresa.cidade} onChange={(x) => set("empresa", { ...e.empresa, cidade: x.target.value })} className={ENT} /></label>
              {n > 10 && <p className="rounded-lg bg-surface2 p-3 text-sm sm:col-span-2">Com mais de 10 trabalhadores, recomendamos o <Link href="/" className="underline">Sensus completo</Link>: pesquisa anônima com a equipe, análise da clínica parceira e inventário assinado. Você pode usar o Essencial como primeiro passo.</p>}
              <p className="text-xs text-muted sm:col-span-2">Microempresas e empresas de pequeno porte de grau de risco 1 e 2 podem ser dispensadas de elaborar o PGR, mas continuam obrigadas à avaliação ergonômica preliminar (NR-17), que inclui os fatores psicossociais. Confira o enquadramento da sua empresa com o contador ou o profissional de segurança do trabalho.</p>
              <div className="sm:col-span-2"><button type="button" onClick={() => setPasso(2)} className="btn text-sm">Continuar</button></div>
            </div>
          )}

          {passo === 2 && (
            <div>
              <p className="mb-4 text-sm text-muted">Responda pensando nos últimos 6 meses. Na dúvida, marque “Às vezes” e confirme na conversa com a equipe. ({respondidas}/{PERGUNTAS.length})</p>
              <ol className="space-y-5">
                {PERGUNTAS.map((p, i) => (
                  <li key={p.cod}>
                    <p className="text-sm font-medium"><span className="font-mono text-xs text-muted">{i + 1}.</span> {p.texto} <span className="text-xs text-muted">({dimPorCodigo.get(p.cod)?.fator_guia_mte ?? dimPorCodigo.get(p.cod)?.nome})</span></p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {OPCOES.map((o, v) => (
                        <label key={o} className="cursor-pointer rounded-full border px-3 py-1.5 text-sm" style={{ borderColor: e.respostas[p.cod] === v ? "var(--sensus)" : "var(--line)", background: e.respostas[p.cod] === v ? "var(--acc-soft)" : undefined }}>
                          <input type="radio" name={p.cod} className="sr-only" checked={e.respostas[p.cod] === v} onChange={() => set("respostas", { ...e.respostas, [p.cod]: v })} />{o}
                        </label>
                      ))}
                    </div>
                  </li>
                ))}
              </ol>
              <button type="button" onClick={() => setPasso(3)} className="btn mt-6 text-sm">Continuar</button>
            </div>
          )}

          {passo === 3 && (
            <div className="grid gap-3 sm:grid-cols-2">
              <p className="text-sm text-muted sm:col-span-2">A NR-1 pede que os trabalhadores sejam ouvidos. Faça uma conversa curta com a equipe (15 a 30 minutos), apresente os fatores marcados e pergunte o que mais pesa no dia a dia e o que poderia melhorar. Registre aqui, sem nomes.</p>
              <label className="text-sm">Data da conversa<input type="date" value={e.consulta.data} onChange={(x) => set("consulta", { ...e.consulta, data: x.target.value })} className={ENT} /></label>
              <label className="text-sm">Participantes<input type="number" min={0} value={e.consulta.participantes} onChange={(x) => set("consulta", { ...e.consulta, participantes: x.target.value })} className={ENT} /></label>
              <label className="text-sm sm:col-span-2">O que a equipe trouxe e o que foi combinado<textarea rows={4} value={e.consulta.resumo} onChange={(x) => set("consulta", { ...e.consulta, resumo: x.target.value })} className={ENT} /></label>
              <div className="sm:col-span-2"><button type="button" onClick={() => setPasso(4)} className="btn text-sm">Continuar</button></div>
            </div>
          )}

          {passo === 4 && (
            <div>
              {presentes.length === 0 ? <p className="text-sm">Nenhum fator marcado como presente. Mantenha a avaliação atualizada e refaça a cada ano ou quando houver mudanças.</p> : (
                <ul className="space-y-5">
                  {presentes.map((p) => {
                    const d = dimPorCodigo.get(p.cod)!;
                    const s = situacao(p.cod, e.respostas[p.cod])!;
                    return (
                      <li key={p.cod}>
                        <p className="text-sm"><b>{d.nome}</b> <span className="font-bold" style={{ color: s.cor }}>· {s.rot}</span></p>
                        <ul className="mt-2 space-y-2">
                          {MEDIDAS.filter((m) => m.dimensao_id === d.id).map((m) => {
                            const st = e.medidas[m.id] ?? { adotar: false, quem: "", prazo: "" };
                            return (
                              <li key={m.id} className="rounded-lg bg-surface2 p-3 text-sm">
                                <label className="flex items-start gap-2"><input type="checkbox" className="mt-1" checked={st.adotar} onChange={(x) => set("medidas", { ...e.medidas, [m.id]: { ...st, adotar: x.target.checked } })} />
                                  <span><b>{m.titulo}</b> <span className="text-xs text-muted">({ROTULO_HIERARQUIA[m.hierarquia]})</span><span className="block text-xs text-muted">{m.descricao}</span></span></label>
                                {st.adotar && (
                                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                                    <input placeholder="Quem cuida" value={st.quem} onChange={(x) => set("medidas", { ...e.medidas, [m.id]: { ...st, quem: x.target.value } })} className={ENT} />
                                    <input type="date" value={st.prazo} onChange={(x) => set("medidas", { ...e.medidas, [m.id]: { ...st, prazo: x.target.value } })} className={ENT} />
                                  </div>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      </li>
                    );
                  })}
                </ul>
              )}
              <button type="button" onClick={() => setPasso(5)} className="btn mt-6 text-sm">Ver documento</button>
            </div>
          )}

          {passo === 5 && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted">Confira o documento abaixo, imprima, assine e guarde junto com os documentos de segurança do trabalho.</p>
              <div className="flex gap-2">
                <button type="button" onClick={() => window.print()} className="btn text-sm">Imprimir ou salvar em PDF</button>
                <button type="button" onClick={() => { if (confirm("Apagar tudo e começar de novo?")) { setE(inicial); setPasso(1); } }} className="rounded-full border border-line px-4 py-2 text-sm">Recomeçar</button>
              </div>
            </div>
          )}
        </section>
      </main>

      {passo === 5 && <Documento e={e} />}
    </>
  );
}

function Documento({ e }: { e: Estado }) {
  const linhas = PERGUNTAS.map((p) => ({ p, d: dimPorCodigo.get(p.cod)!, s: situacao(p.cod, e.respostas[p.cod]) }));
  const adotadas = MEDIDAS.filter((m) => e.medidas[m.id]?.adotar);
  return (
    <article className="inventario mx-auto mb-10 max-w-4xl bg-white p-8 text-[13px] leading-relaxed text-neutral-900 shadow-xl print:mb-0 print:shadow-none" style={{ fontFamily: "Arial, sans-serif" }}>
      <header className="flex items-start justify-between border-b-2 border-neutral-800 pb-3">
        <div>
          <p className="text-[11px] uppercase tracking-wider text-neutral-500">Avaliação ergonômica preliminar · fatores psicossociais (NR-17 e NR-1)</p>
          <h1 className="text-xl font-bold" style={{ fontFamily: "Arial" }}>{e.empresa.nome || "(nome da empresa)"}</h1>
          <p>{e.empresa.cnpj && `CNPJ ${e.empresa.cnpj} · `}{e.empresa.trabalhadores || "?"} trabalhadores · {e.empresa.cidade}</p>
        </div>
        <span className="text-neutral-800"><Logo tamanho={32} /></span>
      </header>
      <h2 className="mt-4 text-sm font-bold uppercase">1. Atividade</h2>
      <p>{e.empresa.atividade || "—"}</p>
      <h2 className="mt-4 text-sm font-bold uppercase">2. Fatores de risco psicossocial (Guia MTE, 2025)</h2>
      <table className="mt-1 w-full border-collapse text-[12px]">
        <thead><tr className="bg-neutral-100"><th className="border p-1 text-left">Fator</th><th className="border p-1 text-left">Situação observada</th><th className="border p-1">Avaliação</th></tr></thead>
        <tbody>{linhas.map(({ p, d, s }) => <tr key={p.cod}><td className="border p-1">{d.fator_guia_mte ?? d.nome}</td><td className="border p-1">{p.texto} <i>{e.respostas[p.cod] !== undefined ? OPCOES[e.respostas[p.cod]] : "não avaliado"}</i></td><td className="border p-1 text-center font-bold">{s?.rot ?? "—"}</td></tr>)}</tbody>
      </table>
      <h2 className="mt-4 text-sm font-bold uppercase">3. Participação dos trabalhadores</h2>
      <p>{e.consulta.data ? `Conversa em ${new Date(e.consulta.data + "T12:00").toLocaleDateString("pt-BR")}, com ${e.consulta.participantes || "?"} participante(s).` : "Conversa com a equipe ainda não registrada."} {e.consulta.resumo}</p>
      <h2 className="mt-4 text-sm font-bold uppercase">4. Medidas de prevenção adotadas</h2>
      {adotadas.length === 0 ? <p>Nenhuma medida selecionada.</p> : (
        <table className="mt-1 w-full border-collapse text-[12px]">
          <thead><tr className="bg-neutral-100"><th className="border p-1 text-left">Medida</th><th className="border p-1 text-left">Tipo</th><th className="border p-1 text-left">Responsável</th><th className="border p-1">Prazo</th></tr></thead>
          <tbody>{adotadas.map((m) => <tr key={m.id}><td className="border p-1">{m.titulo}: {m.descricao}</td><td className="border p-1">{ROTULO_HIERARQUIA[m.hierarquia]}</td><td className="border p-1">{e.medidas[m.id].quem || "—"}</td><td className="border p-1 text-center">{e.medidas[m.id].prazo ? new Date(e.medidas[m.id].prazo + "T12:00").toLocaleDateString("pt-BR") : "—"}</td></tr>)}</tbody>
        </table>
      )}
      <p className="mt-4 text-[11px] text-neutral-600">Avaliação preliminar e qualitativa, feita pelo empregador com participação dos trabalhadores. Se forem identificados fatores presentes com prioridade, ou se as medidas não resolverem, recomenda-se avaliação aprofundada com profissional habilitado. Revisar a cada ano ou quando houver mudança relevante no trabalho.</p>
      <div className="mt-10 grid grid-cols-2 gap-10 text-center text-[12px]">
        <div className="border-t border-neutral-500 pt-1">{e.empresa.responsavel || "Responsável pela avaliação"}<br />{new Date().toLocaleDateString("pt-BR")}</div>
        <div className="border-t border-neutral-500 pt-1">Representante dos trabalhadores</div>
      </div>
      <p className="mt-6 text-[10px] text-neutral-400">Gerado com o Sensus Essencial · sensus.sagitas.com.br/essencial</p>
    </article>
  );
}
