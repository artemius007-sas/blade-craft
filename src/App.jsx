import { useCallback, useEffect, useState } from 'react'
import Header from './components/Header'
import Hero from './components/Hero'
import Services from './components/Services'
import Masters from './components/Masters'
import Gallery from './components/Gallery'
import Contacts from './components/Contacts'
import BookingModal from './components/BookingModal'
import AdminPanel from './components/AdminPanel'
import { SHOP, subscribeCatalog } from './data'

export default function App() {
  const [modal, setModal] = useState({ open: false, preset: null })
  const [adminOpen, setAdminOpen] = useState(false)
  const [catalogVersion, setCatalogVersion] = useState(0)

  const book = useCallback((preset = null) => setModal({ open: true, preset }), [])
  const close = useCallback(() => setModal((m) => ({ ...m, open: false })), [])
  const closeAdmin = useCallback(() => setAdminOpen(false), [])

  // Админка изменила услуги/мастеров — перерисовываем секции сайта, чтобы они взяли новые данные
  useEffect(() => subscribeCatalog(() => setCatalogVersion((v) => v + 1)), [])

  return (
    <>
      <Header onBook={book} />
      <main key={catalogVersion}>
        <Hero onBook={book} />
        <Services onBook={book} />
        <Masters onBook={book} />
        <Gallery />
        <Contacts onBook={book} />
      </main>

      <footer className="border-t border-line bg-[#121212] px-6 py-6 text-center text-xs text-zinc-500">
        <span>
          © {new Date().getFullYear()} {SHOP.name}
        </span>
        <span className="mx-3" aria-hidden="true">
          ·
        </span>
        <button
          type="button"
          onClick={() => setAdminOpen(true)}
          className="underline-offset-2 transition hover:text-accent hover:underline"
        >
          Админ-панель
        </button>
      </footer>

      <BookingModal open={modal.open} preset={modal.preset} onClose={close} />
      <AdminPanel open={adminOpen} onClose={closeAdmin} />
    </>
  )
}
