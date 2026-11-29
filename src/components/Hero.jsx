import { Star, MapPin, ChevronDown, Clock } from 'lucide-react'
import { HERO_IMG, SHOP } from '../data/data'

export default function Hero({ onBook }) {
  return (
    <section id="home" className="relative flex min-h-screen items-end overflow-hidden pt-24 sm:items-center">
      <img src={HERO_IMG} alt="" className="absolute inset-0 h-full w-full scale-105 object-cover opacity-40" />
      <div className="absolute inset-0 bg-gradient-to-t from-base via-base/70 to-base/30" />
      <div className="absolute inset-0 bg-gradient-to-r from-base via-base/60 to-transparent" />

      <div className="relative mx-auto w-full max-w-6xl px-5 pb-16 sm:pb-0">
        <div className="animate-fadeUp">
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-line bg-card/70 px-4 py-1.5 text-xs uppercase tracking-[0.25em] text-accent backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" /> Барбершоп · Москва · с 2016
          </p>
          <h1 className="font-display text-[3.4rem] font-bold uppercase leading-[0.95] text-white sm:text-8xl lg:text-[9rem]">
            Острый стиль.
            <br />
            <span className="text-accent">Чистое</span> ремесло.
          </h1>
          <p className="mt-7 max-w-xl text-base text-zinc-300 sm:text-xl">
            Мужские стрижки, королевское бритьё и уход за бородой в атмосфере индустриального лофта. Без спешки, без компромиссов.
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <button onClick={() => onBook()} className="btn-accent !px-9 !py-4 text-base">Записаться</button>
            <a
              href="#services"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-[#D97706] px-9 py-4 text-[1rem] font-semibold uppercase tracking-wider !text-[#D97706]
              transition-all duration-300 hover:-translate-y-0.5 hover:bg-amber-500/10 hover:shadow-[0_0_20px_rgba(217,119,6,0.35)] active:translate-y-0"
            >
              Услуги и цены
            </a>
          </div>
        </div>

        <div className="mt-14 grid max-w-3xl grid-cols-1 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-3">
          <InfoCell icon={<Star className="h-5 w-5 fill-accent text-accent" />} title={`${SHOP.rating} / 5`} text={`${SHOP.reviews.toLocaleString('ru-RU')} отзывов`} />
          <InfoCell icon={<MapPin className="h-5 w-5 text-accent" />} title={SHOP.city} text={SHOP.address} />
          <InfoCell icon={<Clock className="h-5 w-5 text-accent" />} title="Ежедневно" text="10:00 — 22:00" />
        </div>
      </div>

      <a href="#services" aria-label="Вниз" className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 text-muted transition-colors hover:text-accent sm:block">
        <ChevronDown className="h-6 w-6 animate-bounce" />
      </a>
    </section>
  )
}

function InfoCell({ icon, title, text }) {
  return (
    <div className="flex items-center gap-4 bg-card/90 p-5 backdrop-blur transition-colors hover:bg-[#232326]">
      {icon}
      <div>
        <p className="font-display text-lg font-semibold uppercase leading-tight text-white">{title}</p>
        <p className="text-sm text-muted">{text}</p>
      </div>
    </div>
  )
}
