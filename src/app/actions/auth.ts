"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { inicioDoPapel, perfilAtual } from "@/lib/auth";
import { origem } from "@/lib/origem";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/lib/tipos";

const email = z.string().trim().toLowerCase().email("E-mail inválido.");
const senha = z.string().min(8, "A senha precisa ter pelo menos 8 caracteres.").max(72);
const nome = z.string().trim().min(2, "Informe seu nome.").max(120);

function traduzir(msg: string): string {
  if (/invalid login credentials/i.test(msg)) return "E-mail ou senha incorretos.";
  if (/email not confirmed/i.test(msg)) return "Confirme seu e-mail antes de entrar (veja sua caixa de entrada).";
  if (/already registered|already exists/i.test(msg)) return "Já existe uma conta com este e-mail. Entre com ela.";
  if (/rate limit/i.test(msg)) return "Muitas tentativas. Aguarde alguns minutos.";
  return "Não foi possível concluir. Tente de novo.";
}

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
  if (error) return { erro: traduzir(error.message) };

  const perfil = await perfilAtual();
  redirect(perfil ? inicioDoPapel(perfil.papel) : "/");
}

export async function cadastrarTerapeuta(_: ActionState, dados: FormData): Promise<ActionState> {
  const parsed = z.object({ nome, email, senha }).safeParse({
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
      data: { nome: parsed.data.nome, papel: "terapeuta" },
      emailRedirectTo: `${await origem()}/auth/callback`,
    },
  });
  if (error) return { erro: traduzir(error.message) };
  if (data.session) redirect("/terapeuta");
  return { ok: "Conta criada! Enviamos um link de confirmação para o seu e-mail." };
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
      data: { nome: parsed.data.nome, papel: "familia" },
      emailRedirectTo: `${await origem()}/auth/callback?next=/convite/${parsed.data.token}`,
    },
  });
  if (error) return { erro: traduzir(error.message) };

  if (!data.session) {
    return {
      ok: "Conta criada! Abra o link que enviamos para o seu e-mail — ele traz você de volta para concluir o convite.",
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
