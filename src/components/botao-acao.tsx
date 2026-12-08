"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import type { ActionState } from "@/lib/tipos";

function Botao({
  rotulo,
  rotuloEnviando,
  className,
}: {
  rotulo: string;
  rotuloEnviando: string;
  className: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={`${className} disabled:opacity-60`} disabled={pending}>
      {pending ? rotuloEnviando : rotulo}
    </button>
  );
}

// Botão de uma ação só (remover, pausar, desfazer...) que mostra o erro ao lado
// em vez de falhar em silêncio, e pede confirmação quando a ação não tem volta.
export function BotaoAcao({
  action,
  campos,
  rotulo,
  rotuloEnviando = "Aguarde...",
  confirmar,
  className = "text-xs text-rose-600 hover:underline",
}: {
  action: (estado: ActionState, dados: FormData) => Promise<ActionState>;
  campos: Record<string, string>;
  rotulo: string;
  rotuloEnviando?: string;
  confirmar?: string;
  className?: string;
}) {
  const [estado, formAction] = useActionState(action, undefined);

  return (
    <form
      action={formAction}
      className="inline-flex flex-col items-end gap-1"
      onSubmit={(e) => {
        if (confirmar && !window.confirm(confirmar)) e.preventDefault();
      }}
    >
      {Object.entries(campos).map(([nome, valor]) => (
        <input key={nome} type="hidden" name={nome} value={valor} />
      ))}
      <Botao rotulo={rotulo} rotuloEnviando={rotuloEnviando} className={className} />
      {estado?.erro && (
        <span role="alert" className="max-w-56 text-right text-xs text-rose-700">
          {estado.erro}
        </span>
      )}
    </form>
  );
}
