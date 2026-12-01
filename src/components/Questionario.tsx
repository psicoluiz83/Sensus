"use client";

import { useEffect, useMemo, useState } from "react";
import { DIMENSOES, INSTRUMENTO, PERGUNTAS, type DimensaoInstrumento, type PerguntaInstrumento } from "@/lib/instrumento";
import { DIMENSOES_TRAD, ITENS_TRAD, NOMES_IDIOMA, TEXTOS, VOZ_IDIOMA, type Idioma } from "@/data/traducoes";
import { BotaoApoio } from "./ApoioModal";
import { VLibras } from "./VLibras";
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
  /** Pulsos e aferição de eficácia: só estas dimensões (ids). Null = instrumento completo. */
  dimensoes?: string[] | null;
  /** Tablet compartilhado: volta ao início sozinho depois de cada envio. */
  totem?: boolean;
}

/** Escala com ícones (independente de idioma e de leitura): de vazio a cheio. */
const ICONES = ["○", "◔", "◑", "◕", "●"];

function falar(texto: string, idioma: Idioma) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(texto);
  u.lang = VOZ_IDIOMA[idioma];
  u.rate = 0.92;
  window.speechSynthesis.speak(u);
}

/** Questionário do trabalhador: mobile-first, por etapas, uma dimensão por tela, com recursos de acessibilidade. */
export function Questionario({ empresa, setor, modoTeste, textoTeste, onEnviar, onApoio, posEnvio, dimensoes, totem }: Props) {
  const [idioma, setIdioma] = useState<Idioma>("pt");
  const [grande, setGrande] = useState(false);
  const [temVoz, setTemVoz] = useState(false);
  const [etapa, setEtapa] = useState<"termo" | "filtro" | "itens" | "enviando" | "fim" | "erro">("termo");
  const [aceite, setAceite] = useState(false);
  const [filtro, setFiltro] = useState<boolean | null>(null);
  const [pagina, setPagina] = useState(0);
  const [resp, setResp] = useState<Record<string, number>>({});
  const [faltando, setFaltando] = useState(false);
  const [contagem, setContagem] = useState(0);
  const T = TEXTOS[idioma];

  useEffect(() => setTemVoz(typeof window !== "undefined" && "speechSynthesis" in window), []);

  const dimsCampanha = useMemo(() => DIMENSOES.filter((d) => !dimensoes || dimensoes.includes(d.id)), [dimensoes]);
  const comFiltro = dimsCampanha.filter((d) => d.pergunta_filtro);
  const paginas = useMemo(
    () =>
      dimsCampanha
        .filter((d) => !d.pergunta_filtro || filtro === true)
        .map((d) => ({ d, itens: PERGUNTAS.filter((p) => p.dimensao_id === d.id) })),
    [dimsCampanha, filtro],
  );
  const atual = paginas[pagina];
  const total = paginas.reduce((s, p) => s + p.itens.length, 0);
  const totalPrevisto = dimsCampanha.reduce((s, d) => s + PERGUNTAS.filter((p) => p.dimensao_id === d.id).length, 0);
  const feitas = paginas.reduce((s, p) => s + p.itens.filter((i) => resp[i.id] !== undefined).length, 0);

  const nomeDim = (d: DimensaoInstrumento) => (idioma === "pt" ? d.nome : DIMENSOES_TRAD[idioma][d.codigo] ?? d.nome);
  const textoItem = (p: PerguntaInstrumento) => (idioma === "pt" ? p.texto : ITENS_TRAD[idioma][p.codigo] ?? p.texto);
  const escala = (d: DimensaoInstrumento) =>
    idioma === "pt" ? d.rotulos_escala : d.periodo_referencia?.includes("12") ? T.escalaOcorr : T.escalaFreq;
  const periodo = (d: DimensaoInstrumento) => (d.periodo_referencia?.includes("12") ? T.meses12 : T.meses6);

  function reiniciar() {
    setEtapa("termo");
    setAceite(false);
    setFiltro(null);
    setPagina(0);
    setResp({});
    setFaltando(false);
    window.scrollTo({ top: 0 });
  }

  // Tablet compartilhado: limpa tudo e volta ao início depois de 15 segundos
  useEffect(() => {
    if (!totem || etapa !== "fim") return;
    setContagem(15);
    const t = window.setInterval(() => setContagem((c) => c - 1), 1000);
    return () => window.clearInterval(t);
  }, [totem, etapa]);
  useEffect(() => {
    if (totem && etapa === "fim" && contagem === 0) reiniciar();
  }, [contagem, totem, etapa]);

  function avancar() {
    if (atual.itens.some((i) => resp[i.id] === undefined)) {
      setFaltando(true);
      return;
    }
    setFaltando(false);
    window.speechSynthesis?.cancel();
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

  function lerParte() {
    if (!atual) return;
    const opcoes = escala(atual.d).map((r, i) => `${i}, ${r}`).join("; ");
    falar(
      `${nomeDim(atual.d)}. ${T.frequencia(periodo(atual.d))} ${atual.itens.map((p, n) => `${n + 1}. ${textoItem(p)}`).join(" ")} ${opcoes}.`,
      idioma,
    );
  }

  return (
    <div className={`mx-auto min-h-dvh max-w-xl px-4 pb-28 pt-5 ${grande ? "text-[19px] leading-relaxed" : ""}`}>
      <header className="mb-4 flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 font-display font-extrabold"><Logo tamanho={24} /> Sensus</span>
        <span className="text-right text-xs text-muted">{empresa}<br />{setor}</span>
      </header>

      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm" role="group" aria-label="Acessibilidade">
        <label className="flex items-center gap-1.5">
          <span aria-hidden>🌐</span>
          <span className="sr-only">Idioma</span>
          <select value={idioma} onChange={(e) => { window.speechSynthesis?.cancel(); setIdioma(e.target.value as Idioma); }} className="rounded-lg border border-line bg-surface px-2 py-1.5">
            {(Object.keys(NOMES_IDIOMA) as Idioma[]).map((i) => <option key={i} value={i}>{NOMES_IDIOMA[i]}</option>)}
          </select>
        </label>
        <button type="button" onClick={() => setGrande(!grande)} aria-pressed={grande} className="rounded-lg border border-line px-3 py-1.5">A+ <span className="sr-only">{T.letra}</span></button>
        {temVoz && etapa === "itens" && (
          <>
            <button type="button" onClick={lerParte} className="rounded-lg border border-line px-3 py-1.5">🔊 {T.ouvirParte}</button>
            <button type="button" onClick={() => window.speechSynthesis.cancel()} className="rounded-lg border border-line px-3 py-1.5">⏹ {T.parar}</button>
          </>
        )}
      </div>

      {totem && <p className="mb-3 rounded-lg bg-surface2 px-3 py-2 text-xs">Tablet compartilhado: as respostas não ficam salvas no aparelho e a tela volta ao início depois do envio.</p>}
      {modoTeste && (
        <p className="mb-4 rounded-lg px-3 py-2 text-xs" style={{ background: "var(--acc-soft)", color: "var(--acc-ink)" }}>
          {textoTeste ?? "Versão de teste. Responda à vontade: nada aqui identifica você."}
        </p>
      )}

      {etapa === "termo" && (
        <section className="space-y-4">
          <h1 className="text-2xl">{T.titulo}</h1>
          <p>{idioma === "pt" ? INSTRUMENTO.instrucoes : T.instrucoes}</p>
          {temVoz && (
            <button type="button" onClick={() => falar(`${T.titulo}. ${idioma === "pt" ? INSTRUMENTO.instrucoes : T.instrucoes} ${T.termoTitulo}. ${T.termo.join(" ")}`, idioma)} className="rounded-lg border border-line px-3 py-1.5 text-sm">
              🔊 {T.ouvir}
            </button>
          )}
          <div className="card space-y-2 p-4 text-sm">
            <h2 className="text-base">{T.termoTitulo}</h2>
            <ul className="list-disc space-y-1.5 pl-5 text-muted">{T.termo.map((t) => <li key={t}>{t}</li>)}</ul>
          </div>
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" checked={aceite} onChange={(e) => setAceite(e.target.checked)} className="mt-1 h-5 w-5 accent-[var(--sensus)]" />
            {T.aceite}
          </label>
          <button type="button" disabled={!aceite} onClick={() => setEtapa(comFiltro.length ? "filtro" : "itens")} className="btn w-full justify-center disabled:opacity-40">
            {T.comecar(totalPrevisto)}
          </button>
        </section>
      )}

      {etapa === "filtro" && (
        <section className="space-y-4">
          <h1 className="text-xl">{T.antes}</h1>
          <fieldset className="space-y-3">
            <legend className="mb-2">
              {T.filtro}
              {temVoz && <button type="button" onClick={() => falar(`${T.filtro} ${T.sim}. ${T.nao}.`, idioma)} className="ml-2 align-middle text-sm" aria-label={T.ouvir}>🔊</button>}
            </legend>
            {[true, false].map((v) => (
              <label key={String(v)} className="flex items-center gap-3 rounded-xl border border-line px-4 py-3" style={{ borderColor: filtro === v ? "var(--sensus)" : undefined }}>
                <input type="radio" name="filtro" checked={filtro === v} onChange={() => setFiltro(v)} className="h-5 w-5 accent-[var(--sensus)]" />
                {v ? T.sim : T.nao}
              </label>
            ))}
          </fieldset>
          <button type="button" disabled={filtro === null} onClick={() => { setEtapa("itens"); setPagina(0); }} className="btn w-full justify-center disabled:opacity-40">{T.continuar}</button>
        </section>
      )}

      {etapa === "itens" && atual && (
        <section>
          <div className="mb-4">
            <div className="flex justify-between text-xs text-muted">
              <span>{T.parte(pagina + 1, paginas.length)}</span>
              <span className="font-mono">{Math.round((100 * feitas) / Math.max(total, 1))}%</span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface2">
              <div className="h-full rounded-full transition-all" style={{ width: `${(100 * feitas) / Math.max(total, 1)}%`, background: "var(--sensus)" }} />
            </div>
          </div>
          <h1 className="text-xl">{nomeDim(atual.d)}</h1>
          <p className="mt-1 text-sm text-muted">{T.frequencia(periodo(atual.d))}</p>
          <ol className="mt-5 space-y-6">
            {atual.itens.map((p, n) => {
              const sem = faltando && resp[p.id] === undefined;
              const rotulos = escala(atual.d);
              return (
                <li key={p.id}>
                  <fieldset>
                    <legend className="mb-3 font-medium" style={{ color: sem ? "var(--risco-critico)" : undefined }}>
                      <span className="mr-1 font-mono text-xs text-muted">{n + 1}.</span> {textoItem(p)}
                      {temVoz && (
                        <button type="button" onClick={() => falar(`${textoItem(p)} ${rotulos.join(", ")}`, idioma)} className="ml-1.5 align-middle text-sm" aria-label={`${T.ouvir}: ${textoItem(p)}`}>🔊</button>
                      )}
                    </legend>
                    <div className="grid grid-cols-5 gap-1.5">
                      {rotulos.map((rot, v) => {
                        const marcado = resp[p.id] === v;
                        return (
                          <label key={v} className="flex min-w-0 cursor-pointer flex-col items-center gap-1 rounded-xl border px-0.5 py-2.5 text-center text-[10px] leading-tight transition [overflow-wrap:anywhere] sm:text-[11px]"
                            style={{ borderColor: marcado ? "var(--sensus)" : "var(--line)", background: marcado ? "var(--acc-soft)" : "var(--surface)", fontWeight: marcado ? 700 : 400 }}>
                            <input type="radio" name={p.id} className="sr-only" checked={marcado} onChange={() => setResp({ ...resp, [p.id]: v })} />
                            <span aria-hidden className="text-xl leading-none" style={{ color: marcado ? "var(--sensus)" : "var(--muted)" }}>{ICONES[v]}</span>
                            <span lang={idioma === "pt" ? "pt-BR" : idioma} style={{ hyphens: "auto" }}>{rot}</span>
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                </li>
              );
            })}
          </ol>
          {faltando && <p className="mt-4 text-sm" style={{ color: "var(--risco-critico)" }}>{T.responderTodas}</p>}
          <div className="mt-6 flex gap-2">
            {pagina > 0 && <button type="button" onClick={() => setPagina(pagina - 1)} className="rounded-full border border-line px-5 py-3 text-sm">{T.voltar}</button>}
            <button type="button" onClick={avancar} className="btn flex-1 justify-center">{pagina < paginas.length - 1 ? T.proxima : T.enviar}</button>
          </div>
        </section>
      )}

      {etapa === "enviando" && <p className="py-20 text-center">{T.enviando}</p>}
      {etapa === "erro" && (
        <section className="space-y-4 py-10 text-center">
          <h1 className="text-xl">{T.erroTitulo}</h1>
          <p className="text-muted">{T.erroTexto}</p>
          <button type="button" onClick={enviar} className="btn">{T.tentar}</button>
        </section>
      )}
      {etapa === "fim" && (
        <section className="space-y-4 py-10 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full text-2xl" style={{ background: "var(--acc-soft)", color: "var(--acc-ink)" }}>✓</div>
          <h1 className="text-2xl">{T.fimTitulo}</h1>
          <p className="text-muted">{T.fimTexto}</p>
          <p className="text-sm">{T.fimApoio}</p>
          {totem && (
            <p className="text-sm font-semibold">
              Próxima pessoa em {contagem}s · <button type="button" className="underline" onClick={reiniciar}>começar agora</button>
            </p>
          )}
          {posEnvio}
        </section>
      )}

      <BotaoApoio onEnviar={onApoio} modoTeste={modoTeste} rotulo={T.apoio} />
      <VLibras />
    </div>
  );
}
