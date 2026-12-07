import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Papel, Perfil } from "@/lib/tipos";

export function inicioDoPapel(papel: Papel): string {
  return papel === "terapeuta" ? "/terapeuta" : "/familia";
}

export async function perfilAtual(): Promise<Perfil | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from("profiles")
    .select("id, nome, papel")
    .eq("id", user.id)
    .single<Perfil>();
  return data ?? null;
}

/** Exige login e o papel certo; quem está na área errada vai para a sua. */
export async function exigirPapel(papel: Papel): Promise<Perfil> {
  const perfil = await perfilAtual();
  if (!perfil) redirect("/login");
  if (perfil.papel !== papel) redirect(inicioDoPapel(perfil.papel));
  return perfil;
}
