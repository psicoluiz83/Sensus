import Link from "next/link";
import { COR_SITUACAO, ROTULO_SITUACAO, pontuacao, type ItemChecklist } from "@/lib/dossie";

export function Checklist({ itens, comAcoes = true }: { itens: ItemChecklist[]; comAcoes?: boolean }) {
  const p = pontuacao(itens);
  return (
    <div>
      <div className="mb-4 flex items-center gap-4">
        <div className="font-mono text-4xl font-semibold" style={{ color: p >= 80 ? "var(--risco-baixo)" : p >= 50 ? "var(--risco-medio)" : "var(--risco-critico)" }}>{p}%</div>
        <p className="text-sm text-muted">de prontidão para a fiscalização, considerando {itens.length} itens. Cumprido vale 1, parcial vale meio.</p>
      </div>
      <ul className="space-y-2">
        {itens.map((i) => (
          <li key={i.id} className="flex flex-wrap items-start justify-between gap-3 rounded-lg bg-surface2 px-3 py-2.5 text-sm">
            <span className="flex gap-3">
              <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: COR_SITUACAO[i.situacao] }} aria-hidden />
              <span><b>{i.titulo}</b><span className="block text-xs text-muted">{i.base} · {i.detalhe}</span></span>
            </span>
            <span className="flex items-center gap-3 text-xs">
              <span className="font-bold" style={{ color: COR_SITUACAO[i.situacao] }}>{ROTULO_SITUACAO[i.situacao]}</span>
              {comAcoes && i.acao && i.situacao !== "OK" && <Link href={i.acao.href} className="underline">{i.acao.rotulo}</Link>}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
