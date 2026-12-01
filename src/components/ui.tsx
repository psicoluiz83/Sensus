import Link from "next/link";
import type { NivelRisco } from "@/lib/risco";
import { BotaoTema } from "./BotaoTema";

export function Logo({ tamanho = 28 }: { tamanho?: number }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 120 120" aria-hidden="true">
      <g fill="none" strokeWidth="13" strokeLinecap="round">
        <path d="M58 40 A28 28 0 0 1 58 80" stroke="var(--sensus)" />
        <path d="M76 24 A48 48 0 0 1 76 96" stroke="currentColor" />
      </g>
      <circle cx="34" cy="60" r="12" fill="currentColor" />
    </svg>
  );
}

export function Marca() {
  return (
    <Link href="/" className="flex items-center gap-2 font-display text-lg font-extrabold tracking-tight">
      <Logo />
      Sensus
    </Link>
  );
}

export function Topo({ children }: { children?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-bg/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Marca />
        <div className="flex flex-wrap items-center gap-2">
          {children}
          <BotaoTema />
        </div>
      </div>
    </header>
  );
}

export const COR_NIVEL: Record<NivelRisco, string> = {
  BAIXO: "var(--risco-baixo)",
  MEDIO: "var(--risco-medio)",
  ALTO: "var(--risco-alto)",
  CRITICO: "var(--risco-critico)",
};
export const ROTULO_NIVEL: Record<NivelRisco, string> = {
  BAIXO: "Baixo",
  MEDIO: "Médio",
  ALTO: "Alto",
  CRITICO: "Crítico",
};

export function SeloNivel({ nivel }: { nivel: NivelRisco }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold"
      style={{ color: COR_NIVEL[nivel], background: `color-mix(in srgb, ${COR_NIVEL[nivel]} 16%, transparent)` }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: COR_NIVEL[nivel] }} />
      {ROTULO_NIVEL[nivel]}
    </span>
  );
}

export function Cartao({ titulo, children, className = "", acao }: { titulo?: string; children: React.ReactNode; className?: string; acao?: React.ReactNode }) {
  return (
    <section className={`card p-5 ${className}`}>
      {(titulo || acao) && (
        <div className="mb-4 flex items-start justify-between gap-3">
          {titulo && <h2 className="text-base">{titulo}</h2>}
          {acao}
        </div>
      )}
      {children}
    </section>
  );
}

export function Indicador({ rotulo, valor, detalhe }: { rotulo: string; valor: React.ReactNode; detalhe?: string }) {
  return (
    <div className="card ind p-4">
      <div className="text-xs font-semibold uppercase tracking-wider text-muted">{rotulo}</div>
      <div className="mt-1 font-mono text-3xl font-semibold">{valor}</div>
      {detalhe && <div className="mt-1 text-sm text-muted">{detalhe}</div>}
    </div>
  );
}

export const ROTULO_ALERTA: Record<string, string> = {
  DIMENSAO_CRITICA_COM_RELATOS: "Relatos em fator crítico",
  GRUPO_POLARIZADO: "Grupo polarizado",
  BAIXA_ADESAO: "Baixa adesão",
  RESULTADO_AGRUPADO: "Resultado agrupado",
  INDICADOR_SAUDE_ELEVADO: "Sinais de esgotamento elevados",
};

export function Aviso({ children, tom = "info" }: { children: React.ReactNode; tom?: "info" | "alerta" }) {
  return (
    <div
      className="rounded-xl border px-4 py-3 text-sm"
      style={{
        borderColor: tom === "alerta" ? "var(--risco-alto)" : "var(--line)",
        background: tom === "alerta" ? "color-mix(in srgb, var(--risco-alto) 10%, transparent)" : "var(--surface2)",
      }}
    >
      {children}
    </div>
  );
}
