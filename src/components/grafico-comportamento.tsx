import { formatarData, rotuloTotal } from "@/lib/aba";
import { COR_PADRAO } from "@/lib/cores";
import type { PontoComportamento, TipoComportamento } from "@/lib/tipos";

const MAX_BARRAS = 20;

// Barras por dia com registro (os dias sem episódio não aparecem). SVG no
// servidor, como o gráfico de progresso: nada de biblioteca nem JS no navegador.
export function GraficoComportamento({
  pontos,
  tipo,
  titulo,
  cor = COR_PADRAO,
}: {
  pontos: PontoComportamento[];
  tipo: TipoComportamento;
  titulo: string;
  cor?: string;
}) {
  if (pontos.length === 0) {
    return <p className="text-sm text-stone-500">Ainda não há registros nos últimos 90 dias.</p>;
  }

  const recentes = pontos.slice(-MAX_BARRAS);
  const L = 320;
  const A = 110;
  const margem = 8;
  const base = A - 6;
  const topo = margem;
  const maximo = Math.max(...recentes.map((p) => p.total), 1);
  const largura = (L - margem * 2) / recentes.length;
  const barra = Math.min(largura * 0.7, 28);
  const ultimo = recentes[recentes.length - 1];

  return (
    <figure>
      <svg
        viewBox={`0 0 ${L} ${A}`}
        className="h-28 w-full"
        role="img"
        aria-label={`${titulo}: ${recentes.map((p) => `${formatarData(p.data)} ${rotuloTotal(tipo, p.total)}`).join(", ")}`}
      >
        <line x1={0} x2={L} y1={base} y2={base} style={{ stroke: "var(--color-stone-300)" }} />
        {recentes.map((p, i) => {
          const altura = Math.max(2, ((base - topo) * p.total) / maximo);
          const x = margem + i * largura + (largura - barra) / 2;
          return (
            <rect key={p.data} x={x} y={base - altura} width={barra} height={altura} rx={2} style={{ fill: cor }}>
              <title>{`${formatarData(p.data)}: ${rotuloTotal(tipo, p.total)}`}</title>
            </rect>
          );
        })}
      </svg>
      <figcaption className="mt-1 flex justify-between text-xs text-stone-500">
        <span>{formatarData(recentes[0].data)}</span>
        <span className="font-medium text-tinta">
          {formatarData(ultimo.data)}: {rotuloTotal(tipo, ultimo.total)}
        </span>
      </figcaption>
    </figure>
  );
}
