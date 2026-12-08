// Bolinha na cor do objetivo, ao lado do título. Decorativa: o nome já diz tudo.
export function MarcadorObjetivo({ cor }: { cor: string }) {
  return (
    <span
      aria-hidden="true"
      className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
      style={{ backgroundColor: cor }}
    />
  );
}
