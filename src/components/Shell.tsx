"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Lock, Menu, X, type LucideIcon } from "lucide-react";
import { BotaoTema } from "./BotaoTema";
import { Logo } from "./ui";

export interface ItemMenu {
  href: string;
  rotulo: string;
  icone: LucideIcon;
  /** Ativo só na rota exata (para páginas iniciais de área). */
  exato?: boolean;
  /** Contador ou marca ao lado do rótulo. */
  selo?: string | number;
  /** Etiqueta "novo" ou similar. */
  etiqueta?: string;
  /** Nome do plano que libera o módulo, quando o plano atual não inclui. */
  bloqueado?: string;
}
export interface SecaoMenu {
  titulo?: string;
  /** Variável CSS da cor da área (ex.: "var(--c-diag)"). */
  cor?: string;
  itens: ItemMenu[];
}

/**
 * Estrutura de navegação com menu lateral: fixo em telas grandes e em gaveta no
 * celular. Usada pela área de trabalho (/app) e pela demonstração (/demo).
 */
export function Shell({
  secoes,
  contexto,
  rodape,
  faixa,
  children,
}: {
  secoes: SecaoMenu[];
  /** Bloco abaixo da marca: empresa atual, perfil, seletor. */
  contexto?: React.ReactNode;
  /** Bloco no pé do menu: usuário, sair. */
  rodape?: React.ReactNode;
  /** Faixa fina no topo da página (aviso da versão de teste). */
  faixa?: React.ReactNode;
  children: React.ReactNode;
}) {
  const caminho = usePathname();
  const [aberto, setAberto] = useState(false);
  useEffect(() => setAberto(false), [caminho]);
  useEffect(() => {
    if (!aberto) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAberto(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [aberto]);

  const ativo = (i: ItemMenu) => (i.exato ? caminho === i.href : caminho === i.href || caminho.startsWith(i.href + "/"));
  // Quando um item mais específico casa com a rota, o item genérico não fica marcado
  const todos = secoes.flatMap((s) => s.itens);
  const maisEspecifico = todos.filter(ativo).sort((a, b) => b.href.length - a.href.length)[0];

  const nav = (
    <nav aria-label="Menu principal" className="flex-1 space-y-5 overflow-y-auto px-3 pb-6">
      {secoes.map((s, i) => (
        <div key={s.titulo ?? i} style={{ ["--cor" as string]: s.cor ?? "var(--c-inicio)" }}>
          {s.titulo && (
            <p className="flex items-center gap-2 px-3 pb-1.5 text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: "color-mix(in srgb, var(--cor) 75%, var(--muted))" }}>
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: "var(--cor)" }} />{s.titulo}
            </p>
          )}
          <ul className="space-y-0.5">
            {s.itens.map((item) => {
              const on = maisEspecifico?.href === item.href;
              const Icone = item.icone;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={on ? "page" : undefined}
                    className="group flex items-center gap-3 rounded-xl px-2.5 py-1.5 text-sm font-medium transition-colors hover:bg-[color-mix(in_srgb,var(--cor)_8%,transparent)]"
                    style={{ background: on ? "color-mix(in srgb, var(--cor) 16%, transparent)" : undefined, color: on ? "var(--ink)" : "var(--muted)", opacity: item.bloqueado && !on ? 0.62 : 1, boxShadow: on ? "inset 3px 0 0 var(--cor)" : undefined }}
                  >
                    <span className="chip-icone h-7 w-7 shrink-0" style={on ? { background: "var(--cor)", color: "var(--bg)" } : undefined}>
                      <Icone size={16} strokeWidth={on ? 2.4 : 2} aria-hidden />
                    </span>
                    <span className="flex-1 truncate group-hover:text-ink" style={{ fontWeight: on ? 700 : undefined }}>{item.rotulo}</span>
                    {item.bloqueado && <span title={`Disponível no plano ${item.bloqueado}`} className="flex items-center gap-1 text-[10px] font-semibold uppercase text-muted"><Lock size={12} aria-label={`Disponível no plano ${item.bloqueado}`} /></span>}
                    {item.etiqueta && <span className="rounded-full px-1.5 py-0.5 text-[10px] font-bold uppercase" style={{ background: "var(--acc)", color: "var(--on-acc)" }}>{item.etiqueta}</span>}
                    {item.selo !== undefined && item.selo !== 0 && item.selo !== "" && (
                      <span className="min-w-5 rounded-full px-1.5 text-center font-mono text-[11px] font-bold" style={{ background: "var(--cor)", color: "var(--bg)" }}>{item.selo}</span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  const painel = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-6 pb-4 pt-5">
        <Link href="/" className="flex items-center gap-2 font-display text-lg font-extrabold tracking-tight">
          <Logo /> Sensus
        </Link>
        <button type="button" onClick={() => setAberto(false)} className="rounded-lg p-1.5 text-muted lg:hidden" aria-label="Fechar menu">
          <X size={20} />
        </button>
      </div>
      {contexto && <div className="px-4 pb-4">{contexto}</div>}
      {nav}
      {rodape && <div className="border-t border-line px-4 py-3">{rodape}</div>}
    </div>
  );

  return (
    <div className="min-h-screen lg:pl-72">
      {/* Menu fixo (telas grandes) */}
      <aside className="lateral fixed inset-y-0 left-0 z-40 hidden w-72 border-r border-line bg-surface lg:block print:hidden">{painel}</aside>

      {/* Gaveta (celular e tablet) */}
      {aberto && (
        <div className="fixed inset-0 z-50 lg:hidden print:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" className="absolute inset-0 bg-black/50" aria-label="Fechar menu" onClick={() => setAberto(false)} />
          <aside className="lateral absolute inset-y-0 left-0 w-[86%] max-w-80 bg-surface shadow-2xl">{painel}</aside>
        </div>
      )}

      {faixa}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-line bg-bg/90 px-4 py-2.5 backdrop-blur lg:hidden print:hidden">
        <button type="button" onClick={() => setAberto(true)} className="flex items-center gap-2 rounded-lg border border-line px-3 py-1.5 text-sm font-semibold" aria-label="Abrir menu">
          <Menu size={18} /> Menu
        </button>
        <Link href="/" className="flex items-center gap-2 font-display font-extrabold"><Logo tamanho={24} /> Sensus</Link>
        <BotaoTema />
      </header>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

const COR_GRUPO: Record<string, string> = {
  "Diagnóstico": "var(--c-diag)", "Avaliação técnica": "var(--c-diag)",
  "Gestão do risco": "var(--c-gestao)", "Desenvolvimento": "var(--c-gestao)",
  "Saúde e prevenção": "var(--c-saude)", "Atendimento": "var(--c-saude)",
  "Resultados para fora": "var(--c-fora)",
  "Conta": "var(--c-conta)", "Ajuda": "var(--c-conta)",
  "Liderança": "var(--c-gestao)", "Administração": "var(--c-diag)",
};

/** Cabeçalho padrão de página: faixa marinho com grade e brilho na cor da área, como no site Sagitas. */
export function CabecalhoPagina({ grupo, titulo, descricao, acoes }: { grupo?: string; titulo: string; descricao?: React.ReactNode; acoes?: React.ReactNode }) {
  const cor = (grupo && COR_GRUPO[grupo]) || "var(--c-inicio)";
  return (
    <div className="faixa flex flex-wrap items-end justify-between gap-4 px-6 py-7 sm:px-8 sm:py-9" style={{ ["--cor" as string]: cor }}>
      <div className="max-w-3xl">
        {grupo && <p className="faixa-eyebrow flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em]"><span className="h-0.5 w-5 rounded" style={{ background: "currentColor" }} />{grupo}</p>}
        <h1 className="mt-2 text-2xl sm:text-[2rem]">{titulo}</h1>
        {descricao && <p className="faixa-sub mt-2">{descricao}</p>}
      </div>
      {acoes && <div className="flex flex-wrap gap-2 text-ink">{acoes}</div>}
    </div>
  );
}

/** Área de conteúdo padrão. */
export function Pagina({ children, largura = "max-w-6xl" }: { children: React.ReactNode; largura?: string }) {
  return <main className={`mx-auto ${largura} space-y-6 px-4 py-6 sm:px-8 sm:py-8`}>{children}</main>;
}
