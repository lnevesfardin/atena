import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/logo";
import { inicioDoPapel, perfilAtual } from "@/lib/auth";

const RECURSOS = [
  {
    titulo: "Progresso em linguagem simples",
    texto: "Veja como seu filho está indo em cada objetivo da terapia, com gráficos fáceis de entender — sem jargão técnico.",
  },
  {
    titulo: "Resumo de cada sessão",
    texto: "Depois de cada atendimento, o terapeuta conta o que foi trabalhado e como foi o dia.",
  },
  {
    titulo: "Tarefas para casa",
    texto: "Atividades sugeridas pela equipe para continuar o aprendizado no dia a dia. Marque o que já fizeram.",
  },
  {
    titulo: "Orientação para os pais",
    texto: "Textos, vídeos e materiais escolhidos pela equipe para apoiar a família no dia a dia.",
  },
  {
    titulo: "Conversa com a equipe",
    texto: "Mande dúvidas e recados para o terapeuta num só lugar, junto com o histórico da criança.",
  },
];

export default async function Inicio() {
  const perfil = await perfilAtual();
  if (perfil) redirect(inicioDoPapel(perfil.papel));

  return (
    <main>
      <section className="bg-gradient-to-b from-marca-50 to-stone-50">
        <div className="mx-auto grid max-w-5xl items-center gap-10 px-4 pb-16 pt-10 sm:pt-16 md:grid-cols-[1fr_300px]">
          <div>
            <Logo className="h-12 w-auto md:hidden" prioridade />
            <h1 className="mt-8 max-w-2xl text-3xl font-bold tracking-tight text-tinta sm:text-5xl md:mt-0">
              Acompanhe a terapia ABA do seu filho, de perto.
            </h1>
            <p className="mt-3 text-lg font-semibold text-marca-700">Atenção terapêutica domiciliar especializada</p>
            <p className="mt-3 max-w-xl text-lg text-stone-600">
              A equipe registra cada sessão, e você vê o progresso, as tarefas para casa e conversa com o
              terapeuta — tudo num só lugar.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/login" className="botao px-6 py-3 text-base">
                Entrar
              </Link>
              <Link href="/cadastro" className="botao-secundario px-6 py-3 text-base">
                Sou terapeuta — criar conta
              </Link>
            </div>
            <p className="mt-4 text-sm text-stone-500">
              Famílias entram pelo link de convite enviado pelo terapeuta.
            </p>
          </div>
          <Image
            src="/logo-completa.png"
            alt="Atena"
            width={720}
            height={649}
            priority
            className="hidden w-full md:block"
          />
        </div>
      </section>

      <section className="mx-auto grid max-w-5xl gap-4 px-4 py-12 sm:grid-cols-2">
        {RECURSOS.map((r) => (
          <div key={r.titulo} className="cartao">
            <h2 className="font-semibold text-tinta">{r.titulo}</h2>
            <p className="mt-1 text-sm text-stone-600">{r.texto}</p>
          </div>
        ))}
      </section>

      <footer className="mx-auto max-w-5xl px-4 pb-10 text-xs text-stone-500">
        Os dados da criança são visíveis apenas para o terapeuta responsável e para a família convidada.
      </footer>
    </main>
  );
}
