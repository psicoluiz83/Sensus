import type { Metadata } from "next";
import { DemoProvider } from "@/lib/demo/estado";
import { NavDemo } from "./NavDemo";

export const metadata: Metadata = {
  title: "Demonstração",
  description: "Demonstração do Sensus com uma empresa fictícia: painel do RH, backoffice da clínica e questionário do trabalhador.",
};

export default function LayoutDemo({ children }: { children: React.ReactNode }) {
  return (
    <DemoProvider>
      <NavDemo />
      {children}
    </DemoProvider>
  );
}
