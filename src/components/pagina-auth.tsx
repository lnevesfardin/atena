import Link from "next/link";
import { AlternarTema } from "@/components/alternar-tema";
import { Logo } from "@/components/logo";

export function PaginaAuth({ titulo, subtitulo, children }: { titulo: string; subtitulo?: string; children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4">
        <Link href="/" aria-label="Atena, início">
          <Logo className="h-8 w-auto" prioridade />
        </Link>
        <AlternarTema />
      </div>
      <div className="flex flex-1 items-start justify-center px-4 pb-16 pt-6 sm:items-center sm:pt-0">
        <div className="w-full max-w-sm">
          <div className="cartao p-6 sm:p-7">
            <h1 className="text-xl font-semibold tracking-tight text-tinta">{titulo}</h1>
            {subtitulo && <p className="mt-1.5 text-sm leading-relaxed text-stone-500">{subtitulo}</p>}
            <div className="mt-6">{children}</div>
          </div>
        </div>
      </div>
    </main>
  );
}
