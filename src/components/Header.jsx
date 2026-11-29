import { useEffect, useState } from 'react'
import { Menu, X, Scissors } from 'lucide-react'
import { NAV, SHOP } from '../data/data'

export default function Header({ onBook }) {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [active, setActive] = useState('home')

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // scroll-spy
  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: '-45% 0px -50% 0px' }
    )
    NAV.forEach(({ id }) => {
      const el = document.getElementById(id)
      el && obs.observe(el)
    })
    return () => obs.disconnect()
  }, [])

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  const go = (id) => {
    setOpen(false)
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ${
        scrolled || open ? 'border-b border-line bg-base/90 backdrop-blur-xl' : 'border-b border-transparent'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:h-20">
        <button onClick={() => go('home')} className="group flex items-center gap-2.5" aria-label="На главную">
          <Scissors className="h-5 w-5 text-accent transition-transform duration-500 group-hover:rotate-[-30deg]" />
          <span className="font-display text-xl font-bold uppercase tracking-wider text-white">
            Blade <span className="text-accent">&</span> Craft
          </span>
        </button>

        <nav className="hidden items-center gap-8 lg:flex">
          {NAV.map(({ id, label }) => (
            <button
              key={id}
              onClick={() => go(id)}
              className={`relative text-sm font-medium transition-colors hover:text-white ${
                active === id ? 'text-white' : 'text-muted'
              } after:absolute after:-bottom-1.5 after:left-0 after:h-px after:bg-accent after:transition-all after:duration-300 ${
                active === id ? 'after:w-full' : 'after:w-0 hover:after:w-full'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <button onClick={() => onBook()} className="btn-accent hidden !px-5 !py-2.5 sm:inline-flex">
            Записаться онлайн
          </button>
          <button
            onClick={() => setOpen((v) => !v)}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-line text-white transition-colors hover:border-accent lg:hidden"
            aria-label={open ? 'Закрыть меню' : 'Открыть меню'}
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      <div
        className={`overflow-hidden transition-[max-height] duration-500 lg:hidden ${open ? 'max-h-[34rem]' : 'max-h-0'}`}
      >
        <div className="flex h-[calc(100vh-4rem)] flex-col gap-1 px-5 pb-8 pt-4">
          {NAV.map(({ id, label }) => (
            <button
              key={id}
              onClick={() => go(id)}
              className={`border-b border-line py-4 text-left font-display text-2xl uppercase tracking-wide ${
                active === id ? 'text-accent' : 'text-white'
              }`}
            >
              {label}
            </button>
          ))}
          <button onClick={() => { setOpen(false); onBook() }} className="btn-accent mt-6 w-full">
            Записаться онлайн
          </button>
          <p className="mt-auto text-center text-sm text-muted">{SHOP.phone}</p>
        </div>
      </div>
    </header>
  )
}
