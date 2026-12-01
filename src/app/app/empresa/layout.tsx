import { EmpresaProvider } from "./contexto";

export default function LayoutEmpresa({ children }: { children: React.ReactNode }) {
  return <EmpresaProvider>{children}</EmpresaProvider>;
}
