import { Externo } from "@/components/icones";
import { formatarData } from "@/lib/aba";

type Item = { id: string; titulo: string; texto: string; link: string | null; criado_em: string };

function rotuloLink(link: string): string {
  if (/youtube\.com|youtu\.be|vimeo\.com/i.test(link)) return "Assistir vídeo";
  if (/\.pdf($|\?)/i.test(link)) return "Abrir PDF";
  return "Abrir link";
}

// Lista de leitura: título, texto em parágrafos e o link (sempre em nova aba,
// sem repassar a origem). Usada pela família e no perfil público.
export function ListaMateriais({
  itens,
  vazio,
  acoes,
}: {
  itens: Item[];
  vazio: string;
  acoes?: (item: Item) => React.ReactNode;
}) {
  if (itens.length === 0) return <p className="text-sm text-stone-500">{vazio}</p>;
  return (
    <ul className="space-y-3">
      {itens.map((m) => (
        <li key={m.id} className="rounded-xl border border-stone-200 p-4">
          <details className="group" open={itens.length <= 2}>
            <summary className="flex cursor-pointer list-none items-start justify-between gap-3">
              <span>
                <span className="font-medium text-tinta">{m.titulo}</span>
                <span className="mt-0.5 block text-xs text-stone-400">{formatarData(m.criado_em)}</span>
              </span>
              <span className="text-xs text-enlace group-open:hidden">Ler</span>
            </summary>
            {m.texto && <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-stone-700">{m.texto}</p>}
            {m.link && (
              <a
                href={m.link}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="botao-secundario mt-3 py-1.5"
              >
                {rotuloLink(m.link)}
                <Externo />
              </a>
            )}
          </details>
          {acoes?.(m)}
        </li>
      ))}
    </ul>
  );
}
