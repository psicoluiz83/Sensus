import { CentralAjuda } from "@/components/modulos/Ajuda";
import { CabecalhoPagina, Pagina } from "@/components/Shell";

export default function AjudaEmpresa() {
  return (
    <Pagina largura="max-w-5xl">
      <CabecalhoPagina grupo="Ajuda" titulo="Central de ajuda" descricao="Perguntas frequentes, glossário e base normativa." />
      <CentralAjuda perfil="empresa" />
    </Pagina>
  );
}
