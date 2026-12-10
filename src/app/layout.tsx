import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Concursa Pessoal — Plataforma de Estudos para Concursos",
  description:
    "Plataforma pessoal de concursos com Pomodoro, Edital Verticalizado com PDF e 6 editais prontos, Resumos, Flashcards SM-2, Simulados Cebraspe/FGV, Tutor IA 24h e Desempenho.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen bg-slate-50 font-sans text-slate-900">
        {children}
      </body>
    </html>
  );
}
