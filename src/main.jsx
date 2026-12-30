import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'

const root = document.getElementById('root')
const app = (
  <React.StrictMode>
    <App />
  </React.StrictMode>
)

// The production build ships each page with its content already in the HTML
// (scripts/postbuild-seo.mjs). Attach to it when it belongs to this URL; otherwise (dev
// server, 404 page) render from scratch.
const currentPath = window.location.pathname.replace(/\/+$/, '') || '/'
if (root.dataset.prerendered === currentPath) {
  ReactDOM.hydrateRoot(root, app)
} else {
  ReactDOM.createRoot(root).render(app)
}
