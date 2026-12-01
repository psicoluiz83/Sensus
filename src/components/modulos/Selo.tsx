"use client";

import Link from "next/link";
import { BadgeCheck, CheckCircle2, Circle, Code2 } from "lucide-react";
import { useState } from "react";
import { Aviso, Cartao, Logo } from "@/components/ui";
import { dataBR } from "@/lib/dados";
import { LINHAS_SELO, type CriteriosSelo, type Selo } from "@/lib/modulos";

/** Critérios, pontuação e emissão do Selo Sensus. */
export function PainelSelo({ criterios, selo, onEmitir, hrefSelo, empresa }: { criterios: CriteriosSelo; selo: Selo | null; onEmitir: () => Promise<void>; hrefSelo: (c: string) => string; empresa: string }) {
  const [erro, setErro] = useState<string | null>(null);
  const url = selo ? `https://sensus.sagitas.com.br/selo/${selo.codigo}` : "";
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
      <Cartao titulo={`Critérios do ano · ${criterios.pontuacao} de 100 pontos`}>
        <div className="mb-4 h-3 overflow-hidden rounded-full bg-surface2"><div className="h-full rounded-full" style={{ width: `${criterios.pontuacao}%`, background: criterios.apto ? "var(--risco-baixo)" : "var(--acc)" }} /></div>
        <ul className="divide-y divide-[var(--line)]">
          {LINHAS_SELO.map((l) => {
            const ok = l.ok(criterios);
            return (
              <li key={l.chave} className="flex items-center gap-3 py-2.5 text-sm">
                {ok ? <CheckCircle2 size={19} style={{ color: "var(--risco-baixo)" }} /> : <Circle size={19} className="text-muted" />}
                <span className="flex-1">{l.rotulo}<span className="block text-xs text-muted">{l.detalhe(criterios)}</span></span>
                <span className="font-mono text-xs text-muted">{ok ? l.pts : 0}/{l.pts}</span>
              </li>
            );
          })}
        </ul>
        <p className="mt-3 text-xs text-muted">Para emitir: inventário vigente e pelo menos 70 pontos. Os critérios são calculados pelo sistema, a partir dos registros, e não por autodeclaração.</p>
      </Cartao>
      <div className="space-y-4">
        <SeloVisual empresa={empresa} ano={selo?.ano ?? new Date().getFullYear()} ativo={!!selo} />
        {selo ? (
          <div className="card space-y-2 p-4 text-sm">
            <p>Emitido em {dataBR(selo.emitido_em)}, válido até {dataBR(selo.valido_ate)}.</p>
            <Link href={hrefSelo(selo.codigo)} className="underline">Página pública de verificação</Link>
            <details className="text-xs"><summary className="cursor-pointer text-muted"><Code2 size={13} className="inline" /> Código para o site</summary>
              <code className="mt-2 block break-all rounded bg-surface2 p-2">{`<a href="${url}" target="_blank" rel="noopener">Selo Sensus ${selo.ano} · ${empresa}</a>`}</code></details>
            {criterios.apto && <button type="button" className="text-xs underline" onClick={onEmitir}>Atualizar pontuação</button>}
          </div>
        ) : (
          <button type="button" disabled={!criterios.apto} onClick={async () => { setErro(null); try { await onEmitir(); } catch (e) { setErro(e instanceof Error ? e.message : "Erro"); } }} className="btn w-full justify-center text-sm"><BadgeCheck size={16} /> Emitir Selo Sensus</button>
        )}
        {erro && <Aviso tom="alerta">{erro}</Aviso>}
      </div>
    </div>
  );
}

export function SeloVisual({ empresa, ano, ativo = true }: { empresa: string; ano: number; ativo?: boolean }) {
  return (
    <div className="card flex flex-col items-center p-6 text-center" style={{ opacity: ativo ? 1 : 0.45 }}>
      <div className="flex h-28 w-28 flex-col items-center justify-center rounded-full border-4" style={{ borderColor: "var(--acc)" }}>
        <Logo tamanho={40} />
        <span className="mt-1 font-mono text-xs font-bold">{ano}</span>
      </div>
      <b className="mt-3 font-display text-lg">Selo Sensus</b>
      <span className="text-xs text-muted">Gestão de riscos psicossociais · NR-1</span>
      <span className="mt-1 text-sm">{empresa}</span>
      {!ativo && <span className="mt-2 text-xs text-muted">Prévia: ainda não emitido</span>}
    </div>
  );
}
