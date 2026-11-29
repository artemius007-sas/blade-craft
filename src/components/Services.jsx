import { useState } from 'react'
import { Clock } from 'lucide-react'
import { SERVICES } from '../data/data'
import SectionTitle from './SectionTitle'

const fmt = (n) => n.toLocaleString('ru-RU')

export default function Services({ onBook }) {
  const [tab, setTab] = useState(0)
  const current = SERVICES[tab]

  return (
    <section id="services" className="section">
      <SectionTitle
        eyebrow="Прайс"
        title="Услуги и цены"
        subtitle="Прозрачные цены без скрытых доплат. Окончательная стоимость — после консультации с мастером."
      />

      <div className="mb-8 flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none]">
        {SERVICES.map((c, i) => (
          <button
            key={c.category}
            onClick={() => setTab(i)}
            className={`shrink-0 rounded-full border px-6 py-2.5 text-sm font-semibold uppercase tracking-wider transition-all duration-300 ${
              tab === i ? 'border-accent bg-accent text-white' : 'border-line text-muted hover:border-accent hover:text-white'
            }`}
          >
            {c.category}
          </button>
        ))}
      </div>

      <div key={current.category} className="grid animate-pop gap-4 md:grid-cols-2">
        {current.items.map((s) => (
          <article
            key={s.name}
            className="group flex flex-col justify-between gap-6 rounded-2xl border border-line bg-card p-6 transition-all duration-300 hover:-translate-y-1 hover:border-accent/60"
          >
            <div>
              <div className="flex items-start justify-between gap-4">
                <h3 className="font-display text-2xl font-semibold uppercase text-white">{s.name}</h3>
                <span className="whitespace-nowrap font-display text-2xl font-bold text-accent">{fmt(s.price)} ₽</span>
              </div>
              <p className="mt-3 text-muted">{s.desc}</p>
            </div>
            <div className="flex items-center justify-between border-t border-line pt-4">
              <span className="inline-flex items-center gap-2 text-sm text-zinc-400">
                <Clock className="h-4 w-4" /> {s.duration} мин
              </span>
              <button
                onClick={() => onBook({ service: s.name })}
                className="text-sm font-semibold uppercase tracking-wider text-white opacity-70 transition-all group-hover:text-accent group-hover:opacity-100"
              >
                Выбрать →
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
