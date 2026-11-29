import { MapPin, Phone, Clock, Instagram, Send, MessageCircle, Navigation } from 'lucide-react'
import { SHOP } from '../data/data'
import SectionTitle from './SectionTitle'

export default function Contacts({ onBook }) {
  const socials = [
    { icon: Instagram, label: 'Instagram', href: SHOP.socials.instagram },
    { icon: Send, label: 'Telegram', href: SHOP.socials.telegram },
    { icon: MessageCircle, label: 'WhatsApp', href: SHOP.socials.whatsapp },
  ]

  return (
    <section id="contacts" className="border-t border-line bg-[#0E0E0F]">
      <div className="section">
        <SectionTitle eyebrow="Как нас найти" title="Контакты" />

        <div className="grid gap-5 lg:grid-cols-5">
          <div className="space-y-4 lg:col-span-2">
            <Card icon={MapPin} title="Адрес">
              {SHOP.city}, {SHOP.address}
            </Card>
            <Card icon={Phone} title="Телефон">
              <a href={`tel:${SHOP.phone.replace(/[^+\d]/g, '')}`} className="transition-colors hover:text-accent">{SHOP.phone}</a>
            </Card>
            <Card icon={Clock} title="Часы работы">
              <ul className="space-y-1">
                {SHOP.hours.map((h) => (
                  <li key={h.days} className="flex justify-between gap-6">
                    <span className="text-muted">{h.days}</span><span>{h.time}</span>
                  </li>
                ))}
              </ul>
            </Card>

            <div className="flex flex-wrap gap-3 pt-2">
              {socials.map(({ icon: Icon, label, href }) => (
                <a key={label} href={href} aria-label={label} className="flex h-12 w-12 items-center justify-center rounded-full border border-line bg-card text-white transition-all duration-300 hover:-translate-y-1 hover:border-accent hover:bg-accent">
                  <Icon size={20} />
                </a>
              ))}
              <button onClick={() => onBook()} className="btn-accent ml-auto">Записаться</button>
            </div>
          </div>

          {/* Заглушка под интерактивную карту (Яндекс.Карты / 2GIS / Google Maps iframe) */}
          <div className="relative min-h-[320px] overflow-hidden rounded-2xl border border-line bg-card lg:col-span-3">
            <div className="absolute inset-0 opacity-40 [background-image:linear-gradient(#2C2C2E_1px,transparent_1px),linear-gradient(90deg,#2C2C2E_1px,transparent_1px)] [background-size:40px_40px]" />
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center">
              <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-accent text-white">
                <span className="absolute inset-0 animate-ping rounded-full bg-accent/40" />
                <MapPin className="relative" />
              </span>
              <p className="font-display text-2xl uppercase text-white">Здесь будет карта</p>
              <p className="max-w-xs text-sm text-muted">Вставьте iframe Яндекс.Карт или 2GIS с меткой на {SHOP.address}</p>
              <a href="#" className="btn-ghost !py-2.5 text-xs"><Navigation size={14} /> Построить маршрут</a>
            </div>
          </div>
        </div>

        <footer className="mt-20 flex flex-col items-center justify-between gap-3 border-t border-line pt-8 text-sm text-muted sm:flex-row">
          <p>© {new Date().getFullYear()} BLADE & CRAFT. Все права защищены.</p>
          <p>Сделано с заботой о джентльменах</p>
        </footer>
      </div>
    </section>
  )
}

function Card({ icon: Icon, title, children }) {
  return (
    <div className="flex gap-4 rounded-2xl border border-line bg-card p-5 transition-colors duration-300 hover:border-accent/60">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent"><Icon size={20} /></span>
      <div className="min-w-0 flex-1">
        <p className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-accent">{title}</p>
        <div className="text-white">{children}</div>
      </div>
    </div>
  )
}
