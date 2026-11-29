import { Award, Scissors } from 'lucide-react'
import { MASTERS } from '../data/data'
import SectionTitle from './SectionTitle'

const years = (n) => (n % 10 === 1 && n !== 11 ? 'год' : n % 10 >= 2 && n % 10 <= 4 && (n < 10 || n > 20) ? 'года' : 'лет')

export default function Masters({ onBook }) {
  return (
    <section id="masters" className="border-y border-line bg-[#0E0E0F]">
      <div className="section">
        <SectionTitle eyebrow="Команда" title="Наши мастера" subtitle="Каждый барбер проходит внутреннюю аттестацию и постоянно учится на международных семинарах." />

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {MASTERS.map((m) => (
            <article key={m.name} className="group overflow-hidden rounded-2xl border border-line bg-card transition-all duration-300 hover:-translate-y-1 hover:border-accent/60">
              <div className="relative aspect-[4/5] overflow-hidden bg-line">
                <img src={m.img} alt={m.name} loading="lazy" className="h-full w-full object-cover grayscale transition-all duration-700 group-hover:scale-105 group-hover:grayscale-0" />
                <div className="absolute inset-0 bg-gradient-to-t from-card via-transparent to-transparent" />
                <span className={`absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wider ${
                  m.grade === 'Топ-барбер' ? 'bg-accent text-white' : 'border border-line bg-base/80 text-zinc-300 backdrop-blur'
                }`}>
                  <Award className="h-3.5 w-3.5" /> {m.grade}
                </span>
              </div>
              <div className="p-5">
                <h3 className="font-display text-2xl font-semibold uppercase text-white">{m.name}</h3>
                <p className="mt-1 text-sm text-accent">Стаж {m.experience} {years(m.experience)}</p>
                <p className="mt-3 flex items-start gap-2 text-sm text-muted">
                  <Scissors className="mt-0.5 h-4 w-4 shrink-0" /> {m.spec}
                </p>
                <button onClick={() => onBook({ master: m.name })} className="btn-ghost mt-5 w-full !py-2.5 text-xs">
                  Записаться к мастеру
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
