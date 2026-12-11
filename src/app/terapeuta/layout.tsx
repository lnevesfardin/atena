import { Cabecalho } from "@/components/cabecalho";
import { exigirPapel } from "@/lib/auth";

export default async function LayoutTerapeuta({ children }: { children: React.ReactNode }) {
  const perfil = await exigirPapel("terapeuta");
  return (
    <>
      <Cabecalho
        nome={perfil.nome}
        inicio="/terapeuta"
        links={[
          { href: "/terapeuta", rotulo: "Crianças" },
          { href: "/terapeuta/materiais", rotulo: "Materiais" },
          { href: "/terapeuta/perfil", rotulo: "Perfil" },
        ]}
      />
      <main className="mx-auto max-w-5xl px-4 py-8 print:max-w-none print:p-0">{children}</main>
    </>
  );
}
