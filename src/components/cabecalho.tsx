import Link from "next/link";
import { sair } from "@/app/actions/auth";
import { Logo } from "@/components/logo";

export function Cabecalho({
  nome,
  inicio,
  links = [],
}: {
  nome?: string;
  inicio: string;
  links?: { href: string; rotulo: string }[];
}) {
  return (
    <header className="border-b border-stone-200 bg-white print:hidden">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
        <div className="flex min-w-0 items-center gap-4">
          <Link href={inicio} className="shrink-0">
            <Logo prioridade />
          </Link>
          {links.length > 0 && (
            <nav className="flex gap-3 overflow-x-auto text-sm text-stone-600">
              {links.map((l) => (
                <Link key={l.href} href={l.href} className="whitespace-nowrap hover:text-marca-700">
                  {l.rotulo}
                </Link>
              ))}
            </nav>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-3 text-sm">
          {nome && <span className="hidden text-stone-500 md:inline">{nome}</span>}
          <form action={sair}>
            <button type="submit" className="botao-secundario py-1.5">
              Sair
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
