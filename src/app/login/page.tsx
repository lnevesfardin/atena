import Link from "next/link";
import { entrar } from "@/app/actions/auth";
import { ActionForm } from "@/components/action-form";
import { PaginaAuth } from "@/components/pagina-auth";

export default async function Login({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const { erro } = await searchParams;

  return (
    <PaginaAuth titulo="Entrar">
      {erro && <p className="mb-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{erro}</p>}
      <ActionForm action={entrar} rotulo="Entrar" rotuloEnviando="Entrando...">
        <label className="rotulo">
          E-mail
          <input name="email" type="email" autoComplete="email" required className="campo" />
        </label>
        <label className="rotulo">
          Senha
          <input name="senha" type="password" autoComplete="current-password" required className="campo" />
        </label>
      </ActionForm>
      <p className="mt-4 text-sm text-stone-500">
        Terapeuta sem conta?{" "}
        <Link href="/cadastro" className="font-medium text-marca-700 hover:underline">
          Criar conta
        </Link>
      </p>
    </PaginaAuth>
  );
}
