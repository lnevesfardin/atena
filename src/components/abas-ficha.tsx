"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Aba = { href: string; rotulo: string; contagem?: number };

// Abas da ficha da criança. "Hoje" (a raiz) só fica ativa na raiz exata; as
// demais, na própria rota. A contagem aparece quando há algo esperando você.
export function AbasFicha({ base, abas }: { base: string; abas: Aba[] }) {
  const caminho = usePathname();
  return (
    <nav
      aria-label="Seções da ficha"
      className="sticky top-[6.25rem] z-20 sm:top-14 -mx-4 overflow-x-auto border-b border-stone-200 bg-stone-50/90 px-4 backdrop-blur"
    >
      <ul className="flex min-w-max gap-1">
        {abas.map((a) => {
          const ativa = a.href === base ? caminho === base : caminho.startsWith(a.href);
          return (
            <li key={a.href}>
              <Link
                href={a.href}
                aria-current={ativa ? "page" : undefined}
                className={`relative inline-flex items-center gap-2 px-3 py-3 text-sm font-medium transition-colors ${
                  ativa ? "text-tinta" : "text-stone-500 hover:text-tinta"
                }`}
              >
                {a.rotulo}
                {!!a.contagem && (
                  <span className="rounded-full bg-marca-600 px-1.5 text-[11px] font-semibold leading-5 text-white">
                    {a.contagem}
                  </span>
                )}
                {ativa && <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-marca-600" />}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
