"use client";

import { useSyncExternalStore } from "react";
import { Lua, Sol } from "@/components/icones";

// O tema fica em data-tema no <html> (definido por um script antes da primeira
// pintura, em layout.tsx) e a escolha explícita em localStorage. Aqui só se lê
// e se troca esse atributo.
function assinar(aviso: () => void) {
  const obs = new MutationObserver(aviso);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-tema"] });
  return () => obs.disconnect();
}

export function AlternarTema({ className = "" }: { className?: string }) {
  const escuro = useSyncExternalStore(
    assinar,
    () => document.documentElement.dataset.tema === "dark",
    () => false
  );

  function trocar() {
    const novo = escuro ? "light" : "dark";
    document.documentElement.dataset.tema = novo;
    try {
      localStorage.setItem("tema", novo);
    } catch {
      // Navegador sem armazenamento: a troca vale só nesta visita.
    }
  }

  return (
    <button
      type="button"
      onClick={trocar}
      aria-label={escuro ? "Usar tema claro" : "Usar tema escuro"}
      title={escuro ? "Tema claro" : "Tema escuro"}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 bg-superficie text-stone-600 transition-colors hover:bg-stone-100 hover:text-tinta ${className}`}
    >
      {escuro ? <Sol className="h-[18px] w-[18px]" /> : <Lua className="h-[18px] w-[18px]" />}
    </button>
  );
}
