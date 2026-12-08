import type { ComoFoi, NivelAjuda, TipoComportamento } from "@/lib/tipos";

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

export const COMO_FOI: { valor: ComoFoi; rotulo: string }[] = [
  { valor: "facil", rotulo: "Foi fácil" },
  { valor: "com_ajuda", rotulo: "Foi com ajuda" },
  { valor: "dificil", rotulo: "Foi difícil" },
];

export function rotuloComoFoi(valor: ComoFoi | null): string | null {
  return COMO_FOI.find((c) => c.valor === valor)?.rotulo ?? null;
}

/** "sex., 12 de dez., 15:00" — sempre no horário de Brasília. */
export function formatarDataHora(iso: string): string {
  return new Date(iso).toLocaleString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    weekday: "short",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Valor para <input type="datetime-local"> em horário de Brasília. */
export function paraCampoDataHora(iso: string | null): string {
  if (!iso) return "";
  const partes = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
  return partes.replace(" ", "T");
}

/** Só aceita link http(s): nunca javascript: ou data: vindo do banco. */
export function linkSeguro(url: string | null): string | null {
  return url && /^https?:\/\//i.test(url) ? url : null;
}

/** Verdadeiro se o instante ainda não passou (para esconder sessões já realizadas). */
export function aindaVaiAcontecer(iso: string | null): iso is string {
  return !!iso && new Date(iso).getTime() > Date.now();
}

/** Hoje em "AAAA-MM-DD", no fuso de Brasília. */
export function hojeNoBrasil(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
}

/** "45 s", "2 min 30 s", "1 h 05 min". */
export function formatarDuracao(segundos: number): string {
  const s = Math.max(0, Math.round(segundos));
  if (s < 60) return `${s} s`;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const resto = s % 60;
  if (h > 0) return `${h} h ${String(m).padStart(2, "0")} min`;
  return resto > 0 ? `${m} min ${resto} s` : `${m} min`;
}

/** Texto do total de um dia conforme o tipo de medida. */
export function rotuloTotal(tipo: TipoComportamento, total: number): string {
  return tipo === "duracao" ? formatarDuracao(total) : `${total} ${total === 1 ? "vez" : "vezes"}`;
}

/** Hora "HH:mm" de um instante, em Brasília. */
export function formatarHora(iso: string): string {
  return new Date(iso).toLocaleTimeString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    hour: "2-digit",
    minute: "2-digit",
  });
}
