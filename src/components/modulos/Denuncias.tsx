"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Copy, Lock, MessageSquare, Send } from "lucide-react";
import { QR } from "@/components/QR";
import { Aviso, Cartao } from "@/components/ui";
import { dataBR, hoje } from "@/lib/dados";
import {
  CATEGORIA_DENUNCIA, STATUS_DENUNCIA, type CategoriaDenuncia, type Denuncia, type IndicadorDenuncia, type StatusDenuncia,
} from "@/lib/modulos";

const campo = "mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-sm text-ink";
const aberta = (s: StatusDenuncia) => s === "RECEBIDA" || s === "EM_APURACAO";
const vencida = (d: Denuncia) => aberta(d.status) && d.prazo_resposta < hoje();

/** Caixa de entrada de quem apura (clínica ou comissão interna da empresa). */
export function PainelDenuncias({
  denuncias,
  onResponder,
  onAtualizar,
  mostrarEmpresa = false,
}: {
  denuncias: Denuncia[];
  onResponder: (id: string, texto: string) => Promise<void>;
  onAtualizar: (id: string, patch: Partial<Pick<Denuncia, "status" | "conclusao" | "medidas_adotadas" | "prazo_resposta">>) => Promise<void>;
  mostrarEmpresa?: boolean;
}) {
  const [filtro, setFiltro] = useState<"ABERTAS" | "TODAS">("ABERTAS");
  const lista = denuncias.filter((d) => filtro === "TODAS" || aberta(d.status));
  const [selId, setSelId] = useState<string | null>(lista[0]?.id ?? null);
  const sel = denuncias.find((d) => d.id === selId) ?? null;

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,22rem)_1fr]">
      <Cartao titulo="Denúncias" acao={
        <select value={filtro} onChange={(e) => setFiltro(e.target.value as "ABERTAS" | "TODAS")} className="rounded-lg border border-line bg-surface px-2 py-1 text-xs">
          <option value="ABERTAS">Abertas</option><option value="TODAS">Todas</option>
        </select>}>
        {lista.length === 0 ? <p className="text-sm text-muted">Nenhuma denúncia {filtro === "ABERTAS" ? "aberta" : "registrada"}.</p> : (
          <ul className="-mx-2 space-y-1">
            {lista.map((d) => (
              <li key={d.id}>
                <button type="button" onClick={() => setSelId(d.id)} className="w-full rounded-xl px-3 py-2.5 text-left text-sm"
                  style={{ background: selId === d.id ? "var(--acc-soft)" : undefined }}>
                  <span className="flex items-center justify-between gap-2">
                    <b className="font-mono text-xs">{d.protocolo}</b>
                    <span className="text-xs" style={{ color: vencida(d) ? "var(--risco-critico)" : "var(--muted)" }}>{vencida(d) ? "Prazo vencido" : STATUS_DENUNCIA[d.status]}</span>
                  </span>
                  <span className="block">{CATEGORIA_DENUNCIA[d.categoria]}</span>
                  <span className="block text-xs text-muted">{mostrarEmpresa && d.empresa ? `${d.empresa} · ` : ""}recebida em {dataBR(d.created_at)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Cartao>
      {sel ? <DetalheDenuncia key={sel.id} d={sel} onResponder={onResponder} onAtualizar={onAtualizar} /> : <Cartao><p className="text-sm text-muted">Selecione uma denúncia.</p></Cartao>}
    </div>
  );
}

function DetalheDenuncia({ d, onResponder, onAtualizar }: { d: Denuncia; onResponder: (id: string, t: string) => Promise<void>; onAtualizar: (id: string, p: Partial<Denuncia>) => Promise<void> }) {
  const [resposta, setResposta] = useState("");
  const [f, setF] = useState({ status: d.status, conclusao: d.conclusao ?? "", medidas_adotadas: d.medidas_adotadas ?? "", prazo_resposta: d.prazo_resposta });
  const [msg, setMsg] = useState<string | null>(null);
  const concluir = f.status.startsWith("CONCLUIDA") || f.status === "ARQUIVADA";

  async function salvar() {
    if (concluir && f.conclusao.trim().length < 20) return setMsg("Escreva a conclusão (pelo menos 20 caracteres). Ela aparece para quem denunciou.");
    await onAtualizar(d.id, { ...f, conclusao: f.conclusao || null, medidas_adotadas: f.medidas_adotadas || null });
    setMsg("Alterações salvas.");
  }

  return (
    <Cartao titulo={`${CATEGORIA_DENUNCIA[d.categoria]} · ${d.protocolo}`} acao={vencida(d) ? <span className="flex items-center gap-1 text-xs font-bold" style={{ color: "var(--risco-critico)" }}><AlertTriangle size={14} /> prazo vencido</span> : undefined}>
      <div className="space-y-4 text-sm">
        <div className="rounded-xl bg-surface2 p-4 whitespace-pre-wrap">{d.relato}</div>
        <dl className="grid gap-x-4 gap-y-2 sm:grid-cols-2">
          {([["Local ou setor", d.local_setor], ["Quando", d.quando_ocorreu], ["Pessoas envolvidas", d.envolvidos], ["Testemunhas", d.testemunhas], ["Contato (opcional)", d.contato ?? "Anônima"], ["Recebida em", dataBR(d.created_at)]] as const).map(([k, v]) => (
            <div key={k}><dt className="text-xs text-muted">{k}</dt><dd>{v || "não informado"}</dd></div>
          ))}
        </dl>

        <div>
          <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted"><MessageSquare size={14} /> Conversa com quem denunciou</h3>
          <ul className="mt-2 space-y-2">
            {d.mensagens.length === 0 && <li className="text-muted">Nenhuma mensagem ainda. Uma primeira resposta confirma o recebimento e aumenta a confiança no canal.</li>}
            {d.mensagens.map((m, i) => (
              <li key={i} className={`max-w-[85%] rounded-xl px-3 py-2 ${m.autor === "APURACAO" ? "ml-auto" : ""}`} style={{ background: m.autor === "APURACAO" ? "var(--acc-soft)" : "var(--surface2)" }}>
                <span className="block text-[11px] font-bold text-muted">{m.autor === "APURACAO" ? "Apuração" : "Denunciante"} · {dataBR(m.data)}</span>{m.texto}
              </li>
            ))}
          </ul>
          <div className="mt-2 flex gap-2">
            <input value={resposta} onChange={(e) => setResposta(e.target.value)} placeholder="Escreva uma resposta (a pessoa lê com o protocolo e a senha)" className="flex-1 rounded-lg border border-line bg-surface px-3 py-2 text-sm" />
            <button type="button" disabled={resposta.trim().length < 2} onClick={async () => { await onResponder(d.id, resposta); setResposta(""); }} className="btn px-4 py-2 text-sm"><Send size={15} /> Enviar</button>
          </div>
        </div>

        <div className="grid gap-3 border-t border-line pt-4 sm:grid-cols-2">
          <label className="text-xs text-muted">Situação
            <select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value as StatusDenuncia })} className={campo}>
              {Object.entries(STATUS_DENUNCIA).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label className="text-xs text-muted">Prazo para resposta
            <input type="date" value={f.prazo_resposta} onChange={(e) => setF({ ...f, prazo_resposta: e.target.value })} className={campo} />
          </label>
          <label className="text-xs text-muted sm:col-span-2">Conclusão (visível para quem denunciou)
            <textarea rows={3} value={f.conclusao} onChange={(e) => setF({ ...f, conclusao: e.target.value })} className={campo} placeholder="Resultado da apuração, sem expor terceiros." />
          </label>
          <label className="text-xs text-muted sm:col-span-2">Medidas adotadas (uso interno; podem virar ações no plano)
            <textarea rows={2} value={f.medidas_adotadas} onChange={(e) => setF({ ...f, medidas_adotadas: e.target.value })} className={campo} />
          </label>
        </div>
        {msg && <p className="text-xs">{msg}</p>}
        <button type="button" onClick={salvar} className="btn text-sm">Salvar apuração</button>
      </div>
    </Cartao>
  );
}

/** Indicadores sem conteúdo: disponíveis para a empresa mesmo quando a clínica opera o canal. */
export function IndicadoresDenuncia({ indicadores }: { indicadores: IndicadorDenuncia[] }) {
  const total = indicadores.reduce((s, i) => s + i.total, 0);
  const abertas = indicadores.filter((i) => aberta(i.status)).reduce((s, i) => s + i.total, 0);
  const vencidas = indicadores.reduce((s, i) => s + i.vencidas, 0);
  const procedentes = indicadores.filter((i) => i.status === "CONCLUIDA_PROCEDENTE").reduce((s, i) => s + i.total, 0);
  const porCat = useMemo(() => {
    const m = new Map<string, number>();
    for (const i of indicadores) m.set(i.categoria, (m.get(i.categoria) ?? 0) + i.total);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [indicadores]);
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-4">
        {([["Recebidas", total], ["Em aberto", abertas], ["Prazo vencido", vencidas], ["Procedentes", procedentes]] as const).map(([r, v]) => (
          <div key={r} className="card p-4"><div className="text-xs font-semibold uppercase tracking-wider text-muted">{r}</div><div className="mt-1 font-mono text-3xl font-semibold" style={r === "Prazo vencido" && v ? { color: "var(--risco-critico)" } : undefined}>{v}</div></div>
        ))}
      </div>
      {porCat.length > 0 && (
        <div className="space-y-2">
          {porCat.map(([c, n]) => (
            <div key={c} className="grid grid-cols-[minmax(0,14rem)_1fr_auto] items-center gap-3 text-sm">
              <span>{CATEGORIA_DENUNCIA[c as CategoriaDenuncia]}</span>
              <div className="h-2 overflow-hidden rounded-full bg-surface2"><div className="h-full rounded-full" style={{ width: `${(100 * n) / Math.max(1, total)}%`, background: "var(--sensus)" }} /></div>
              <span className="font-mono text-xs">{n}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Quem opera o canal e o link público para divulgação. */
export function ConfigCanal({ operador, onMudar, link }: { operador: "CLINICA" | "EMPRESA"; onMudar?: (o: "CLINICA" | "EMPRESA") => Promise<void>; link: string }) {
  const [copiado, setCopiado] = useState(false);
  return (
    <div className="grid gap-5 md:grid-cols-[1fr_auto]">
      <div className="space-y-4 text-sm">
        <fieldset>
          <legend className="text-xs font-bold uppercase tracking-wider text-muted">Quem recebe e apura</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {([["CLINICA", "Clínica parceira (recomendado)", "Independência e sigilo: o RH vê só indicadores. Indicado quando a liderança ou o próprio RH pode estar envolvido."],
               ["EMPRESA", "Comissão interna da empresa", "O RH ou a comissão de apuração lê os relatos. Exige equipe treinada e regras claras de sigilo."]] as const).map(([v, t, d]) => (
              <label key={v} className="card flex cursor-pointer gap-3 p-3" style={operador === v ? { borderColor: "var(--acc)" } : undefined}>
                <input type="radio" name="operador" checked={operador === v} disabled={!onMudar} onChange={() => onMudar?.(v)} className="mt-1" />
                <span><b className="block">{t}</b><span className="text-xs text-muted">{d}</span></span>
              </label>
            ))}
          </div>
        </fieldset>
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-muted">Link público do canal</span>
          <div className="mt-1 flex gap-2">
            <code className="flex-1 truncate rounded-lg bg-surface2 px-3 py-2 text-xs">{link}</code>
            <button type="button" onClick={() => { navigator.clipboard?.writeText(link); setCopiado(true); }} className="rounded-lg border border-line px-3 text-xs"><Copy size={14} className="inline" /> {copiado ? "Copiado" : "Copiar"}</button>
          </div>
          <p className="mt-2 text-xs text-muted">Divulgue em cartazes, intranet, contracheque e no código de conduta. Quem denuncia recebe protocolo e senha para acompanhar, sem se identificar.</p>
        </div>
      </div>
      <div className="text-center"><QR texto={link} tamanho={150} rotulo="QR Code do canal de denúncias" /><p className="mt-1 text-xs text-muted">QR para cartaz</p></div>
    </div>
  );
}

/** Formulário público de denúncia (anônimo por padrão). */
export function FormDenuncia({ empresa, onEnviar }: { empresa: string; onEnviar: (d: { categoria: CategoriaDenuncia; relato: string; local: string; quando: string; envolvidos: string; testemunhas: string; contato: string }) => Promise<{ protocolo: string; senha: string }> }) {
  const [f, setF] = useState({ categoria: "" as CategoriaDenuncia | "", relato: "", local: "", quando: "", envolvidos: "", testemunhas: "", contato: "" });
  const [identificar, setIdentificar] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [recibo, setRecibo] = useState<{ protocolo: string; senha: string } | null>(null);

  if (recibo)
    return (
      <div className="card space-y-4 p-6">
        <CheckCircle2 size={36} style={{ color: "var(--risco-baixo)" }} />
        <h2 className="text-xl">Denúncia registrada</h2>
        <p className="text-sm text-muted">Guarde estes dados. São a única forma de acompanhar a apuração e conversar com quem apura, sem se identificar. Eles não serão mostrados de novo.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-surface2 p-4"><span className="text-xs text-muted">Protocolo</span><b className="block font-mono text-xl">{recibo.protocolo}</b></div>
          <div className="rounded-xl bg-surface2 p-4"><span className="text-xs text-muted">Senha</span><b className="block font-mono text-xl">{recibo.senha}</b></div>
        </div>
        <button type="button" className="rounded-full border border-line px-4 py-2 text-sm" onClick={() => navigator.clipboard?.writeText(`Protocolo ${recibo.protocolo} · Senha ${recibo.senha}`)}><Copy size={14} className="inline" /> Copiar protocolo e senha</button>
      </div>
    );

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    if (!f.categoria) return setErro("Escolha o tipo de situação.");
    if (f.relato.trim().length < 20) return setErro("Descreva o que aconteceu com pelo menos 20 caracteres.");
    setEnviando(true);
    try {
      setRecibo(await onEnviar({ ...f, categoria: f.categoria, contato: identificar ? f.contato : "" }));
    } catch (er) {
      setErro(er instanceof Error ? er.message : "Não foi possível registrar. Tente de novo.");
    } finally {
      setEnviando(false);
    }
  }

  const t = (k: keyof typeof f, rotulo: string, ph = "") => (
    <label className="block text-sm">{rotulo}<input value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} placeholder={ph} className={campo} /></label>
  );

  return (
    <form onSubmit={enviar} className="card space-y-4 p-6">
      <Aviso><Lock size={14} className="mr-1 inline" /> Canal de denúncias de {empresa}. Não pedimos nome, e-mail nem telefone. O registro fica sem horário e sem vínculo com a pesquisa psicossocial. Use um aparelho pessoal se preferir.</Aviso>
      <fieldset>
        <legend className="text-sm font-semibold">Que tipo de situação você quer relatar?</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {(Object.keys(CATEGORIA_DENUNCIA) as CategoriaDenuncia[]).map((c) => (
            <label key={c} className="flex cursor-pointer items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm" style={f.categoria === c ? { borderColor: "var(--acc)", background: "var(--acc-soft)" } : undefined}>
              <input type="radio" name="cat" checked={f.categoria === c} onChange={() => setF({ ...f, categoria: c })} /> {CATEGORIA_DENUNCIA[c]}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="block text-sm">O que aconteceu?
        <textarea rows={6} value={f.relato} onChange={(e) => setF({ ...f, relato: e.target.value })} className={campo} placeholder="Conte com suas palavras: o que foi dito ou feito, com que frequência, como você ou outras pessoas foram afetadas." />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        {t("local", "Onde (setor, unidade, ambiente virtual)")}
        {t("quando", "Quando (data aproximada ou período)", "ex.: desde agosto, quase toda semana")}
        {t("envolvidos", "Quem praticou (nome ou cargo)")}
        {t("testemunhas", "Alguém presenciou?")}
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={identificar} onChange={(e) => setIdentificar(e.target.checked)} /> Quero deixar um contato para ser chamado(a) (opcional)</label>
      {identificar && t("contato", "Contato", "telefone ou e-mail")}
      {erro && <p className="text-sm" style={{ color: "var(--risco-critico)" }}>{erro}</p>}
      <button disabled={enviando} className="btn w-full justify-center">{enviando ? "Registrando…" : "Registrar denúncia"}</button>
      <p className="text-xs text-muted">Em caso de risco imediato, ligue 190 (Polícia Militar). Para apoio emocional, CVV 188. Denúncias trabalhistas também podem ser feitas ao Ministério Público do Trabalho.</p>
    </form>
  );
}

/** Acompanhamento pelo denunciante, com protocolo e senha. */
export function ConsultaDenuncia({ onConsultar, onMensagem }: { onConsultar: (p: string, s: string) => Promise<Denuncia>; onMensagem: (p: string, s: string, t: string) => Promise<void> }) {
  const [p, setP] = useState("");
  const [s, setS] = useState("");
  const [d, setD] = useState<Denuncia | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [texto, setTexto] = useState("");
  const consultar = async () => {
    setErro(null);
    try { setD(await onConsultar(p, s)); } catch (e) { setErro(e instanceof Error ? e.message : "Protocolo ou senha incorretos"); setD(null); }
  };
  return (
    <div className="card space-y-4 p-6">
      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <label className="text-sm">Protocolo<input value={p} onChange={(e) => setP(e.target.value)} placeholder="SNS-XXXXXXXX" className={campo} /></label>
        <label className="text-sm">Senha<input value={s} onChange={(e) => setS(e.target.value)} type="password" className={campo} /></label>
        <button type="button" onClick={consultar} className="btn justify-center text-sm">Consultar</button>
      </div>
      {erro && <p className="text-sm" style={{ color: "var(--risco-critico)" }}>{erro}</p>}
      {d && (
        <div className="space-y-3 text-sm">
          <p><b>{CATEGORIA_DENUNCIA[d.categoria]}</b> · recebida em {dataBR(d.created_at)} · situação: <b>{STATUS_DENUNCIA[d.status]}</b> · prazo {dataBR(d.prazo_resposta)}</p>
          {d.conclusao && <Aviso><b>Conclusão:</b> {d.conclusao}</Aviso>}
          <ul className="space-y-2">
            {d.mensagens.map((m, i) => (
              <li key={i} className={`max-w-[85%] rounded-xl px-3 py-2 ${m.autor === "DENUNCIANTE" ? "ml-auto" : ""}`} style={{ background: m.autor === "DENUNCIANTE" ? "var(--acc-soft)" : "var(--surface2)" }}>
                <span className="block text-[11px] font-bold text-muted">{m.autor === "APURACAO" ? "Apuração" : "Você"} · {dataBR(m.data)}</span>{m.texto}
              </li>
            ))}
          </ul>
          {aberta(d.status) && (
            <div className="flex gap-2">
              <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Acrescentar informação" className="flex-1 rounded-lg border border-line bg-surface px-3 py-2" />
              <button type="button" disabled={texto.trim().length < 2} className="btn px-4 py-2 text-sm" onClick={async () => { await onMensagem(p, s, texto); setTexto(""); await consultar(); }}>Enviar</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
