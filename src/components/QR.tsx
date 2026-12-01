"use client";

import QRCode from "qrcode";
import { useEffect, useState } from "react";

export function QR({ texto, tamanho = 160, rotulo }: { texto: string; tamanho?: number; rotulo: string }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    QRCode.toDataURL(texto, { margin: 1, width: tamanho * 2, errorCorrectionLevel: "M" }).then(setUrl);
  }, [texto, tamanho]);
  if (!url) return <div style={{ width: tamanho, height: tamanho }} className="rounded bg-surface2" />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} width={tamanho} height={tamanho} alt={rotulo} className="rounded bg-white p-1" />;
}
