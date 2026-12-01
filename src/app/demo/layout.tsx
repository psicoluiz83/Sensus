import type { Metadata } from "next";
import { DemoProvider } from "@/lib/demo/estado";
import { NavDemo } from "./NavDemo";

export const metadata: Metadata = {
  title: "Demonstração",
  description: "Demonstração do Sensus com uma empresa fictícia: Jornada NR-1, resultados, plano de ação, canais de denúncia e escuta, custos, capacitação, retorno ao trabalho e Selo Sensus.",
};

export default function LayoutDemo({ children }: { children: React.ReactNode }) {
  return (
    <DemoProvider>
      <NavDemo>{children}</NavDemo>
    </DemoProvider>
  );
}
