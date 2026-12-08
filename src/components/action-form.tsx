"use client";

import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import type { ActionState } from "@/lib/tipos";

function Enviar({ rotulo, rotuloEnviando }: { rotulo: string; rotuloEnviando: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="botao" disabled={pending}>
      {pending ? rotuloEnviando : rotulo}
    </button>
  );
}

export function ActionForm({
  action,
  rotulo,
  rotuloEnviando = "Salvando...",
  limparAoSalvar = false,
  className = "space-y-3",
  children,
}: {
  action: (estado: ActionState, dados: FormData) => Promise<ActionState>;
  rotulo: string;
  rotuloEnviando?: string;
  limparAoSalvar?: boolean;
  className?: string;
  children?: React.ReactNode;
}) {
  const [estado, formAction] = useActionState(action, undefined);
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (limparAoSalvar && estado?.ok) form.current?.reset();
  }, [estado, limparAoSalvar]);

  return (
    <form ref={form} action={formAction} className={className}>
      {children}
      {estado?.erro && (
        <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {estado.erro}
        </p>
      )}
      {estado?.ok && (
        <p role="status" className="rounded-lg bg-marca-50 px-3 py-2 text-sm text-marca-700">
          {estado.ok}
        </p>
      )}
      {estado?.ok && estado.link && (
        <a href={estado.link.href} target="_blank" rel="noopener noreferrer" className="botao-secundario w-full">
          {estado.link.rotulo}
        </a>
      )}
      <Enviar rotulo={rotulo} rotuloEnviando={rotuloEnviando} />
    </form>
  );
}
