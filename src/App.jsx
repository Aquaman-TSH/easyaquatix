import { BrowserRouter } from 'react-router-dom'
import { CartProvider } from './context/CartContext.jsx'
import AppRoutes from './routes.jsx'
import Header from './components/layout/Header.jsx'
import Footer from './components/layout/Footer.jsx'
import ScrollToTop from './components/layout/ScrollToTop.jsx'

// Everything inside the router. Shared with src/entry-server.jsx, which renders the same
// tree to HTML at build time, so the two must stay identical.
export function AppLayout() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        <AppRoutes />
      </main>
      <Footer />
    </div>
  )
}

export default function App() {
  return (
    <CartProvider>
      <BrowserRouter>
        <ScrollToTop />
        <AppLayout />
      </BrowserRouter>
    </CartProvider>
  )
}
