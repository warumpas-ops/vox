import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Vox — Hear any word in real YouTube videos',
  description: 'Search a word or phrase and instantly watch YouTube clips where native speakers use it in context.',
}

const themeInitScript = `
  (function() {
    try {
      var t = localStorage.getItem('vox-theme');
      if (t === 'dark' || (!t && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
        document.documentElement.setAttribute('data-theme', 'dark');
      }
    } catch (e) {}
  })();
`

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body suppressHydrationWarning className="min-h-screen">
        {children}
      </body>
    </html>
  )
}
