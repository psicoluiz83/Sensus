import type { Metadata } from "next";
import { Topo } from "@/components/ui";

export const metadata: Metadata = { title: "Canal de denúncias", robots: { index: false, follow: false } };
export default function L({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Topo />
      {children}
    </>
  );
}
