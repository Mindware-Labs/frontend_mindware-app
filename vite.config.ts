import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  // Nombres que no dependen del contenido: al cambiar un estilo, la página abierta no lo pierde.
  css: { modules: { generateScopedName: '[name]_[local]_[hash:base64:5]' } },
  plugins: [react()],
  server: {
    port: 3000,
    strictPort: true,
    proxy: { '/api': 'http://127.0.0.1:8080' },
  },
})
