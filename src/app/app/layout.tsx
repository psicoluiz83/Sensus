import type { Metadata } from "next";
import { AuthProvider } from "@/lib/auth";
import { Guarda } from "./Guarda";

export const metadata: Metadata = { title: "Área de trabalho", robots: { index: false, follow: false } };

export default function LayoutApp({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <Guarda>{children}</Guarda>
    </AuthProvider>
  );
}
