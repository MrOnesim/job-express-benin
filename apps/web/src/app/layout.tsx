import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { Providers } from './providers'
import { Toaster } from 'sonner'

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
})

export const metadata: Metadata = {
  title: {
    default: 'Job Express Bénin - Trouvez votre emploi idéal',
    template: '%s | Job Express Bénin',
  },
  description: 'La plateforme de référence pour l\'emploi au Bénin. Trouvez des offres d\'emploi, postulez facilement et gérez votre carrière.',
  keywords: ['emploi', 'Bénin', 'Cotonou', 'Porto-Novo', 'recrutement', 'offres d\'emploi', 'carrière', 'stage', 'freelance'],
  authors: [{ name: 'Job Express Bénin' }],
  creator: 'Job Express Bénin',
  publisher: 'Job Express Bénin',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'fr_BJ',
    url: 'https://jobexpress.bj',
    title: 'Job Express Bénin - Trouvez votre emploi idéal',
    description: 'La plateforme de référence pour l\'emploi au Bénin.',
    siteName: 'Job Express Bénin',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Job Express Bénin',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Job Express Bénin',
    description: 'La plateforme de référence pour l\'emploi au Bénin.',
    images: ['/og-image.png'],
  },
  verification: {
    google: 'google-site-verification-code',
  },
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0f172a' },
  ],
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/manifest.json" />
      </head>
      <body className={`${inter.variable} font-sans antialiased`}>
        <Providers>
          {children}
          <Toaster
            position="top-right"
            toastOptions={{
              classNames: {
                toast: 'bg-background text-foreground border',
                description: 'text-muted-foreground',
                actionButton: 'bg-primary text-primary-foreground',
              },
            }}
          />
        </Providers>
      </body>
    </html>
  )
}