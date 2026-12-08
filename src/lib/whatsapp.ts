// A mensagem leva só o primeiro nome da criança e o endereço do site: nada de
// dado de saúde ou resultado de sessão passa pelo WhatsApp.
export function linkAvisoWhatsApp(primeiroNome: string, siteUrl: string): string {
  const texto = `Olá! O registro mais recente de ${primeiroNome} já está disponível no Atena: ${siteUrl}`;
  return `https://wa.me/?text=${encodeURIComponent(texto)}`;
}
