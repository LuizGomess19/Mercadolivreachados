import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://www.achadosmercado.com'),
  title: 'Achados Mercado • Curadoria de Ofertas e Achadinhos',
  description:
    'Curadoria independente de ofertas de moda, decoração e tecnologia com links diretos para grandes lojas parceiras.',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    url: 'https://www.achadosmercado.com',
    siteName: 'Achados Mercado',
    title: 'Achados Mercado • Curadoria de Ofertas e Achadinhos',
    description:
      'Os melhores achadinhos de moda, decoração e tecnologia selecionados todos os dias.',
  },
  robots: {
    index: true,
    follow: true,
  },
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

