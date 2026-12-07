import { NextResponse } from "next/server";
import { inicioDoPapel, perfilAtual } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

// Só volta para um convite (/convite/<uuid>); qualquer outro ?next= é
// ignorado para não virar redirecionamento aberto.
const NEXT_PERMITIDO = /^\/convite\/[0-9a-f-]{36}$/i;

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      if (next && NEXT_PERMITIDO.test(next)) return NextResponse.redirect(`${origin}${next}`);
      const perfil = await perfilAtual();
      return NextResponse.redirect(`${origin}${perfil ? inicioDoPapel(perfil.papel) : "/"}`);
    }
  }

  return NextResponse.redirect(
    `${origin}/login?erro=${encodeURIComponent("Link inválido ou expirado. Tente entrar de novo.")}`
  );
}
