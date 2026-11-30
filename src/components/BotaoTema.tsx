"use client";

import { useEffect, useState } from "react";

const CHAVE = "sagitas-tema"; // mesma chave dos demais sistemas Sagitas

export function BotaoTema() {
  const [tema, setTema] = useState<"dark" | "light">("dark");

  useEffect(() => {
    setTema(document.documentElement.dataset.theme === "light" ? "light" : "dark");
  }, []);

  function alternar() {
    const novo = tema === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = novo;
    try {
      localStorage.setItem(CHAVE, novo);
    } catch {
      /* navegação privada: segue sem lembrar */
    }
    setTema(novo);
  }

  return (
    <button
      type="button"
      onClick={alternar}
      aria-label={tema === "dark" ? "Usar tema claro" : "Usar tema escuro"}
      className="rounded-full border border-line px-3 py-2 text-sm text-muted hover:text-ink"
    >
      {tema === "dark" ? "☀ Claro" : "☾ Escuro"}
    </button>
  );
}

/** Script curto para o <head>: aplica o tema antes da pintura, sem piscar. */
export const scriptTemaInicial = `try{var t=localStorage.getItem('${CHAVE}');document.documentElement.dataset.theme=t==='light'?'light':'dark'}catch(e){document.documentElement.dataset.theme='dark'}`;
