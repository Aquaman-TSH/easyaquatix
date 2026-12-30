// Build-time only: turns one route into HTML for scripts/postbuild-seo.mjs, so crawlers and
// link previews that do not run JavaScript still get the page's real text.
import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import { CartProvider } from './context/CartContext.jsx'
import { AppLayout } from './App.jsx'

export function render(path) {
  const html = renderToString(
    <StrictMode>
      <CartProvider>
        <StaticRouter location={path}>
          <AppLayout />
        </StaticRouter>
      </CartProvider>
    </StrictMode>
  )
  // React puts <link rel="preload"> hints for images first. The images are right there in
  // the HTML, so the hints add weight and nothing else.
  return html.replace(/^(?:<link rel="preload"[^>]*>)+/, '')
}
