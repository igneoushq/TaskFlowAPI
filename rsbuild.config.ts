import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from '@rsbuild/core'
import { pluginReact } from '@rsbuild/plugin-react'
import { tanstackStart } from '@tanstack/react-start/plugin/rsbuild'
import { nitro } from 'nitro/rsbuild'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  server: {
    port: Number(process.env.PORT || 3000),
    headers: {
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'no-referrer',
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  tools: {
    cssLoader: {
      url: {
        filter: (url) => !url.startsWith('/fonts/'),
      },
    },
    rspack: {
      ignoreWarnings: [/Can't resolve '@opentelemetry\/api'/],
    },
  },
  plugins: [
    pluginReact(),
    tanstackStart({
      rsbuild: {
        installDevServerMiddleware: false,
      },
    }),
    nitro(),
  ],
})
