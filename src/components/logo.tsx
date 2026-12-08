import Image from "next/image";

// Logo horizontal (símbolo + "Atena"), pensada para fundo claro.
export function Logo({ className = "h-9 w-auto", prioridade = false }: { className?: string; prioridade?: boolean }) {
  return (
    <Image src="/logo-horizontal.png" alt="Atena" width={589} height={200} priority={prioridade} className={className} />
  );
}
