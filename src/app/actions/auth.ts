"use server";

import type { AuthError, User } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { z } from "zod";
import { inicioDoPapel, perfilAtual } from "@/lib/auth";
import { origem } from "@/lib/origem";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/lib/tipos";

const email = z.string().trim().toLowerCase().email("E-mail inválido.");
const senha = z.string().min(8, "A senha precisa ter pelo menos 8 caracteres.").max(72);
const nome = z.string().trim().min(2, "Informe seu nome.").max(120);
const codigoAcesso = z.string().trim().min(1, "Informe o código de acesso.").max(100);

function traduzir(erro: AuthError): string {
  const msg = erro.message ?? "";
  const codigo = erro.code ?? "";
  if (codigo === "invalid_credentials" || /invalid login credentials/i.test(msg)) return "E-mail ou senha incorretos.";
  if (codigo === "email_not_confirmed" || /email not confirmed/i.test(msg)) {
    return "Confirme seu e-mail antes de entrar (veja sua caixa de entrada e o spam).";
  }
  if (codigo === "user_already_exists" || codigo === "email_exists" || /already registered|already exists/i.test(msg)) {
    return "Já existe uma conta com este e-mail. Entre com ela.";
  }
  // Limite de envio de e-mail do Supabase (o remetente padrão aceita só 2 por hora).
  if (codigo === "over_email_send_rate_limit" || /email rate limit/i.test(msg)) {
    return "O limite de envio de e-mails do site foi atingido. Tente de novo daqui a cerca de 1 hora ou avise o administrador.";
  }
  // Remetente padrão do Supabase só entrega para a equipe do projeto.
  if (codigo === "email_address_not_authorized" || /not authorized/i.test(msg)) {
    return "O site ainda não está liberado para enviar e-mail a este endereço. Avise o administrador.";
  }
  if (/database error saving new user/i.test(msg)) {
    return "Não foi possível criar a conta. Confira o código de acesso ou avise o administrador.";
  }
  if (/error sending .*email/i.test(msg)) {
    return "Não conseguimos enviar o e-mail de confirmação agora. Tente de novo mais tarde ou avise o administrador.";
  }
  if (codigo === "over_request_rate_limit" || /rate limit/i.test(msg)) return "Muitas tentativas. Aguarde alguns minutos.";
  if (codigo === "weak_password" || /password/i.test(msg)) return "Senha fraca demais. Use pelo menos 8 caracteres, misturando letras e números.";
  return "Não foi possível concluir. Tente de novo.";
}

// Com a confirmação de e-mail ligada, o Supabase responde "sucesso" a um
// cadastro com e-mail já existente, mas sem criar nada nem enviar e-mail. O
// sinal é a lista de identidades vazia.
function emailJaCadastrado(user: User | null): boolean {
  return !!user && Array.isArray(user.identities) && user.identities.length === 0;
}

const AVISO_CONFIRMACAO =
  "Se não chegar em alguns minutos, olhe a caixa de spam. Abra o link neste mesmo navegador em que criou a conta.";

export async function entrar(_: ActionState, dados: FormData): Promise<ActionState> {
  const parsed = z.object({ email, senha: z.string().min(1, "Informe a senha.") }).safeParse({
    email: dados.get("email"),
    senha: dados.get("senha"),
  });
  if (!parsed.success) return { erro: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.senha,
  });
  if (error) return { erro: traduzir(error) };

  const perfil = await perfilAtual();
  redirect(perfil ? inicioDoPapel(perfil.papel) : "/");
}

export async function cadastrarTerapeuta(_: ActionState, dados: FormData): Promise<ActionState> {
  const parsed = z.object({ nome, email, senha, codigo: codigoAcesso }).safeParse({
    nome: dados.get("nome"),
    email: dados.get("email"),
    senha: dados.get("senha"),
    codigo: dados.get("codigo"),
  });
  if (!parsed.success) return { erro: parsed.error.issues[0].message };

  const supabase = await createClient();

  // Pré-checagem só para dar uma mensagem clara. Quem barra de verdade é o
  // gatilho do banco (schema.sql), que vale também para quem chama o Supabase
  // direto, sem passar por esta tela.
  const { data: codigoOk } = await supabase.rpc("codigo_terapeuta_ok", { c: parsed.data.codigo });
  if (codigoOk !== true) {
    return { erro: "Código de acesso incorreto. Peça o código ao administrador do site." };
  }

  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.senha,
    options: {
      data: { nome: parsed.data.nome, papel: "terapeuta", codigo: parsed.data.codigo },
      emailRedirectTo: `${await origem()}/auth/callback`,
    },
  });
  if (error) return { erro: traduzir(error) };
  if (data.session) redirect("/terapeuta");
  if (emailJaCadastrado(data.user)) return { erro: "Já existe uma conta com este e-mail. Entre com ela." };
  return { ok: `Conta criada! Enviamos um link de confirmação para ${parsed.data.email}. ${AVISO_CONFIRMACAO}` };
}

const tokenSchema = z.string().uuid();

export async function cadastrarFamilia(_: ActionState, dados: FormData): Promise<ActionState> {
  const parsed = z.object({ token: tokenSchema, nome, email, senha }).safeParse({
    token: dados.get("token"),
    nome: dados.get("nome"),
    email: dados.get("email"),
    senha: dados.get("senha"),
  });
  if (!parsed.success) return { erro: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.senha,
    options: {
      // O convite vai junto para o link de confirmação poder levar a pessoa de
      // volta a ele mesmo se for aberto em outro navegador (ver /auth/callback).
      data: { nome: parsed.data.nome, papel: "familia", convite: parsed.data.token },
      emailRedirectTo: `${await origem()}/auth/callback?next=/convite/${parsed.data.token}`,
    },
  });
  if (error) return { erro: traduzir(error) };

  if (!data.session) {
    if (emailJaCadastrado(data.user)) {
      return { erro: "Já existe uma conta com este e-mail. Entre com ela e abra o link do convite de novo." };
    }
    return {
      ok: `Conta criada! Enviamos um link para ${parsed.data.email} — ele traz você de volta para concluir o convite. ${AVISO_CONFIRMACAO}`,
    };
  }
  return aceitar(parsed.data.token);
}

export async function aceitarConvite(_: ActionState, dados: FormData): Promise<ActionState> {
  const parsed = tokenSchema.safeParse(dados.get("token"));
  if (!parsed.success) return { erro: "Convite inválido." };
  return aceitar(parsed.data);
}

async function aceitar(token: string): Promise<ActionState> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("aceitar_convite", { t: token });
  if (error) {
    if (/não é de família/.test(error.message)) {
      return { erro: "Você entrou com uma conta de terapeuta. Saia e use (ou crie) uma conta de família." };
    }
    return { erro: "Este convite é inválido, já foi usado ou expirou. Peça um novo ao terapeuta." };
  }
  redirect(`/familia/criancas/${data as string}`);
}

export async function sair() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
