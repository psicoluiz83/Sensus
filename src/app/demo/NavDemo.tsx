"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BookOpen, ClipboardPen, GraduationCap, HandHeart, Home, RotateCcw, ShieldAlert } from "lucide-react";
import { GuiaRota } from "@/components/GuiaRota";
import { Shell, type SecaoMenu } from "@/components/Shell";
import { useDemo } from "@/lib/demo/estado";
import { EMPRESA_DEMO } from "@/lib/demo/gerador";
import { menuClinica, menuEmpresa, menuLider } from "@/lib/menus";
import { BloqueioPlano, GatePlano } from "@/components/Planos";
import { PLANOS, planoMinimo, planoPorCodigo, reais, type CodigoPlano, type Modulo } from "@/lib/planos";

const PERFIS = [
  { id: "empresa", rotulo: "Empresa (RH, SESMT)" },
  { id: "clinica", rotulo: "Clínica parceira (psicólogo)" },
  { id: "lider", rotulo: "Liderança" },
  { id: "colaborador", rotulo: "Trabalhador" },
] as const;

const menuTrabalhador = (b: string, modulos: Modulo[]): SecaoMenu[] => [
  {
    titulo: "Trabalhador",
    itens: [
      { href: b, rotulo: "Responder à pesquisa", icone: ClipboardPen, exato: true },
      { href: `${b}/apoio`, rotulo: "Pedir apoio psicológico", icone: HandHeart },
      { href: `${b}/denuncia`, rotulo: "Canal de denúncias", icone: ShieldAlert, bloqueado: modulos.includes("denuncias") ? undefined : planoMinimo("denuncias").nome },
      { href: `${b}/cursos`, rotulo: "Cursos", icone: GraduationCap, bloqueado: modulos.includes("capacita") ? undefined : planoMinimo("capacita").nome },
    ],
  },
];

/** Estrutura da demonstração: menu lateral por perfil, seletor de perfil e aviso da versão de teste. */
export function NavDemo({ children }: { children: React.ReactNode }) {
  const caminho = usePathname();
  const router = useRouter();
  const { reiniciar, estado, salvo, definirPlano } = useDemo();
  const modulos = planoPorCodigo.get(estado.planoContratado)!.modulos;
  const [pronto, setPronto] = useState(false);
  useEffect(() => setPronto(true), []);
  if (caminho === "/demo/inventario" || caminho.startsWith("/demo/certificado")) return <>{children}</>;

  const perfil = caminho.split("/")[2] ?? "";
  const novasDen = estado.modulos.denuncias.filter((d) => d.status === "RECEBIDA").length;
  const novasEsc = estado.acolhimentos.filter((a) => a.status === "NOVA").length;
  const secoes: SecaoMenu[] =
    perfil === "empresa" ? menuEmpresa("/demo/empresa", { denunciasNovas: estado.modulos.operador === "EMPRESA" ? novasDen : 0, modulos })
    : perfil === "clinica" ? menuClinica("/demo/clinica", { escutaNovas: novasEsc, denunciasNovas: estado.modulos.operador === "CLINICA" ? novasDen : 0 })
    : perfil === "lider" ? menuLider("/demo/lider", modulos)
    : perfil === "colaborador" ? menuTrabalhador("/demo/colaborador", modulos)
    : [{ titulo: "Demonstração", itens: [{ href: "/demo", rotulo: "Início da demonstração", icone: Home, exato: true }] }, { titulo: "Escolha um perfil", itens: [
        { href: "/demo/empresa", rotulo: "Empresa (RH, SESMT)", icone: BookOpen },
        { href: "/demo/clinica", rotulo: "Clínica parceira", icone: BookOpen },
        { href: "/demo/lider", rotulo: "Liderança", icone: BookOpen },
        { href: "/demo/colaborador", rotulo: "Trabalhador", icone: BookOpen },
      ] }];

  const renova = new Date(estado.expiraEm);
  const quando = renova.toDateString() === new Date().toDateString() ? "hoje" : renova.toLocaleDateString("pt-BR");

  return (
    <Shell
      secoes={secoes}
      faixa={
        <div className="px-4 py-1.5 text-center text-xs font-semibold print:hidden" style={{ background: "var(--acc-soft)", color: "var(--acc-ink)" }}>
          Versão de teste · empresa fictícia ·{" "}
          {!pronto ? <>dados salvos só neste navegador, apagados às 23:59</> : salvo ? <>dados salvos só neste navegador, apagados {quando} às 23:59</> : <>este navegador não permite salvar: os dados somem ao fechar a página</>}
        </div>
      }
      contexto={
        <div className="space-y-2">
          <label className="block rounded-xl bg-surface2 px-3 py-2 text-xs">
            <span className="block font-bold uppercase tracking-wider text-acc-ink">Ver como</span>
            <select value={perfil} onChange={(e) => router.push(e.target.value ? `/demo/${e.target.value}` : "/demo")} className="mt-1 w-full bg-transparent text-sm font-semibold text-ink">
              <option value="">Escolha um perfil</option>
              {PERFIS.map((p) => <option key={p.id} value={p.id}>{p.rotulo}</option>)}
            </select>
          </label>
          <label className="block rounded-xl border border-line px-3 py-2 text-xs">
            <span className="flex items-center justify-between font-bold uppercase tracking-wider text-muted">Plano simulado <Link href="/planos" className="normal-case tracking-normal underline">comparar</Link></span>
            <select value={estado.planoContratado} onChange={(e) => definirPlano(e.target.value as CodigoPlano)} className="mt-1 w-full bg-transparent text-sm font-semibold text-ink">
              {PLANOS.map((p) => <option key={p.codigo} value={p.codigo}>{p.nome} · {reais(p.preco)}/mês</option>)}
            </select>
          </label>
          <p className="px-1 text-xs text-muted">{EMPRESA_DEMO.nome} · empresa fictícia</p>
        </div>
      }
      rodape={
        <div className="flex items-center justify-between gap-2 text-sm">
          <Link href="/demo" className="text-muted hover:text-ink">Sobre a demonstração</Link>
          <button type="button" onClick={() => { if (confirm("Apagar agora os dados de teste deste navegador? Tudo volta ao início.")) reiniciar(); }} className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-muted hover:text-ink" title="Reiniciar a demonstração">
            <RotateCcw size={15} /> Reiniciar
          </button>
        </div>
      }
    >
      <GuiaRota />
      <GateDemo perfil={perfil} modulos={modulos} definirPlano={definirPlano}>{children}</GateDemo>
    </Shell>
  );
}

function GateDemo({ perfil, modulos, definirPlano, children }: { perfil: string; modulos: Modulo[]; definirPlano: (c: CodigoPlano) => void; children: React.ReactNode }) {
  const caminho = usePathname();
  const testar = (c: CodigoPlano) => definirPlano(c);
  if (perfil === "lider" && !modulos.includes("lider") && !caminho.endsWith("/ajuda")) return <BloqueioPlano modulo="lider" hrefPlanos="/planos" onTestar={testar} />;
  if (perfil === "colaborador" && caminho.startsWith("/demo/colaborador/denuncia") && !modulos.includes("denuncias")) return <BloqueioPlano modulo="denuncias" hrefPlanos="/planos" onTestar={testar} />;
  if (perfil === "colaborador" && caminho.startsWith("/demo/colaborador/cursos") && !modulos.includes("capacita")) return <BloqueioPlano modulo="capacita" hrefPlanos="/planos" onTestar={testar} />;
  return <GatePlano base="/demo/empresa" modulos={modulos} hrefPlanos="/demo/empresa/assinatura" onTestar={testar}>{children}</GatePlano>;
}
