import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Vitrine Achados • Curadoria de Ofertas e Achadinhos',
  description:
    'Curadoria independente de ofertas de moda, decoração e tecnologia com links diretos para grandes lojas parceiras.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <body className="antialiased bg-gray-100 text-gray-900">
        {children}
      </body>
    </html>
  );
}

