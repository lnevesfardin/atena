import { NextResponse } from "next/server";
import { inicioDoPapel, perfilAtual } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

// Só volta para um convite (/convite/<uuid>); qualquer outro ?next= é
// ignorado para não virar redirecionamento aberto.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NEXT_PERMITIDO = /^\/convite\/[0-9a-f-]{36}$/i;

const MENSAGEM_FALHA =
  "Não foi possível confirmar por este link. Se você já confirmou o e-mail, é só entrar. " +
  "Se não, abra o link no mesmo navegador em que criou a conta ou faça o cadastro de novo.";

/**
 * Destino do link de confirmação enviado por e-mail. Aceita os dois formatos:
 *  - ?code=…            (PKCE: só funciona no navegador onde o cadastro foi feito)
 *  - ?token_hash=…&type (funciona em qualquer navegador ou aparelho; exige que o
 *                        modelo do e-mail no Supabase aponte para esta rota)
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const tipo = searchParams.get("type");
  const next = searchParams.get("next");

  const supabase = await createClient();
  let confirmado = false;

  if (code) {
    confirmado = !(await supabase.auth.exchangeCodeForSession(code)).error;
  } else if (tokenHash && (tipo === "signup" || tipo === "email")) {
    confirmado = !(await supabase.auth.verifyOtp({ type: tipo, token_hash: tokenHash })).error;
  }

  if (confirmado) {
    if (next && NEXT_PERMITIDO.test(next)) return NextResponse.redirect(`${origin}${next}`);

    // Cadastro de família aberto em outro navegador: o convite foi guardado no
    // cadastro e leva a pessoa de volta a ele.
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const convite: unknown = user?.user_metadata?.convite;
    if (typeof convite === "string" && UUID.test(convite)) {
      return NextResponse.redirect(`${origin}/convite/${convite}`);
    }

    const perfil = await perfilAtual();
    return NextResponse.redirect(`${origin}${perfil ? inicioDoPapel(perfil.papel) : "/"}`);
  }

  return NextResponse.redirect(`${origin}/login?erro=${encodeURIComponent(MENSAGEM_FALHA)}`);
}
