import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  define: {
    // Some libraries check for process.env.NODE_ENV
    'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV || 'development')
  },
  resolve: {
    alias: {
      // Direct alias to the minified UMD or similar if ESM is failing
      'prop-types': 'prop-types/prop-types.js',
    }
  },
  optimizeDeps: {
    include: [
      'react-is',
      'prop-types',
      'react-simple-maps',
      'axios',
      'framer-motion',
      'lucide-react'
    ],
  },
  build: {
    commonjsOptions: {
      include: [/node_modules/],
      transformMixedEsModules: true,
    }
  }
})
