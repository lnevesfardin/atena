import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });

export const metadata: Metadata = {
  title: "Atena — acompanhe a terapia ABA do seu filho",
  description:
    "Portal para famílias acompanharem o progresso da criança na terapia ABA: objetivos, sessões, tarefas para casa e conversa com a equipe.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={geist.variable}>
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
