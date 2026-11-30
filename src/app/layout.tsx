import type { Metadata, Viewport } from "next";
import { scriptTemaInicial } from "@/components/BotaoTema";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Sensus | Riscos psicossociais e NR-1", template: "%s | Sensus" },
  description:
    "Gestão de riscos psicossociais conforme a NR-1: diagnóstico anônimo, matriz de risco, inventário assinado por psicólogo e plano de ação. Um sistema Sagitas.",
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0B1424" },
    { media: "(prefers-color-scheme: light)", color: "#F5F7FA" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: scriptTemaInicial }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
