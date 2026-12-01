"use client";

import { useEffect, useState } from "react";
import { BookOpen, ChevronDown, Lightbulb, Scale } from "lucide-react";

/**
 * Caixa de orientação contextual de cada tela: por que a etapa importa, como
 * fazer e a base normativa. Pode ser recolhida; a escolha fica no navegador.
 */
export function Orientacao({
  id,
  porque,
  passos,
  norma,
  dica,
  cor = "var(--sensus)",
}: {
  cor?: string;
  id: string;
  porque: React.ReactNode;
  passos?: React.ReactNode[];
  norma?: React.ReactNode;
  dica?: React.ReactNode;
}) {
  const chave = `sensus-guia-${id}`;
  const [aberto, setAberto] = useState(true);
  useEffect(() => {
    try {
      if (localStorage.getItem(chave) === "0") setAberto(false);
    } catch {
      /* sem armazenamento: fica aberto */
    }
  }, [chave]);
  const alternar = () => {
    setAberto((a) => {
      try {
        localStorage.setItem(chave, a ? "0" : "1");
      } catch {
        /* ignora */
      }
      return !a;
    });
  };

  return (
    <section className="rounded-2xl border" style={{ ["--cor" as string]: cor, borderColor: "color-mix(in srgb, var(--cor) 35%, var(--line))", background: "linear-gradient(135deg, color-mix(in srgb, var(--cor) 12%, var(--surface)), var(--surface) 70%)" }}>
      <button type="button" onClick={alternar} aria-expanded={aberto} className="flex w-full items-center justify-between gap-3 px-5 py-3 text-left">
        <span className="flex items-center gap-2 text-sm font-bold" style={{ color: "var(--cor)" }}><BookOpen size={17} aria-hidden /> Guia desta etapa</span>
        <ChevronDown size={18} aria-hidden className="text-muted transition-transform" style={{ transform: aberto ? "rotate(180deg)" : undefined }} />
      </button>
      {aberto && (
        <div className="grid gap-5 px-5 pb-5 text-sm md:grid-cols-[1.1fr_1fr]">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted">Por que isso importa</h3>
            <div className="mt-1.5 leading-relaxed">{porque}</div>
            {norma && (
              <p className="mt-3 flex gap-2 text-xs text-muted"><Scale size={15} aria-hidden className="mt-0.5 shrink-0" /><span>{norma}</span></p>
            )}
          </div>
          {passos && passos.length > 0 && (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted">Como fazer</h3>
              <ol className="mt-1.5 space-y-1.5">
                {passos.map((p, i) => (
                  <li key={i} className="flex gap-2.5">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-bold" style={{ background: "var(--cor)", color: "var(--bg)" }}>{i + 1}</span>
                    <span>{p}</span>
                  </li>
                ))}
              </ol>
              {dica && <p className="mt-3 flex gap-2 text-xs"><Lightbulb size={15} aria-hidden className="mt-0.5 shrink-0" style={{ color: "var(--ouro)" }} /><span>{dica}</span></p>}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
