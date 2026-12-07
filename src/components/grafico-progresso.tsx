import { formatarData, percentual } from "@/lib/aba";

type Ponto = { data: string; acertos: number; tentativas: number };

// SVG renderizado no servidor: sem biblioteca de gráfico nem JS no navegador.
export function GraficoProgresso({ pontos, titulo }: { pontos: Ponto[]; titulo: string }) {
  if (pontos.length === 0) {
    return <p className="text-sm text-stone-500">Ainda não há sessões registradas para este objetivo.</p>;
  }

  const L = 320;
  const A = 120;
  const margem = 8;
  const passo = pontos.length > 1 ? (L - margem * 2) / (pontos.length - 1) : 0;
  const coords = pontos.map((p, i) => ({
    x: pontos.length > 1 ? margem + i * passo : L / 2,
    y: margem + (A - margem * 2) * (1 - percentual(p.acertos, p.tentativas) / 100),
    pct: percentual(p.acertos, p.tentativas),
    data: p.data,
  }));
  const ultimo = coords[coords.length - 1];

  return (
    <figure>
      <svg
        viewBox={`0 0 ${L} ${A}`}
        className="h-32 w-full"
        role="img"
        aria-label={`${titulo}: ${coords.map((c) => `${formatarData(c.data)} ${c.pct}%`).join(", ")}`}
      >
        {[0, 50, 100].map((v) => {
          const y = margem + (A - margem * 2) * (1 - v / 100);
          return <line key={v} x1={0} x2={L} y1={y} y2={y} stroke="#e7e5e4" strokeDasharray="3 3" />;
        })}
        <polyline
          fill="none"
          stroke="#2f8f7f"
          strokeWidth={2.5}
          strokeLinejoin="round"
          points={coords.map((c) => `${c.x},${c.y}`).join(" ")}
        />
        {coords.map((c, i) => (
          <circle key={i} cx={c.x} cy={c.y} r={3.5} fill="#2f8f7f">
            <title>{`${formatarData(c.data)}: ${c.pct}%`}</title>
          </circle>
        ))}
      </svg>
      <figcaption className="mt-1 flex justify-between text-xs text-stone-500">
        <span>{formatarData(coords[0].data)}</span>
        <span className="font-medium text-marca-700">Última sessão: {ultimo.pct}% de acertos</span>
      </figcaption>
    </figure>
  );
}
