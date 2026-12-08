import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });

// Endereço usado para montar o link absoluto da imagem de prévia (WhatsApp,
// etc.). Se um dia o site ganhar domínio próprio, defina NEXT_PUBLIC_SITE_URL.
const URL_DO_SITE =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.NODE_ENV === "production" ? "https://atena-ashy.vercel.app" : "http://localhost:3000");

const TITULO = "Atena — acompanhe a terapia ABA do seu filho";
const DESCRICAO =
  "Portal para famílias acompanharem o progresso da criança na terapia ABA: objetivos, sessões, tarefas para casa e conversa com a equipe.";

// A prévia é igual para todos os links (inclusive convites): só logo e texto
// genérico, nunca o nome da criança.
export const metadata: Metadata = {
  metadataBase: new URL(URL_DO_SITE),
  title: TITULO,
  description: DESCRICAO,
  applicationName: "Atena",
  openGraph: {
    type: "website",
    siteName: "Atena",
    locale: "pt_BR",
    title: TITULO,
    description: DESCRICAO,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={geist.variable}>
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
