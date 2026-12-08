import { Cabecalho } from "@/components/cabecalho";
import { exigirPapel } from "@/lib/auth";

export default async function LayoutFamilia({ children }: { children: React.ReactNode }) {
  const perfil = await exigirPapel("familia");
  return (
    <>
      <Cabecalho nome={perfil.nome} inicio="/familia" />
      <main className="mx-auto max-w-3xl px-4 py-8 print:max-w-none print:p-0">{children}</main>
    </>
  );
}
