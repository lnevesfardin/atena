import Link from "next/link";
import { redirect } from "next/navigation";
import { AlternarTema } from "@/components/alternar-tema";
import { GraficoProgresso } from "@/components/grafico-progresso";
import { Check, SetaDireita } from "@/components/icones";
import { Logo } from "@/components/logo";
import { inicioDoPapel, perfilAtual } from "@/lib/auth";

const PASSOS = [
  {
    titulo: "A equipe cadastra a criança",
    texto: "O terapeuta define os objetivos de ensino e gera um link de convite de uso único para a família.",
  },
  {
    titulo: "Cada sessão vira um registro",
    texto: "Acertos, tentativas, nível de ajuda e um resumo escrito em linguagem simples, logo após o atendimento.",
  },
  {
    titulo: "A família acompanha de casa",
    texto: "Gráficos de progresso, tarefas para casa, materiais de orientação e conversa direta com o terapeuta.",
  },
];

const PARA_FAMILIA = [
  "Progresso de cada objetivo em gráficos fáceis de ler",
  "Resumo de cada sessão, sem jargão técnico",
  "Tarefas para casa e como foi o treino",
  "Materiais de orientação escolhidos pela equipe",
  "Relatório para imprimir ou levar à consulta",
];

const PARA_EQUIPE = [
  "Objetivos com nível de ajuda e vídeo de exemplo",
  "Registro de sessão em poucos toques",
  "Comportamentos com contador, cronômetro e registro ABC",
  "Mensagens e avisos para a família no mesmo lugar",
  "Exportação em CSV e perfil público da clínica",
];

// Dados fictícios, só para ilustrar a tela da família na página inicial.
const EXEMPLO = [
  { data: "2026-09-12", acertos: 3, tentativas: 10 },
  { data: "2026-09-26", acertos: 5, tentativas: 10 },
  { data: "2026-10-10", acertos: 6, tentativas: 10 },
  { data: "2026-10-24", acertos: 8, tentativas: 10 },
  { data: "2026-11-07", acertos: 9, tentativas: 10 },
];

function Lista({ itens }: { itens: string[] }) {
  return (
    <ul className="mt-5 space-y-3">
      {itens.map((i) => (
        <li key={i} className="flex gap-3 text-[15px] text-stone-700">
          <Check className="mt-0.5 h-[18px] w-[18px] text-enlace" />
          {i}
        </li>
      ))}
    </ul>
  );
}

