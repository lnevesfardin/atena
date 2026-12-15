import Link from "next/link";
import { sair } from "@/app/actions/auth";
import { AlternarTema } from "@/components/alternar-tema";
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
    <header className="sticky top-0 z-30 border-b border-stone-200 bg-superficie/85 backdrop-blur print:hidden">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-3 px-4 sm:h-14 sm:flex-nowrap">
        <div className="flex h-14 min-w-0 items-center gap-6">
          <Link href={inicio} className="shrink-0" aria-label="Atena, início">
            <Logo className="h-7 w-auto" prioridade />
          </Link>
          {links.length > 0 && (
            <nav className="hidden gap-1 overflow-x-auto text-sm sm:flex" aria-label="Principal">
              {links.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className="whitespace-nowrap rounded-md px-2.5 py-1.5 font-medium text-stone-600 transition-colors hover:bg-stone-100 hover:text-tinta"
                >
                  {l.rotulo}
                </Link>
              ))}
            </nav>
          )}
        </div>
        <div className="flex h-14 shrink-0 items-center gap-2 text-sm">
          {nome && <span className="hidden max-w-40 truncate text-stone-500 md:inline">{nome}</span>}
          <AlternarTema />
          <form action={sair}>
            <button type="submit" className="botao-secundario h-9 py-0">
              Sair
            </button>
          </form>
        </div>
        {links.length > 0 && (
          <nav className="-mx-1 flex w-full gap-1 overflow-x-auto pb-2 text-sm sm:hidden" aria-label="Principal (celular)">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="whitespace-nowrap rounded-md px-3 py-1.5 font-medium text-stone-600 hover:bg-stone-100 hover:text-tinta"
              >
                {l.rotulo}
              </Link>
            ))}
          </nav>
        )}
      </div>
    </header>
  );
}
