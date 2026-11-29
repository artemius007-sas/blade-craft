import { useEffect, useMemo, useRef, useState } from 'react'
import { MASTERS, SERVICES, SHOP } from '../data'
import {
  addBooking,
  allBookings,
  dayNumber,
  findNextSlot,
  formatDuration,
  formatPrice,
  getDays,
  getSlots,
  longDate,
  maskPhone,
  monthShort,
  plural,
  relativeDate,
  toKey,
  weekdayShort,
} from '../lib/booking'

const STEPS = ['Услуги', 'Мастер', 'Дата и время', 'Контакты']

/* ───────── Пресет из кнопок «Записаться» / «Записаться к мастеру» ─────────
   Принимает: объект мастера или услуги, имя или id строкой,
   { master }, { masterId }, { service }, { services: [] }. */
function resolvePreset(preset) {
  const out = { masterId: null, serviceNames: [] }
  if (!preset) return out
  const ALL_SERVICES = SERVICES.flatMap((c) => c.items)

  const keyOf = (v) => (v && typeof v === 'object' ? v.id ?? v.name : v)
  const candidates = [preset, preset.master, preset.masterId, preset.service, preset.serviceName]
  for (const c of candidates) {
    const k = keyOf(c)
    if (!k) continue
    const m = MASTERS.find((x) => x.id === k || x.name === k)
    if (m) out.masterId = m.id
    const s = ALL_SERVICES.find((x) => x.name === k)
    if (s && !out.serviceNames.includes(s.name)) out.serviceNames.push(s.name)
  }
  if (Array.isArray(preset.services)) {
    for (const v of preset.services) {
      const s = ALL_SERVICES.find((x) => x.name === keyOf(v))
      if (s && !out.serviceNames.includes(s.name)) out.serviceNames.push(s.name)
    }
  }
  return out
}

/* ───────── Иконки ───────── */
const Icon = ({ d, className = 'h-5 w-5', ...p }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true" {...p}>
    <path d={d} />
  </svg>
)
const CloseIcon = (p) => <Icon d="M6 6l12 12M18 6L6 18" {...p} />
const CheckIcon = (p) => <Icon d="M5 12.5l4.5 4.5L19 7.5" {...p} />
const BackIcon = (p) => <Icon d="M15 5l-7 7 7 7" {...p} />

/* ───────── Корневой компонент ───────── */
export default function BookingModal({ open, preset, onClose }) {
  // Диалог монтируется заново при каждом открытии — состояние сбрасывается само
  if (!open) return null
  return <Dialog preset={preset} onClose={onClose} />
}

