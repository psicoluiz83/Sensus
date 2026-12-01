import {
  Activity, BadgeCheck, CreditCard, BarChart3, Building2, ClipboardCheck, ClipboardList, Compass, FileArchive, GraduationCap, HandHeart,
  HeartHandshake, HelpCircle, Inbox, KeyRound, Landmark, LifeBuoy, Megaphone, Plug, ShieldAlert, Stethoscope, UserCog, Users,
  UsersRound, Wallet,
} from "lucide-react";
import type { SecaoMenu } from "@/components/Shell";
import { moduloDaRota, planoMinimo, type Modulo } from "@/lib/planos";

/** Marca como bloqueados os itens cujo módulo não está no plano. */
function aplicarPlano(secoes: SecaoMenu[], base: string, modulos?: Modulo[] | null): SecaoMenu[] {
  if (!modulos) return secoes;
  return secoes.map((s) => ({
    ...s,
    itens: s.itens.map((i) => {
      const seg = i.href === base ? undefined : i.href.slice(base.length + 1).split("/")[0];
      const m = moduloDaRota(seg);
      return m && !modulos.includes(m) ? { ...i, bloqueado: planoMinimo(m).nome } : i;
    }),
  }));
}

/** Menu da empresa (RH, SESMT, SST). As mesmas rotas valem para /app/empresa e /demo/empresa. */
export function menuEmpresa(b: string, extra: { denunciasNovas?: number; modulos?: Modulo[] | null } = {}): SecaoMenu[] {
  return aplicarPlano([
    { itens: [{ href: b, rotulo: "Jornada NR-1", icone: Compass, exato: true }] },
    {
      titulo: "Diagnóstico", cor: "var(--c-diag)",
      itens: [
        { href: `${b}/setores`, rotulo: "Setores e GHEs", icone: Building2 },
        { href: `${b}/campanhas`, rotulo: "Campanhas e coleta", icone: Megaphone },
        { href: `${b}/resultados`, rotulo: "Resultados e matriz", icone: BarChart3 },
        { href: `${b}/pulsos`, rotulo: "Pulsos e tendência", icone: Activity },
      ],
    },
    {
      titulo: "Gestão do risco", cor: "var(--c-gestao)",
      itens: [
        { href: `${b}/plano`, rotulo: "Plano de ação", icone: ClipboardList },
        { href: `${b}/participacao`, rotulo: "Participação", icone: UsersRound },
        { href: `${b}/dossie`, rotulo: "Dossiê do auditor", icone: FileArchive },
      ],
    },
    {
      titulo: "Saúde e prevenção", cor: "var(--c-saude)",
      itens: [
        { href: `${b}/denuncias`, rotulo: "Canal de denúncias", icone: ShieldAlert, selo: extra.denunciasNovas },
        { href: `${b}/escuta`, rotulo: "Canal de escuta", icone: HandHeart },
        { href: `${b}/retorno`, rotulo: "Retorno ao trabalho", icone: HeartHandshake },
        { href: `${b}/custos`, rotulo: "Custo e previdência", icone: Wallet },
        { href: `${b}/capacita`, rotulo: "Sensus Capacita", icone: GraduationCap },
      ],
    },
    {
      titulo: "Resultados para fora", cor: "var(--c-fora)",
      itens: [
        { href: `${b}/selo`, rotulo: "Selo Sensus", icone: BadgeCheck },
        { href: `${b}/integracoes`, rotulo: "Integração SST e PGR", icone: Plug },
      ],
    },
    {
      titulo: "Conta", cor: "var(--c-conta)",
      itens: [
        { href: `${b}/assinatura`, rotulo: "Meu plano", icone: CreditCard },
        { href: `${b}/ajuda`, rotulo: "Central de ajuda", icone: HelpCircle },
      ],
    },
  ], b, extra.modulos);
}

/** Menu da clínica parceira (psicólogo). */
export function menuClinica(b: string, extra: { escutaNovas?: number; denunciasNovas?: number } = {}): SecaoMenu[] {
  return [
    {
      titulo: "Avaliação técnica", cor: "var(--c-diag)",
      itens: [{ href: b, rotulo: "Fila e auditoria", icone: ClipboardCheck, exato: true }],
    },
    {
      titulo: "Atendimento", cor: "var(--c-saude)",
      itens: [
        { href: `${b}/acolhimento`, rotulo: "Canal de escuta", icone: LifeBuoy, selo: extra.escutaNovas },
        { href: `${b}/denuncias`, rotulo: "Denúncias", icone: ShieldAlert, selo: extra.denunciasNovas },
        { href: `${b}/retorno`, rotulo: "Retorno ao trabalho", icone: Stethoscope },
      ],
    },
    { titulo: "Ajuda", cor: "var(--c-conta)", itens: [{ href: `${b}/ajuda`, rotulo: "Central de ajuda", icone: HelpCircle }] },
  ];
}

export function menuLider(b: string, modulos?: Modulo[] | null): SecaoMenu[] {
  if (modulos && !modulos.includes("lider")) return [{ itens: [{ href: b, rotulo: "Minha equipe", icone: Users, exato: true, bloqueado: planoMinimo("lider").nome }] }, { titulo: "Ajuda", cor: "var(--c-conta)", itens: [{ href: `${b}/ajuda`, rotulo: "Central de ajuda", icone: HelpCircle }] }];
  return [
    { itens: [{ href: b, rotulo: "Minha equipe", icone: Users, exato: true }] },
    { titulo: "Desenvolvimento", cor: "var(--c-gestao)", itens: [{ href: `${b}/capacita`, rotulo: "Cursos para líderes", icone: GraduationCap }] },
    { titulo: "Ajuda", cor: "var(--c-conta)", itens: [{ href: `${b}/ajuda`, rotulo: "Central de ajuda", icone: HelpCircle }] },
  ];
}

export function menuAdmin(): SecaoMenu[] {
  return [
    {
      titulo: "Administração", cor: "var(--c-diag)",
      itens: [
        { href: "/app/admin", rotulo: "Solicitações de acesso", icone: Inbox, exato: true },
        { href: "/app/admin/empresas", rotulo: "Empresas", icone: Landmark },
        { href: "/app/admin/clinicas", rotulo: "Clínicas", icone: Stethoscope },
        { href: "/app/admin/usuarios", rotulo: "Usuários", icone: UserCog },
      ],
    },
    { titulo: "Ajuda", cor: "var(--c-conta)", itens: [{ href: "/app/ajuda", rotulo: "Central de ajuda", icone: HelpCircle }] },
  ];
}

export const ICONE_CONTA = KeyRound;
