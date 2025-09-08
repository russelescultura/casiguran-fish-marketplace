import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { Providers } from '@/components/providers'
import { Toaster } from 'react-hot-toast'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Casiguran Fish Marketplace',
  description: 'Connect fish suppliers and buyers in Casiguran, Sorsogon with real-time marketplace featuring interactive maps, live inventory, and direct communication.',
  keywords: [
    'fish marketplace',
    'Casiguran',
    'Sorsogon',
    'seafood',
    'suppliers',
    'buyers',
    'fresh fish',
    'bangus',
    'tilapia',
    'galunggong'
  ],
  authors: [{ name: 'Casiguran Fish Marketplace' }],
  creator: 'Casiguran Fish Marketplace',
  publisher: 'Casiguran Fish Marketplace',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL(process.env.APP_URL || 'http://localhost:3000'),
  openGraph: {
    title: 'Casiguran Fish Marketplace',
    description: 'Fresh fish marketplace connecting suppliers and buyers in Casiguran, Sorsogon',
    url: '/',
    siteName: 'Casiguran Fish Marketplace',
    images: [
      {
        url: '/images/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Casiguran Fish Marketplace',
      },
    ],
    locale: 'en_PH',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Casiguran Fish Marketplace',
    description: 'Fresh fish marketplace connecting suppliers and buyers in Casiguran, Sorsogon',
    images: ['/images/og-image.jpg'],
  },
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
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/favicon.ico" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#0ea5e9" />
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
      </head>
      <body className={inter.className}>
        <Providers>
          {children}
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: '#363636',
                color: '#fff',
              },
              success: {
                style: {
                  background: '#10b981',
                },
              },
              error: {
                style: {
                  background: '#ef4444',
                },
              },
            }}
          />
        </Providers>
      </body>
    </html>
  )
}
