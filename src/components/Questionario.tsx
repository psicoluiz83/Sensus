"use client";

import { useMemo, useState } from "react";
import { DIMENSOES, INSTRUMENTO, PERGUNTAS } from "@/lib/instrumento";
import { BotaoApoio } from "./ApoioModal";
import { Logo } from "./ui";

export interface RespostaEnvio {
  pergunta_id: string;
  valor: number;
}

interface Props {
  empresa: string;
  setor: string;
  modoTeste: boolean;
  textoTeste?: string;
  onEnviar: (r: RespostaEnvio[]) => Promise<void>;
  onApoio: (d: { nome: string; contato: string; motivo: string }) => Promise<void>;
  /** Conteúdo extra exibido na tela de conclusão. */
  posEnvio?: React.ReactNode;
}

/** Questionário do trabalhador: mobile-first, por etapas, uma dimensão por tela. */
export function Questionario({ empresa, setor, modoTeste, textoTeste, onEnviar, onApoio, posEnvio }: Props) {
  const [etapa, setEtapa] = useState<"termo" | "filtro" | "itens" | "enviando" | "fim" | "erro">("termo");
  const [aceite, setAceite] = useState(false);
  const [filtro, setFiltro] = useState<boolean | null>(null);
  const [pagina, setPagina] = useState(0);
  const [resp, setResp] = useState<Record<string, number>>({});
  const [faltando, setFaltando] = useState(false);

  const comFiltro = DIMENSOES.filter((d) => d.pergunta_filtro);
  const paginas = useMemo(
    () => DIMENSOES.filter((d) => !d.pergunta_filtro || filtro === true).map((d) => ({ d, itens: PERGUNTAS.filter((p) => p.dimensao_id === d.id) })),
    [filtro],
  );
  const atual = paginas[pagina];
  const total = paginas.reduce((s, p) => s + p.itens.length, 0);
  const feitas = paginas.reduce((s, p) => s + p.itens.filter((i) => resp[i.id] !== undefined).length, 0);

  function avancar() {
    if (atual.itens.some((i) => resp[i.id] === undefined)) {
      setFaltando(true);
      return;
    }
    setFaltando(false);
    if (pagina < paginas.length - 1) {
      setPagina(pagina + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else enviar();
  }

  async function enviar() {
    setEtapa("enviando");
    const ids = new Set(paginas.flatMap((p) => p.itens.map((i) => i.id)));
    try {
      await onEnviar(Object.entries(resp).filter(([id]) => ids.has(id)).map(([pergunta_id, valor]) => ({ pergunta_id, valor })));
      setEtapa("fim");
    } catch {
      setEtapa("erro");
    }
  }

  return (
    <div className="mx-auto min-h-dvh max-w-xl px-4 pb-28 pt-5">
      <header className="mb-5 flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 font-display font-extrabold"><Logo tamanho={24} /> Sensus</span>
        <span className="text-right text-xs text-muted">{empresa}<br />{setor}</span>
      </header>
      {modoTeste && (
        <p className="mb-4 rounded-lg px-3 py-2 text-xs" style={{ background: "var(--acc-soft)", color: "var(--acc-ink)" }}>
          {textoTeste ?? "Versão de teste. Responda à vontade: nada aqui identifica você."}
        </p>
      )}

      {etapa === "termo" && (
        <section className="space-y-4">
          <h1 className="text-2xl">Pesquisa sobre as condições de trabalho</h1>
          <p>{INSTRUMENTO.instrucoes}</p>
          <div className="card space-y-2 p-4 text-sm">
            <h2 className="text-base">Termo de consentimento (LGPD)</h2>
            <ul className="list-disc space-y-1.5 pl-5 text-muted">
              <li>A finalidade é identificar e prevenir riscos psicossociais no trabalho, como exige a NR-1.</li>
              <li>Você não informa nome, e-mail nem cargo. A resposta é gravada sem o seu convite e sem o horário.</li>
              <li>A empresa só vê resultados somados de grupos com pelo menos 5 pessoas. As respostas individuais ficam apenas com a clínica parceira, sob sigilo profissional.</li>
              <li>A participação é voluntária. Você pode parar a qualquer momento, e nada acontece se não responder.</li>
              <li>Os dados são tratados com base na Lei 13.709/2018 (LGPD) e guardados pelo prazo exigido pela NR-1.</li>
            </ul>
          </div>
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" checked={aceite} onChange={(e) => setAceite(e.target.checked)} className="mt-1 h-5 w-5 accent-[var(--sensus)]" />
            Li e concordo em participar de forma anônima e voluntária.
          </label>
          <button type="button" disabled={!aceite} onClick={() => setEtapa(comFiltro.length ? "filtro" : "itens")} className="btn w-full justify-center disabled:opacity-40">
            Começar ({total || PERGUNTAS.length} perguntas, cerca de 12 minutos)
          </button>
        </section>
      )}

      {etapa === "filtro" && (
        <section className="space-y-4">
          <h1 className="text-xl">Antes de começar</h1>
          {comFiltro.map((d) => (
            <fieldset key={d.id} className="space-y-3">
              <legend className="mb-2">{d.pergunta_filtro}</legend>
              {[true, false].map((v) => (
                <label key={String(v)} className="flex items-center gap-3 rounded-xl border border-line px-4 py-3" style={{ borderColor: filtro === v ? "var(--sensus)" : undefined }}>
                  <input type="radio" name="filtro" checked={filtro === v} onChange={() => setFiltro(v)} className="h-5 w-5 accent-[var(--sensus)]" />
                  {v ? "Sim" : "Não"}
                </label>
              ))}
            </fieldset>
          ))}
          <button type="button" disabled={filtro === null} onClick={() => { setEtapa("itens"); setPagina(0); }} className="btn w-full justify-center disabled:opacity-40">
            Continuar
          </button>
        </section>
      )}

      {etapa === "itens" && atual && (
        <section>
          <div className="mb-4">
            <div className="flex justify-between text-xs text-muted">
              <span>Parte {pagina + 1} de {paginas.length}</span>
              <span className="font-mono">{Math.round((100 * feitas) / Math.max(total, 1))}%</span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface2">
              <div className="h-full rounded-full transition-all" style={{ width: `${(100 * feitas) / Math.max(total, 1)}%`, background: "var(--sensus)" }} />
            </div>
          </div>
          <h1 className="text-xl">{atual.d.nome}</h1>
          <p className="mt-1 text-sm text-muted">Pensando nos {atual.d.periodo_referencia ?? INSTRUMENTO.periodo_referencia}, com que frequência…</p>
          <ol className="mt-5 space-y-6">
            {atual.itens.map((p, n) => {
              const sem = faltando && resp[p.id] === undefined;
              return (
                <li key={p.id}>
                  <fieldset>
                    <legend className="mb-3 font-medium" style={{ color: sem ? "var(--risco-critico)" : undefined }}>
                      <span className="mr-1 font-mono text-xs text-muted">{n + 1}.</span> {p.texto}
                    </legend>
                    <div className="grid grid-cols-5 gap-1.5">
                      {atual.d.rotulos_escala.map((rot, v) => {
                        const marcado = resp[p.id] === v;
                        return (
                          <label key={v} className="flex min-w-0 cursor-pointer flex-col items-center gap-1 rounded-xl border px-0.5 py-2.5 text-center text-[10px] leading-tight transition [overflow-wrap:anywhere] sm:text-[11px]"
                            style={{ borderColor: marcado ? "var(--sensus)" : "var(--line)", background: marcado ? "var(--acc-soft)" : "var(--surface)", fontWeight: marcado ? 700 : 400 }}>
                            <input type="radio" name={p.id} className="sr-only" checked={marcado} onChange={() => setResp({ ...resp, [p.id]: v })} />
                            <span className="font-mono text-sm">{v}</span>
                            <span lang="pt-BR" style={{ hyphens: "auto" }}>{rot}</span>
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                </li>
              );
            })}
          </ol>
          {faltando && <p className="mt-4 text-sm" style={{ color: "var(--risco-critico)" }}>Responda todas as perguntas desta parte para continuar.</p>}
          <div className="mt-6 flex gap-2">
            {pagina > 0 && (
              <button type="button" onClick={() => setPagina(pagina - 1)} className="rounded-full border border-line px-5 py-3 text-sm">Voltar</button>
            )}
            <button type="button" onClick={avancar} className="btn flex-1 justify-center">
              {pagina < paginas.length - 1 ? "Próxima parte" : "Enviar respostas"}
            </button>
          </div>
        </section>
      )}

      {etapa === "enviando" && <p className="py-20 text-center">Enviando com segurança…</p>}
      {etapa === "erro" && (
        <section className="space-y-4 py-10 text-center">
          <h1 className="text-xl">Não foi possível enviar</h1>
          <p className="text-muted">O link pode ter expirado ou já ter sido usado. Se o problema continuar, avise o RH ou a clínica.</p>
          <button type="button" onClick={enviar} className="btn">Tentar de novo</button>
        </section>
      )}
      {etapa === "fim" && (
        <section className="space-y-4 py-10 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full text-2xl" style={{ background: "var(--acc-soft)", color: "var(--acc-ink)" }}>✓</div>
          <h1 className="text-2xl">Obrigado pela participação</h1>
          <p className="text-muted">Suas respostas foram gravadas sem nenhuma informação que identifique você, e o link de acesso foi invalidado. Os resultados serão analisados pela clínica parceira e apresentados somados, por grupo.</p>
          <p className="text-sm">Se precisar conversar com um psicólogo, use o botão abaixo a qualquer momento.</p>
          {posEnvio}
        </section>
      )}

      <BotaoApoio onEnviar={onApoio} modoTeste={modoTeste} />
    </div>
  );
}
