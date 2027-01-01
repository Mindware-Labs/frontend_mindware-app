import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  // Sin la dirección del servidor, la web publicada no funcionaría: mejor que falle al publicar.
  const { VERCEL, VITE_API_URL = '' } = loadEnv(mode, '.', '')
  if (VERCEL && !/^https:\/\/[^/]+$/.test(VITE_API_URL)) {
    throw new Error('Falta VITE_API_URL en Vercel: la dirección del servidor, con https:// y sin / al final.')
  }
  return {
    // Nombres que no dependen del contenido: al cambiar un estilo, la página abierta no lo pierde.
    css: { modules: { generateScopedName: '[name]_[local]_[hash:base64:5]' } },
    // El compilador de React, en Rust: evita pintar otra vez lo que no cambió, sin escribir useMemo ni useCallback.
    plugins: [react({ compiler: true })],
    server: {
      port: 3000,
      strictPort: true,
      proxy: { '/api': 'http://127.0.0.1:8080' },
    },
  }
})
