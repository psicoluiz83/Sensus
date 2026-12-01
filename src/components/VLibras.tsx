"use client";

import { useEffect } from "react";

declare global {
  interface Window {
    VLibras?: { Widget: new (url: string) => unknown };
    __vlibrasIniciado?: boolean;
  }
}

/** Widget oficial VLibras (governo federal): tradução do conteúdo para Libras. */
export function VLibras() {
  useEffect(() => {
    if (window.__vlibrasIniciado) return;
    const s = document.createElement("script");
    s.src = "https://vlibras.gov.br/app/vlibras-plugin.js";
    s.async = true;
    s.onload = () => {
      if (window.VLibras && !window.__vlibrasIniciado) {
        window.__vlibrasIniciado = true;
        new window.VLibras.Widget("https://vlibras.gov.br/app");
      }
    };
    document.body.appendChild(s);
  }, []);

  return (
    // Marcação exigida pelo plugin VLibras
    <div {...{ vw: "" }} className="enabled">
      <div {...{ "vw-access-button": "" }} className="active" />
      <div {...{ "vw-plugin-wrapper": "" }}>
        <div className="vw-plugin-top-wrapper" />
      </div>
    </div>
  );
}
