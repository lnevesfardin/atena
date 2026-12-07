import Link from "next/link";

export function PaginaAuth({ titulo, subtitulo, children }: { titulo: string; subtitulo?: string; children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <Link href="/" className="text-lg font-bold tracking-tight text-marca-700">
          Atena
        </Link>
        <div className="cartao mt-4">
          <h1 className="text-xl font-bold text-stone-900">{titulo}</h1>
          {subtitulo && <p className="mt-1 text-sm text-stone-500">{subtitulo}</p>}
          <div className="mt-5">{children}</div>
        </div>
      </div>
    </main>
  );
}
