import Link from "next/link";
import { cadastrarTerapeuta } from "@/app/actions/auth";
import { ActionForm } from "@/components/action-form";
import { PaginaAuth } from "@/components/pagina-auth";

export default function Cadastro() {
  return (
    <PaginaAuth
      titulo="Criar conta de terapeuta"
      subtitulo="Para criar a conta você precisa do código de acesso do administrador. Famílias não precisam criar conta aqui: elas entram pelo link de convite que você envia."
    >
      <ActionForm action={cadastrarTerapeuta} rotulo="Criar conta" rotuloEnviando="Criando...">
        <label className="rotulo">
          Nome completo
          <input name="nome" autoComplete="name" required className="campo" />
        </label>
        <label className="rotulo">
          E-mail
          <input name="email" type="email" autoComplete="email" required className="campo" />
        </label>
        <label className="rotulo">
          Senha (mínimo 8 caracteres)
          <input name="senha" type="password" autoComplete="new-password" minLength={8} required className="campo" />
        </label>
        <label className="rotulo">
          Código de acesso
          <input name="codigo" autoComplete="off" autoCapitalize="none" spellCheck={false} required className="campo" />
        </label>
      </ActionForm>
      <p className="mt-4 text-sm text-stone-500">
        Já tem conta?{" "}
        <Link href="/login" className="font-medium text-marca-700 hover:underline">
          Entrar
        </Link>
      </p>
    </PaginaAuth>
  );
}
