import Link from "next/link";
import { sair } from "@/app/actions/auth";
import { Logo } from "@/components/logo";

export function Cabecalho({ nome, inicio }: { nome?: string; inicio: string }) {
  return (
    <header className="border-b border-stone-200 bg-white print:hidden">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <Link href={inicio} className="shrink-0">
          <Logo prioridade />
        </Link>
        <div className="flex items-center gap-3 text-sm">
          {nome && <span className="hidden text-stone-500 sm:inline">{nome}</span>}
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
