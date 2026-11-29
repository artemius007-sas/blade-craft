import { useCallback, useEffect, useState } from 'react'
import { X, ChevronLeft, ChevronRight, Expand } from 'lucide-react'
import { GALLERY } from '../data/data'
import SectionTitle from './SectionTitle'

export default function Gallery() {
  const [idx, setIdx] = useState(null)
  const close = () => setIdx(null)
  const next = useCallback(() => setIdx((i) => (i + 1) % GALLERY.length), [])
  const prev = useCallback(() => setIdx((i) => (i - 1 + GALLERY.length) % GALLERY.length), [])

  useEffect(() => {
    if (idx === null) return
    const onKey = (e) => {
      if (e.key === 'Escape') close()
      if (e.key === 'ArrowRight') next()
      if (e.key === 'ArrowLeft') prev()
    }
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
    }
  }, [idx, next, prev])

  return (
    <section id="gallery" className="section">
      <SectionTitle eyebrow="Портфолио" title="Галерея работ" subtitle="Реальные работы наших мастеров. Нажмите на фото, чтобы рассмотреть детали." />

      <div className="grid auto-rows-[160px] grid-cols-2 gap-3 sm:auto-rows-[220px] sm:gap-4 md:grid-cols-4">
        {GALLERY.map((g, i) => (
          <button
            key={g.id}
            onClick={() => setIdx(i)}
            className={`group relative overflow-hidden rounded-xl border border-line bg-card ${g.tall ? 'row-span-2' : ''}`}
            aria-label={`Открыть: ${g.alt}`}
          >
            <img src={g.src} alt={g.alt} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" />
            <div className="absolute inset-0 flex items-center justify-center bg-base/50 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accent text-white"><Expand size={20} /></span>
            </div>
          </button>
        ))}
      </div>

      {idx !== null && (
        <div className="fixed inset-0 z-50 flex animate-pop items-center justify-center bg-black/95 p-4" onClick={close} role="dialog" aria-modal="true">
          <button onClick={close} className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full border border-line bg-card text-white transition-colors hover:border-accent" aria-label="Закрыть">
            <X size={20} />
          </button>
          <button onClick={(e) => { e.stopPropagation(); prev() }} className="absolute left-2 flex h-11 w-11 items-center justify-center rounded-full border border-line bg-card text-white transition-colors hover:border-accent sm:left-6" aria-label="Назад">
            <ChevronLeft />
          </button>
          <figure className="max-h-full max-w-5xl" onClick={(e) => e.stopPropagation()}>
            <img src={GALLERY[idx].src} alt={GALLERY[idx].alt} className="max-h-[80vh] rounded-xl object-contain" />
            <figcaption className="mt-3 text-center text-sm text-muted">{GALLERY[idx].alt} · {idx + 1} / {GALLERY.length}</figcaption>
          </figure>
          <button onClick={(e) => { e.stopPropagation(); next() }} className="absolute right-2 flex h-11 w-11 items-center justify-center rounded-full border border-line bg-card text-white transition-colors hover:border-accent sm:right-6" aria-label="Вперёд">
            <ChevronRight />
          </button>
        </div>
      )}
    </section>
  )
}