function Dialog({ preset, onClose }) {
  // Услуги и мастера можно менять в админке, поэтому читаем их здесь, а не на уровне модуля
  const ALL_SERVICES = SERVICES.flatMap((c) => c.items)
  const GRADES = [...new Set(MASTERS.map((m) => m.grade))]
  const init = useMemo(() => resolvePreset(preset), []) // eslint-disable-line react-hooks/exhaustive-deps
  const panelRef = useRef(null)

  const [step, setStep] = useState(1)
  const [selected, setSelected] = useState(init.serviceNames)
  const [masterId, setMasterId] = useState(init.masterId)
  const [dateKey, setDateKey] = useState(null)
  const [time, setTime] = useState(null)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [touched, setTouched] = useState({ name: false, phone: false })
  const [bookings, setBookings] = useState(() => allBookings())
  const [error, setError] = useState('')
  const [done, setDone] = useState(null)

  // фильтры шага 2
  const [grade, setGrade] = useState('all')
  const [todayOnly, setTodayOnly] = useState(false)

  const days = useMemo(() => getDays(), [])
  const todayKey = days[0]
  const now = useMemo(() => new Date(), [step]) // eslint-disable-line react-hooks/exhaustive-deps

  /* итоги по услугам */
  const chosen = ALL_SERVICES.filter((s) => selected.includes(s.name))
  const duration = chosen.reduce((a, s) => a + s.duration, 0)
  const price = chosen.reduce((a, s) => a + s.price, 0)

  /* ───── Esc, блокировка скролла, фокус ───── */
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    panelRef.current?.focus()
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose])

  /* ───── Мастера: ближайшее окно под выбранную длительность ───── */
  const anyNext = useMemo(() => findNextSlot('any', duration, bookings, now), [duration, bookings, now])
  const mastersInfo = useMemo(
    () => MASTERS.map((m) => ({ m, next: findNextSlot(m.id, duration, bookings, now) })),
    [duration, bookings, now],
  )

  // Если после смены услуг у выбранного мастера нет окон — сбрасываем выбор
  useEffect(() => {
    if (masterId && masterId !== 'any' && !mastersInfo.some((i) => i.m.id === masterId && i.next)) {
      setMasterId(null)
      setTime(null)
    }
  }, [mastersInfo, masterId])

  const visibleMasters = mastersInfo.filter(
    (i) => i.next && (grade === 'all' || i.m.grade === grade) && (!todayOnly || i.next.dateKey === todayKey),
  )

  /* ───── Даты: какие дни доступны ───── */
  const dayInfo = useMemo(() => {
    if (!masterId) return []
    return days.map((key) => ({ key, free: getSlots(masterId, key, duration, bookings, now).some((s) => s.free) }))
  }, [days, masterId, duration, bookings, now])

  // Автовыбор первого доступного дня при входе на шаг 3
  useEffect(() => {
    if (step !== 3 || !masterId) return
    if (!dateKey || !dayInfo.some((d) => d.key === dateKey && d.free)) {
      const first = dayInfo.find((d) => d.free)
      setDateKey(first ? first.key : null)
      setTime(null)
    }
  }, [step, masterId, dayInfo, dateKey])

  const slots = useMemo(
    () => (step >= 3 && masterId && dateKey ? getSlots(masterId, dateKey, duration, bookings, now) : []),
    [step, masterId, dateKey, duration, bookings, now],
  )

  /* ───── Кто фактически обслужит (для «любого мастера») ───── */
  const slot = slots.find((s) => s.time === time && s.free)
  const assignedId = masterId === 'any' ? slot?.masterIds[0] : masterId
  const assigned = MASTERS.find((m) => m.id === assignedId)

  /* ───── Валидация ───── */
  const phoneDigits = phone.replace(/\D/g, '').slice(1)
  const nameOk = name.trim().length >= 2
  const phoneOk = phoneDigits.length === 10

  const canNext = (step === 1 && selected.length > 0) || (step === 2 && !!masterId) || (step === 3 && !!dateKey && !!time)

  /* ───── Действия ───── */
  const toggleService = (n) => {
    setSelected((s) => (s.includes(n) ? s.filter((x) => x !== n) : [...s, n]))
    setTime(null)
  }
  const pickMaster = (id) => {
    setMasterId(id)
    setTime(null)
  }
  const pickDate = (key) => {
    setDateKey(key)
    setTime(null)
    setError('')
  }
  const next = () => canNext && setStep((s) => s + 1)
  const back = () => {
    setError('')
    setStep((s) => Math.max(1, s - 1))
  }

  const submit = (e) => {
    e.preventDefault()
    setTouched({ name: true, phone: true })
    if (!nameOk || !phoneOk) return

    // Повторная проверка по свежим данным — вдруг время заняли в другой вкладке
    const fresh = allBookings()
    const freshSlot = getSlots(masterId, dateKey, duration, fresh, new Date()).find((s) => s.time === time && s.free)
    if (!freshSlot) {
      setBookings(fresh)
      setTime(null)
      setStep(3)
      setError('Это время только что заняли. Выберите другое.')
      return
    }

    const booking = {
      id: `b-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      masterId: freshSlot.masterIds[0],
      date: dateKey,
      time,
      duration,
      price,
      services: chosen.map((s) => s.name),
      name: name.trim(),
      phone,
      createdAt: new Date().toISOString(),
    }
    addBooking(booking) // сохраняет в localStorage и отправляет уведомление в Telegram
    setBookings(allBookings())
    setDone(booking)
  }

  /* ───── Рендер ───── */
  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby="booking-title">
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={onClose} />

      <div
        ref={panelRef}
        tabIndex={-1}
        className="relative flex max-h-[94dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-line bg-[#1C1C1E] shadow-2xl outline-none sm:max-h-[90vh] sm:rounded-3xl"
      >
        {/* Шапка */}
        <div className="shrink-0 px-5 pt-5 sm:px-8 sm:pt-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id="booking-title" className="text-xl font-bold text-white sm:text-2xl">
                {done ? 'Вы записаны' : 'Онлайн-запись'}
              </h2>
              {!done && (
                <p className="mt-1 text-sm text-zinc-400">
                  Шаг {step} из 4: {STEPS[step - 1]}
                </p>
              )}
            </div>
            <button
              onClick={onClose}
              aria-label="Закрыть"
              className="rounded-full border border-line p-2 text-zinc-400 transition hover:border-accent hover:text-accent"
            >
              <CloseIcon />
            </button>
          </div>

          {!done && (
            <div className="mt-5 flex gap-1.5" role="progressbar" aria-valuemin={1} aria-valuemax={4} aria-valuenow={step}>
              {STEPS.map((label, i) => (
                <div key={label} className="h-1 flex-1 overflow-hidden rounded-full bg-white/10">
                  <div className={`h-full rounded-full bg-accent transition-all duration-500 ${i < step ? 'w-full' : 'w-0'}`} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Содержимое */}
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-6 sm:px-8">
          {done ? (
            <Success booking={done} onClose={onClose} />
          ) : (
            <>
              {/* ───── Шаг 1: услуги ───── */}
              {step === 1 && (
                <div className="space-y-7">
                  <p className="text-sm text-zinc-400">Можно выбрать несколько услуг: время и цена сложатся.</p>
                  {SERVICES.map((cat) => (
                    <section key={cat.category}>
                      <h3 className="mb-3 text-base font-semibold text-white">{cat.category}</h3>
                      <div className="space-y-2">
                        {cat.items.map((s) => {
                          const on = selected.includes(s.name)
                          return (
                            <button
                              key={s.name}
                              type="button"
                              role="checkbox"
                              aria-checked={on}
                              onClick={() => toggleService(s.name)}
                              className={`flex w-full items-start gap-4 rounded-2xl border p-4 text-left transition ${
                                on ? 'border-accent bg-accent/10' : 'border-line bg-[#121212] hover:border-zinc-600'
                              }`}
                            >
                              <span
                                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                                  on ? 'border-accent bg-accent text-white' : 'border-zinc-600'
                                }`}
                              >
                                {on && <CheckIcon className="h-3.5 w-3.5" />}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block font-medium text-white">{s.name}</span>
                                <span className="mt-0.5 block text-sm text-zinc-400">{s.desc}</span>
                              </span>
                              <span className="shrink-0 text-right">
                                <span className="block font-semibold text-white">{formatPrice(s.price)}</span>
                                <span className="block text-sm text-zinc-400">{s.duration} мин</span>
                              </span>
                            </button>
                          )
                        })}
                      </div>
                    </section>
                  ))}
                </div>
              )}

              {/* ───── Шаг 2: мастер ───── */}
              {step === 2 && (
                <div className="space-y-5">
                  <div className="flex flex-wrap gap-2">
                    {[{ id: 'all', label: 'Все' }, ...GRADES.map((g) => ({ id: g, label: g }))].map((g) => (
                      <Chip key={g.id} active={grade === g.id} onClick={() => setGrade(g.id)}>
                        {g.label}
                      </Chip>
                    ))}
                    <Chip active={todayOnly} onClick={() => setTodayOnly((v) => !v)}>
                      Свободны сегодня
                    </Chip>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {anyNext && (
                      <MasterCard
                        active={masterId === 'any'}
                        onClick={() => pickMaster('any')}
                        title="Любой мастер"
                        sub="Подберём свободного в выбранное время"
                        next={anyNext}
                        avatar={
                          <span className="flex h-full w-full items-center justify-center bg-accent/15 text-sm font-bold text-accent">
                            Все
                          </span>
                        }
                      />
                    )}
                    {visibleMasters.map(({ m, next }) => (
                      <MasterCard
                        key={m.id}
                        active={masterId === m.id}
                        onClick={() => pickMaster(m.id)}
                        title={m.name}
                        sub={`${m.grade}, ${m.experience} ${plural(m.experience, ['год', 'года', 'лет'])} опыта`}
                        extra={m.spec}
                        next={next}
                        avatar={<img src={m.img} alt="" loading="lazy" className="h-full w-full object-cover" />}
                      />
                    ))}
                  </div>

                  {!anyNext && (
                    <p className="rounded-2xl border border-line bg-[#121212] p-4 text-sm text-zinc-300">
                      На ближайшие 14 дней нет свободного времени под такую длительность. Уберите одну из услуг или позвоните нам: {SHOP.phone}.
                    </p>
                  )}
                  {anyNext && visibleMasters.length === 0 && (
                    <div className="rounded-2xl border border-line bg-[#121212] p-4 text-sm text-zinc-300">
                      По этим фильтрам мастеров нет.{' '}
                      <button
                        className="text-accent underline underline-offset-2"
                        onClick={() => {
                          setGrade('all')
                          setTodayOnly(false)
                        }}
                      >
                        Сбросить фильтры
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* ───── Шаг 3: дата и время ───── */}
              {step === 3 && (
                <div className="space-y-6">
                  {error && (
                    <p role="alert" className="rounded-2xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-300">
                      {error}
                    </p>
                  )}

                  <section>
                    <h3 className="mb-3 text-base font-semibold text-white">Дата</h3>
                    <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-2 [scrollbar-width:none] sm:-mx-8 sm:px-8 [&::-webkit-scrollbar]:hidden">
                      {dayInfo.map(({ key, free }) => {
                        const on = key === dateKey
                        return (
                          <button
                            key={key}
                            type="button"
                            disabled={!free}
                            onClick={() => pickDate(key)}
                            aria-pressed={on}
                            className={`flex w-16 shrink-0 flex-col items-center rounded-2xl border px-2 py-3 transition disabled:cursor-not-allowed disabled:opacity-35 ${
                              on ? 'border-accent bg-accent text-white' : 'border-line bg-[#121212] text-zinc-200 enabled:hover:border-zinc-500'
                            }`}
                          >
                            <span className={`text-xs ${on ? 'text-white/80' : 'text-zinc-400'}`}>
                              {key === todayKey ? 'сегодня' : weekdayShort(key)}
                            </span>
                            <span className="my-0.5 text-xl font-bold leading-none">{dayNumber(key)}</span>
                            <span className={`text-xs ${on ? 'text-white/80' : 'text-zinc-400'}`}>{monthShort(key)}</span>
                          </button>
                        )
                      })}
                    </div>
                    {dayInfo.some((d) => !d.free) && (
                      <p className="mt-1 text-xs text-zinc-500">Затемнённые дни: выходной у мастера или нет свободного времени.</p>
                    )}
                  </section>

                  {dateKey && (
                    <section>
                      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4">
                        <h3 className="text-base font-semibold text-white">Время, {longDate(dateKey)}</h3>
                        <span className="text-sm text-zinc-400">Услуги займут {formatDuration(duration)}</span>
                      </div>
                      <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
                        {slots.map((s) => {
                          const on = s.time === time
                          return (
                            <button
                              key={s.time}
                              type="button"
                              disabled={!s.free}
                              aria-pressed={on}
                              onClick={() => {
                                setTime(s.time)
                                setError('')
                              }}
                              className={`rounded-xl border py-2.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:text-zinc-600 disabled:line-through ${
                                on
                                  ? 'border-accent bg-accent text-white'
                                  : s.free
                                    ? 'border-line bg-[#121212] text-zinc-200 hover:border-accent hover:text-accent'
                                    : 'border-transparent bg-white/[0.03]'
                              }`}
                            >
                              {s.time}
                            </button>
                          )
                        })}
                      </div>
                      <p className="mt-3 text-xs text-zinc-500">
                        Зачёркнутое время занято или не подходит по длительности: услуга не должна пересекаться с другой записью или выходить за конец смены.
                      </p>
                    </section>
                  )}
                </div>
              )}

              {/* ───── Шаг 4: контакты и подтверждение ───── */}
              {step === 4 && (
                <div className="space-y-6">
                  <form id="booking-form" onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
                    <Field label="Имя" error={touched.name && !nameOk ? 'Введите имя, минимум 2 символа' : ''}>
                      <input
                        type="text"
                        autoComplete="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        onBlur={() => setTouched((t) => ({ ...t, name: true }))}
                        placeholder="Как к вам обращаться"
                        className={inputCls(touched.name && !nameOk)}
                      />
                    </Field>
                    <Field label="Телефон" error={touched.phone && !phoneOk ? 'Введите номер полностью' : ''}>
                      <input
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        value={phone}
                        onChange={(e) => setPhone((p) => maskPhone(e.target.value, p))}
                        onBlur={() => setTouched((t) => ({ ...t, phone: true }))}
                        placeholder="+7 (___) ___-__-__"
                        className={inputCls(touched.phone && !phoneOk)}
                      />
                    </Field>
                  </form>

                  <Summary
                    services={chosen}
                    master={masterId === 'any' ? `Любой мастер: ${assigned?.name ?? ''}` : assigned?.name}
                    date={dateKey}
                    time={time}
                    duration={duration}
                    price={price}
                  />
                </div>
              )}
            </>
          )}
        </div>

        {/* Подвал */}
        {!done && (
          <div className="shrink-0 border-t border-line bg-[#1C1C1E] px-5 py-4 sm:px-8">
            <div className="flex items-center gap-3">
              {step > 1 && (
                <button type="button" onClick={back} className="btn-ghost !px-4" aria-label="Назад">
                  <BackIcon className="h-4 w-4" />
                  <span className="hidden sm:inline">Назад</span>
                </button>
              )}

              <div className="min-w-0 flex-1 leading-tight">
                {selected.length > 0 ? (
                  <>
                    <div className="text-lg font-bold text-white">{formatPrice(price)}</div>
                    <div className="truncate text-xs text-zinc-400">
                      {selected.length} {plural(selected.length, ['услуга', 'услуги', 'услуг'])}, {formatDuration(duration)}
                    </div>
                  </>
                ) : (
                  <div className="text-sm text-zinc-500">Выберите хотя бы одну услугу</div>
                )}
              </div>

              {step < 4 ? (
                <button type="button" onClick={next} disabled={!canNext} className="btn-accent disabled:pointer-events-none disabled:opacity-40">
                  Далее
                </button>
              ) : (
                <button type="submit" form="booking-form" className="btn-accent">
                  Подтвердить запись
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

/* ───────── Мелкие компоненты ───────── */

const inputCls = (invalid) =>
  `w-full rounded-xl border bg-[#121212] px-4 py-3 text-white placeholder:text-zinc-600 outline-none transition focus:border-accent ${
    invalid ? 'border-red-500/70' : 'border-line'
  }`

function Field({ label, error, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-zinc-300">{label}</span>
      {children}
      {error && <span className="mt-1.5 block text-xs text-red-400">{error}</span>}
    </label>
  )
}

function Chip({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full border px-4 py-1.5 text-sm transition ${
        active ? 'border-accent bg-accent/15 text-accent' : 'border-line text-zinc-300 hover:border-zinc-500'
      }`}
    >
      {children}
    </button>
  )
}

function MasterCard({ active, onClick, title, sub, extra, next, avatar }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`flex items-start gap-4 rounded-2xl border p-4 text-left transition ${
        active ? 'border-accent bg-accent/10' : 'border-line bg-[#121212] hover:border-zinc-600'
      }`}
    >
      <span className="h-14 w-14 shrink-0 overflow-hidden rounded-full border border-line bg-zinc-800">{avatar}</span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-white">{title}</span>
        <span className="block text-sm text-zinc-400">{sub}</span>
        {extra && <span className="mt-0.5 block text-sm text-zinc-500">{extra}</span>}
        {next && (
          <span className="mt-2 block text-xs text-accent">
            Ближайшее окно: {relativeDate(next.dateKey)}, {next.time}
          </span>
        )}
      </span>
    </button>
  )
}

function Row({ label, children }) {
  return (
    <div className="flex items-start justify-between gap-6 py-2.5">
      <dt className="text-sm text-zinc-400">{label}</dt>
      <dd className="text-right text-sm font-medium text-white">{children}</dd>
    </div>
  )
}

function Summary({ services, master, date, time, duration, price }) {
  return (
    <section className="rounded-2xl border border-line bg-[#121212] px-5 py-3">
      <h3 className="py-2 text-base font-semibold text-white">Ваша запись</h3>
      <dl className="divide-y divide-line">
        <Row label="Услуги">
          {services.map((s) => (
            <span key={s.name} className="block">
              {s.name}
            </span>
          ))}
        </Row>
        <Row label="Мастер">{master}</Row>
        <Row label="Дата">{date && longDate(date)}</Row>
        <Row label="Время">
          {time} ({formatDuration(duration)})
        </Row>
        <Row label="Адрес">
          {SHOP.city}, {SHOP.address}
        </Row>
        <Row label="К оплате">
          <span className="text-lg font-bold text-accent">{formatPrice(price)}</span>
        </Row>
      </dl>
    </section>
  )
}

function Success({ booking, onClose }) {
  const master = MASTERS.find((m) => m.id === booking.masterId)
  return (
    <div className="space-y-6 text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-accent/15 text-accent">
        <CheckIcon className="h-8 w-8" />
      </div>
      <div>
        <p className="text-lg font-semibold text-white">
          {booking.name}, ждём вас {relativeDate(booking.date)} в {booking.time}
        </p>
        <p className="mt-1 text-sm text-zinc-400">Если планы изменятся, позвоните нам: {SHOP.phone}</p>
      </div>
      <div className="text-left">
        <Summary
          services={booking.services.map((n) => ({ name: n }))}
          master={master?.name}
          date={booking.date}
          time={booking.time}
          duration={booking.duration}
          price={booking.price}
        />
      </div>
      <button onClick={onClose} className="btn-accent">
        Готово
      </button>
    </div>
  )
}
