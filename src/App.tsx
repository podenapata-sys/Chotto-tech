import { Route, Routes } from 'react-router'
import { Layout } from './components/Layout'
import { CartProvider } from './context/cart'
import { I18nProvider } from './context/i18n'
import { CartPage } from './pages/CartPage'
import { CategoryPage } from './pages/CategoryPage'
import { Contact } from './pages/Contact'
import { Home } from './pages/Home'
import { NotFound } from './pages/NotFound'
import { ProductPage } from './pages/ProductPage'

export function App() {
  return (
    <I18nProvider>
      <CartProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="category/:slug" element={<CategoryPage />} />
            <Route path="product/:slug" element={<ProductPage />} />
            <Route path="cart" element={<CartPage />} />
            <Route path="contact" element={<Contact />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </CartProvider>
    </I18nProvider>
  )
}
