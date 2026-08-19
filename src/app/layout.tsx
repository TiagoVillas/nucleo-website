import type { Metadata } from "next";
import { Inter, Poppins } from "next/font/google";
import "./globals.css";
import ConditionalHeader from "@/components/layout/ConditionalHeader";
import ConditionalFooter from "@/components/layout/ConditionalFooter";
import ConditionalWhatsApp from "@/components/layout/ConditionalWhatsApp";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";

const SUPABASE_ORIGIN = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').origin
  } catch {
    return null
  }
})()

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

// Domínio público real do site. O padrão é o domínio LIVE (.com); pode ser
// sobrescrito por NEXT_PUBLIC_SITE_URL no Vercel. NUNCA usar .com.br aqui — esse
// domínio não está conectado e quebra canonical/OpenGraph/sitemap no Google.
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.nucleocultural.com'
const SITE_NAME = 'Núcleo Cultural'
const SITE_DESCRIPTION =
  'Desenvolvimento, execução e gestão de projetos culturais e sociais em todo o Brasil.'
const GOOGLE_SITE_VERIFICATION = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION

const ORGANIZATION_JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: SITE_NAME,
  url: SITE_URL,
  logo: `${SITE_URL}/nucleo_logo.webp`,
  description: SITE_DESCRIPTION,
  email: 'contato@nucleocultural.com',
  areaServed: 'BR',
  // Privacidade: o LinkedIn PESSOAL foi removido daqui de propósito (2026-08-19).
  // `sameAs` é invisível pro visitante — ele só alimenta o grafo de entidades do
  // Google, ligando a organização a uma pessoa física de forma legível por máquina.
  // O link clicável continua no rodapé. Se um dia existir uma *página de empresa*
  // no LinkedIn, é ela que entra aqui. Ver docs/security-audit-2026-06.md.
  sameAs: [
    'https://www.instagram.com/nucleocultural_',
  ],
}

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_NAME,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  alternates: {
    canonical: '/',
  },
  ...(GOOGLE_SITE_VERIFICATION
    ? { verification: { google: GOOGLE_SITE_VERIFICATION } }
    : {}),
  keywords: [
    'projetos culturais',
    'projetos sociais',
    'lei de incentivo',
    'núcleo cultural',
    'patrocínio cultural',
    'rouanet',
  ],
  authors: [{ name: SITE_NAME }],
  openGraph: {
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    siteName: SITE_NAME,
    locale: 'pt_BR',
    type: 'website',
    images: [{ url: '/webshare.png', width: 1200, height: 630, alt: SITE_NAME }],
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    images: ['/webshare.png'],
  },
  icons: {
    icon: '/icon.png',
    shortcut: '/favicon.png',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <head>
        {SUPABASE_ORIGIN && (
          <>
            <link rel="preconnect" href={SUPABASE_ORIGIN} crossOrigin="anonymous" />
            <link rel="dns-prefetch" href={SUPABASE_ORIGIN} />
          </>
        )}
      </head>
      <body
        className={`${inter.variable} ${poppins.variable} antialiased`}
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(ORGANIZATION_JSON_LD) }}
        />
        <ConditionalHeader />
        <main>{children}</main>
        <ConditionalFooter />
        <ConditionalWhatsApp />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
