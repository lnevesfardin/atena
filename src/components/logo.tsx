import Image from "next/image";

// Logo horizontal (símbolo + "Atena"). No tema escuro troca para a versão com a
// palavra clara; "claro" força a versão para fundo branco (folha do relatório).
export function Logo({
  className = "h-8 w-auto",
  prioridade = false,
  claro = false,
}: {
  className?: string;
  prioridade?: boolean;
  claro?: boolean;
}) {
  return (
    <>
      <Image
        src="/logo-horizontal.png"
        alt="Atena"
        width={589}
        height={200}
        priority={prioridade}
        className={`${className} ${claro ? "" : "dark:hidden"}`}
      />
      {!claro && (
        <Image
          src="/logo-horizontal-escuro.png"
          alt="Atena"
          width={589}
          height={200}
          priority={prioridade}
          className={`${className} hidden dark:block`}
        />
      )}
    </>
  );
}
