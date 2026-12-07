"use client";

import { useState } from "react";

export function Copiar({ texto }: { texto: string }) {
  const [copiado, setCopiado] = useState(false);
  return (
    <div className="flex gap-2">
      <input readOnly value={texto} onFocus={(e) => e.currentTarget.select()} className="campo mt-0 flex-1 bg-stone-50" />
      <button
        type="button"
        className="botao-secundario shrink-0"
        onClick={async () => {
          await navigator.clipboard.writeText(texto);
          setCopiado(true);
          setTimeout(() => setCopiado(false), 2000);
        }}
      >
        {copiado ? "Copiado!" : "Copiar"}
      </button>
    </div>
  );
}
