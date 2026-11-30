"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Topo } from "@/components/ui";
import { useDemo } from "@/lib/demo/estado";

const LINKS = [
  { href: "/demo/empresa", rotulo: "Empresa (RH)" },
  { href: "/demo/clinica", rotulo: "Clínica" },
  { href: "/demo/colaborador", rotulo: "Trabalhador" },
];

export function NavDemo() {
  const caminho = usePathname();
  const { reiniciar } = useDemo();
  if (caminho === "/demo/inventario") return null;
  return (
    <>
      <div className="px-4 py-1.5 text-center text-xs font-semibold" style={{ background: "var(--acc-soft)", color: "var(--acc-ink)" }}>
        Versão de demonstração · empresa e dados fictícios · nada é gravado no servidor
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
        <button type="button" onClick={() => { if (confirm("Reiniciar a demonstração? Ajustes, assinatura e plano voltam ao início.")) reiniciar(); }}
          className="rounded-full border border-line px-3 py-2 text-sm text-muted hover:text-ink">
          Reiniciar
        </button>
      </Topo>
    </>
  );
}