export default async function Inicio() {
  const perfil = await perfilAtual();
  if (perfil) redirect(inicioDoPapel(perfil.papel));

  return (
    <main>
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-superficie/85 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <Link href="/" aria-label="Atena, início">
            <Logo className="h-7 w-auto" prioridade />
          </Link>
          <nav className="hidden items-center gap-1 text-sm font-medium text-stone-600 md:flex" aria-label="Seções">
            <a href="#como-funciona" className="rounded-md px-3 py-1.5 hover:bg-stone-100 hover:text-tinta">
              Como funciona
            </a>
            <a href="#recursos" className="rounded-md px-3 py-1.5 hover:bg-stone-100 hover:text-tinta">
              Recursos
            </a>
            <a href="#privacidade" className="rounded-md px-3 py-1.5 hover:bg-stone-100 hover:text-tinta">
              Privacidade
            </a>
          </nav>
          <div className="flex items-center gap-2">
            <AlternarTema />
            <Link href="/login" className="botao h-9 py-0">
              Entrar
            </Link>
          </div>
        </div>
      </header>

      <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-20 pt-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:pb-28 lg:pt-24">
        <div>
          <p className="sobretitulo">Atenção terapêutica domiciliar especializada</p>
          <h1 className="mt-4 text-balance text-4xl font-semibold leading-[1.08] tracking-tight text-tinta sm:text-5xl lg:text-[3.25rem]">
            Acompanhe a terapia ABA do seu filho, de perto.
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-stone-600">
            A equipe registra cada sessão e você vê o progresso, as tarefas para casa e conversa com o terapeuta, tudo
            num só lugar.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href="/login" className="botao h-11 px-6 text-[15px]">
              Entrar
            </Link>
            <Link href="/cadastro" className="botao-secundario h-11 px-5 text-[15px]">
              Sou terapeuta
              <SetaDireita />
            </Link>
          </div>
          <p className="mt-5 text-sm text-stone-500">Famílias entram pelo link de convite enviado pelo terapeuta.</p>
        </div>

        <div>
          <div className="rounded-2xl border border-stone-200 bg-stone-100 p-2.5 sm:p-3">
            <div
              className="pointer-events-none select-none space-y-3 rounded-xl border border-stone-200 bg-stone-50 p-4 sm:p-5"
              aria-hidden="true"
            >
              <div>
                <p className="text-lg font-semibold tracking-tight text-tinta">Como Pedro está indo</p>
                <p className="text-xs text-stone-500">Última sessão em 07 de nov. de 2026.</p>
              </div>
              <div className="rounded-lg border border-marca-100 bg-marca-50 p-3.5">
                <p className="text-xs font-semibold text-enlace">Recado da última sessão</p>
                <p className="mt-1 text-sm text-stone-800">
                  Hoje o Pedro pediu água sozinho três vezes. Vamos manter o treino na hora do lanche.
                </p>
              </div>
              <div className="rounded-lg border border-stone-200 bg-superficie p-3.5">
                <p className="flex items-center gap-2 text-sm font-medium text-tinta">
                  <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: "var(--obj-1)" }} />
                  Pedir água com palavra
                </p>
                <div className="mt-2">
                  <GraficoProgresso titulo="Pedir água com palavra" pontos={EXEMPLO} />
                </div>
              </div>
              <div className="flex items-center justify-between gap-3 rounded-lg border border-stone-200 bg-superficie p-3.5">
                <div>
                  <p className="text-sm font-medium text-tinta">Pedir na hora do lanche</p>
                  <p className="text-xs text-stone-500">Tarefa para casa</p>
                </div>
                <span className="botao h-8 shrink-0 px-3 text-xs">Marcar como feita</span>
              </div>
            </div>
          </div>
          <p className="sr-only">
            Exemplo da tela da família: recado da última sessão, gráfico de progresso de um objetivo e uma tarefa para
            casa.
          </p>
          <p className="mt-3 text-center text-xs text-stone-500" aria-hidden="true">
            Exemplo ilustrativo, com dados fictícios.
          </p>
        </div>
      </section>

      <section id="como-funciona" className="scroll-mt-16 border-y border-stone-200 bg-superficie">
        <div className="mx-auto max-w-6xl px-4 py-16 lg:py-20">
          <p className="sobretitulo">Como funciona</p>
          <h2 className="mt-3 max-w-2xl text-3xl font-semibold tracking-tight text-tinta sm:text-4xl">
            Do atendimento para dentro de casa
          </h2>
          <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
            {PASSOS.map((p, i) => (
              <li key={p.titulo} className="border-t border-stone-300 pt-5">
                <p className="text-sm font-medium tabular-nums text-stone-500">{String(i + 1).padStart(2, "0")}</p>
                <h3 className="mt-3 text-lg font-semibold tracking-tight text-tinta">{p.titulo}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-stone-600">{p.texto}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="recursos" className="mx-auto max-w-6xl scroll-mt-16 px-4 py-16 lg:py-20">
        <p className="sobretitulo">Recursos</p>
        <h2 className="mt-3 max-w-2xl text-3xl font-semibold tracking-tight text-tinta sm:text-4xl">
          Cada lado vê o que precisa
        </h2>
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <div className="cartao p-6 sm:p-7">
            <h3 className="text-lg font-semibold tracking-tight text-tinta">Para a família</h3>
            <p className="mt-1 text-sm text-stone-500">Entra pelo convite, sem instalar nada.</p>
            <Lista itens={PARA_FAMILIA} />
          </div>
          <div className="cartao p-6 sm:p-7">
            <h3 className="text-lg font-semibold tracking-tight text-tinta">Para a equipe</h3>
            <p className="mt-1 text-sm text-stone-500">Registro rápido, no celular ou no computador.</p>
            <Lista itens={PARA_EQUIPE} />
          </div>
        </div>
      </section>

      <section id="privacidade" className="mx-auto max-w-6xl scroll-mt-16 px-4 pb-16 lg:pb-20">
        <div className="grid gap-6 rounded-2xl border border-stone-200 bg-marca-50 p-6 sm:p-8 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-tinta">Os dados ficam com quem cuida</h2>
            <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-stone-700">
              As informações da criança são visíveis apenas para o terapeuta responsável e para a família convidada. O
              convite é de uso único e expira em 14 dias.
            </p>
          </div>
          <Link href="/cadastro" className="botao-secundario h-11 px-5 text-[15px]">
            Criar conta de terapeuta
            <SetaDireita />
          </Link>
        </div>
      </section>

      <footer className="border-t border-stone-200">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-3 px-4 py-8 text-sm text-stone-500 sm:flex-row sm:items-center sm:justify-between">
          <Logo className="h-6 w-auto" />
          <p>Atenção terapêutica domiciliar especializada.</p>
        </div>
      </footer>
    </main>
  );
}
