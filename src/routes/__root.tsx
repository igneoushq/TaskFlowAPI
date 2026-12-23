import { HeadContent, Outlet, Scripts, createRootRoute } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import '@/styles/fonts.css'
import '@/styles/tokens.css'
import '@/styles/portal.css'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'TaskFlow API — Multi-Tenant Project & Task REST Service' },
      {
        name: 'description',
        content:
          'API-First REST service built with TanStack Start Server Routes, Rsbuild, pnpm, Drizzle ORM, PostgreSQL, Zod, and Better Auth.',
      },
    ],
    links: [
      {
        rel: 'preload',
        href: '/fonts/AnthropicSerif_Roman_Web-s.p.0twp0vwi-lncj.woff2',
        as: 'font',
        type: 'font/woff2',
        crossOrigin: 'anonymous',
      },
      {
        rel: 'preload',
        href: '/fonts/AnthropicSans_Roman_Web-s.p.1e3n6bt4oqimz.woff2',
        as: 'font',
        type: 'font/woff2',
        crossOrigin: 'anonymous',
      },
      {
        rel: 'preload',
        href: '/fonts/AnthropicMono_Roman_Web-s.p.16xhthj2n-pap.woff2',
        as: 'font',
        type: 'font/woff2',
        crossOrigin: 'anonymous',
      },
    ],
  }),
  component: RootComponent,
})

function RootComponent() {
  return (
    <RootDocument>
      <Outlet />
    </RootDocument>
  )
}

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  )
}
