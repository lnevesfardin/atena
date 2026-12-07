import Link from "next/link";
import { aceitarConvite, cadastrarFamilia } from "@/app/actions/auth";
import { ActionForm } from "@/components/action-form";
import { PaginaAuth } from "@/components/pagina-auth";
import { perfilAtual } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f-]{36}$/i;

export default async function Convite({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;

  let convite: { primeiro_nome: string; valido: boolean } | null = null;
  if (UUID.test(token)) {
    const supabase = await createClient();
    const { data } = await supabase.rpc("ver_convite", { t: token });
    convite = (data as { primeiro_nome: string; valido: boolean }[] | null)?.[0] ?? null;
  }

  if (!convite || !convite.valido) {
    return (
      <PaginaAuth titulo="Convite indisponível">
        <p className="text-sm text-stone-600">
          Este link de convite é inválido, já foi usado ou expirou. Peça um novo link ao terapeuta.
        </p>
        <Link href="/login" className="botao-secundario mt-4">
          Já tenho conta — entrar
        </Link>
      </PaginaAuth>
    );
  }

  const perfil = await perfilAtual();
  const titulo = `Acompanhe a terapia de ${convite.primeiro_nome}`;

  if (perfil) {
    return (
      <PaginaAuth titulo={titulo} subtitulo={`Você está conectado(a) como ${perfil.nome || "sua conta"}.`}>
        <ActionForm action={aceitarConvite} rotulo="Aceitar convite" rotuloEnviando="Aceitando...">
          <input type="hidden" name="token" value={token} />
        </ActionForm>
      </PaginaAuth>
    );
  }

  return (
    <PaginaAuth
      titulo={titulo}
      subtitulo="O terapeuta convidou você para acompanhar o progresso. Crie sua conta de família para continuar."
    >
      <ActionForm action={cadastrarFamilia} rotulo="Criar conta e aceitar" rotuloEnviando="Criando...">
        <input type="hidden" name="token" value={token} />
        <label className="rotulo">
          Seu nome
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
      </ActionForm>
      <p className="mt-4 text-sm text-stone-500">
        Já tem conta de família?{" "}
        <Link href="/login" className="font-medium text-marca-700 hover:underline">
          Entre
        </Link>{" "}
        e abra este link de novo.
      </p>
    </PaginaAuth>
  );
}
