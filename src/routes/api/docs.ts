import { requestContextMiddleware } from '@/server/middleware/request-context'
import { createFileRoute } from '@tanstack/react-router'

const SCALAR_DOCS_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>TaskFlow API — Interactive Reference</title>
    <link rel="preload" href="/fonts/AnthropicSerif_Roman_Web-s.p.0twp0vwi-lncj.woff2" as="font" type="font/woff2" crossorigin="anonymous" />
    <link rel="preload" href="/fonts/AnthropicSans_Roman_Web-s.p.1e3n6bt4oqimz.woff2" as="font" type="font/woff2" crossorigin="anonymous" />
    <link rel="preload" href="/fonts/AnthropicMono_Roman_Web-s.p.16xhthj2n-pap.woff2" as="font" type="font/woff2" crossorigin="anonymous" />
    <style>
      @font-face {
        font-family: "Anthropic Serif";
        src: url("/fonts/AnthropicSerif_Roman_Web-s.p.0twp0vwi-lncj.woff2") format("woff2");
        font-weight: 300 800;
        font-style: normal;
        font-display: swap;
      }
      @font-face {
        font-family: "Anthropic Sans";
        src: url("/fonts/AnthropicSans_Roman_Web-s.p.1e3n6bt4oqimz.woff2") format("woff2");
        font-weight: 300 800;
        font-style: normal;
        font-display: swap;
      }
      @font-face {
        font-family: "Anthropic Mono";
        src: url("/fonts/AnthropicMono_Roman_Web-s.p.16xhthj2n-pap.woff2") format("woff2");
        font-weight: 300 800;
        font-style: normal;
        font-display: swap;
      }

      :root,
      .light-mode {
        --scalar-background-1: #faf9f5;
        --scalar-background-2: #f0eee6;
        --scalar-background-3: #e8e6dc;
        --scalar-background-accent: #e3dacc;
        --scalar-color-1: #141413;
        --scalar-color-2: #5e5d59;
        --scalar-color-3: #73726c;
        --scalar-color-accent: #b85635;
        --scalar-border-color: #e8e6dc;
        --scalar-font: "Anthropic Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        --scalar-font-code: "Anthropic Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        --scalar-radius: 10px;
        --scalar-radius-lg: 16px;
        --scalar-radius-xl: 24px;
      }

      .dark-mode {
        --scalar-background-1: #141413;
        --scalar-background-2: #1c1c1a;
        --scalar-background-3: #262624;
        --scalar-background-accent: #23211e;
        --scalar-color-1: #faf9f5;
        --scalar-color-2: #b0aea5;
        --scalar-color-3: #8c8a82;
        --scalar-color-accent: #d97757;
        --scalar-border-color: #30302e;
      }

      body {
        margin: 0;
        background-color: #faf9f5;
        color: #141413;
        font-family: "Anthropic Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        font-optical-sizing: auto;
      }

      .tf-docs-banner {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 14px 28px;
        background: #faf9f5;
        border-bottom: 1px solid #e8e6dc;
        font-size: 14px;
      }

      .tf-docs-banner a {
        color: #141413;
        text-decoration: none;
        font-weight: 500;
      }

      .tf-docs-banner .tf-brand {
        font-family: "Anthropic Serif", Georgia, serif;
        font-size: 20px;
        font-weight: 500;
        letter-spacing: -0.02em;
      }

      .tf-docs-banner .tf-pill {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 6px 14px;
        border-radius: 9999px;
        border: 1px solid #d1cfc5;
        color: #141413;
        font-size: 13px;
      }

      .tf-docs-banner .tf-pill:hover {
        background: #f0eee6;
      }

      .scalar-app h1,
      .section-header-label {
        font-family: "Anthropic Serif", Georgia, serif !important;
        font-weight: 400 !important;
        letter-spacing: -0.02em !important;
      }
    </style>
  </head>
  <body>
    <header class="tf-docs-banner">
      <a class="tf-brand" href="/">TaskFlow API Reference</a>
      <div style="display:flex; gap:10px; align-items:center;">
        <a class="tf-pill" href="/api/openapi.json" target="_blank" rel="noreferrer">OpenAPI 3.1 JSON</a>
        <a class="tf-pill" href="/">Back to Portal</a>
      </div>
    </header>
    <script
      id="api-reference"
      data-url="/api/openapi.json"
      data-configuration='{"theme":"none","layout":"modern","defaultHttpClient":{"targetKey":"shell","clientKey":"curl"},"hideDarkModeToggle":false}'
    ></script>
    <script src="https://cdn.jsdelivr.net/npm/@scalar/api-reference"></script>
  </body>
</html>`

export const Route = createFileRoute('/api/docs')({
  server: {
    middleware: [requestContextMiddleware],
    handlers: {
      GET: async ({ context }) => {
        return new Response(SCALAR_DOCS_HTML, {
          status: 200,
          headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'X-Request-Id': context.requestId,
          },
        })
      },
    },
  },
})
