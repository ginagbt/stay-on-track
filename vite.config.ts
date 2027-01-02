import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// Verbietet der fertigen App jede Verbindung zu fremden Servern.
const csp =
  "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; " +
  "connect-src 'self'; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'"

export default defineConfig({
  base: './', // relative Pfade, damit die App unter jeder GitHub-Pages-Adresse läuft
  // Zusatzteile von jsPDF (HTML und SVG in PDF umwandeln), die die App nie aufruft
  build: { rolldownOptions: { external: ['html2canvas', 'dompurify', 'canvg'] } },
  plugins: [
    react(),
    {
      name: 'csp',
      apply: 'build',
      transformIndexHtml: () => [
        { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: csp }, injectTo: 'head-prepend' },
      ],
    },
    VitePWA({
      // Wann die App neue Fassungen übernimmt, steht in aktualisierung.ts
      registerType: 'prompt',
      injectRegister: null,
      includeAssets: ['logo-180.png', 'logo.svg', 'startbild.svg'],
      manifest: {
        name: 'Stay on Track',
        short_name: 'Stay on Track',
        description: 'Forschungsprototyp: Beschwerden in der GLP-1-Therapie eintragen und einordnen.',
        lang: 'de',
        start_url: './',
        scope: './',
        display: 'standalone',
        // Wie der Hintergrund der App, damit die Leisten des Handys unauffällig bleiben. Das türkise Startbild steht in index.html.
        background_color: '#F5F8FA',
        theme_color: '#F5F8FA',
        icons: [
          { src: 'logo-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'logo-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'logo-maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
          { src: 'logo-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
