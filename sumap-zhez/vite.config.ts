import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  // Относительные пути: сборку можно положить в любую папку на хостинге.
  base: './',
  plugins: [react(), tailwindcss()],
})
