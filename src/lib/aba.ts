import type { NivelAjuda } from "@/lib/tipos";

// Ordem do menos para o mais intrusivo — é como o terapeuta pensa a
// retirada de ajuda. O rótulo da família evita o jargão ("dica gestual",
// "ajuda física total") sem esconder o que aconteceu.
export const NIVEIS_AJUDA: { valor: NivelAjuda; terapeuta: string; familia: string }[] = [
  { valor: "independente", terapeuta: "Independente", familia: "Fez sozinho(a)" },
  { valor: "verbal", terapeuta: "Dica verbal", familia: "Com uma dica falada" },
  { valor: "gestual", terapeuta: "Dica gestual", familia: "Com um gesto de apoio" },
  { valor: "modelo", terapeuta: "Modelo", familia: "Depois de ver como se faz" },
  { valor: "fisica_parcial", terapeuta: "Ajuda física parcial", familia: "Com um pouco de ajuda física" },
  { valor: "fisica_total", terapeuta: "Ajuda física total", familia: "Com ajuda física completa" },
];

export function rotuloAjuda(nivel: NivelAjuda, para: "terapeuta" | "familia"): string {
  return NIVEIS_AJUDA.find((n) => n.valor === nivel)?.[para] ?? nivel;
}

export function percentual(acertos: number, tentativas: number): number {
  return tentativas > 0 ? Math.round((acertos / tentativas) * 100) : 0;
}

export function formatarData(iso: string): string {
  // Datas "YYYY-MM-DD" viriam como UTC e voltariam um dia no fuso do Brasil.
  const data = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(`${iso}T12:00:00`) : new Date(iso);
  return data.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
}
