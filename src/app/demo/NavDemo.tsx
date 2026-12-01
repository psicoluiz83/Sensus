"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Topo } from "@/components/ui";
import { useDemo } from "@/lib/demo/estado";

const LINKS = [
  { href: "/demo/empresa", rotulo: "Empresa (RH)" },
  { href: "/demo/clinica", rotulo: "Clínica" },
  { href: "/demo/lider", rotulo: "Liderança" },
  { href: "/demo/colaborador", rotulo: "Trabalhador" },
];

export function NavDemo() {
  const caminho = usePathname();
  const { reiniciar, estado, salvo } = useDemo();
  const [pronto, setPronto] = useState(false);
  useEffect(() => setPronto(true), []);
  const renova = new Date(estado.expiraEm);
  const quando = renova.toDateString() === new Date().toDateString() ? "hoje" : renova.toLocaleDateString("pt-BR");
  if (caminho === "/demo/inventario") return null;
  return (
    <>
      <div className="px-4 py-1.5 text-center text-xs font-semibold" style={{ background: "var(--acc-soft)", color: "var(--acc-ink)" }}>
        Versão de teste · empresa fictícia ·{" "}
        {!pronto ? <>dados salvos só neste navegador, apagados às 23:59</> : salvo ? <>dados salvos só neste navegador, apagados {quando} às 23:59</> : <>este navegador não permite salvar: os dados somem ao fechar a página</>}
      </div>
      <Topo>
        <nav aria-label="Perfis" className="flex flex-wrap gap-1">
          {LINKS.map((l) => {
            const ativo = caminho.startsWith(l.href);
            return (
              <Link key={l.href} href={l.href} aria-current={ativo ? "page" : undefined}
                className="rounded-full px-3 py-2 text-sm font-medium"
                style={{ background: ativo ? "var(--acc-soft)" : undefined, color: ativo ? "var(--acc-ink)" : "var(--muted)" }}>
                {l.rotulo}
              </Link>
            );
          })}
        </nav>
        <button type="button" onClick={() => { if (confirm("Apagar agora os dados de teste deste navegador? Respostas, ajustes, assinatura e plano voltam ao início.")) reiniciar(); }}
          className="rounded-full border border-line px-3 py-2 text-sm text-muted hover:text-ink">
          Reiniciar
        </button>
      </Topo>
    </>
  );
}
