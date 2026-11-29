import { useEffect, useMemo, useState } from 'react'
import {
  ADMIN_PASSWORD,
  AVATAR_PLACEHOLDER,
  BOOKING_DAYS,
  MASTERS,
  SERVICES,
  resetCatalog,
  setMasters,
  setServices,
  subscribeCatalog,
} from '../data'
import {
  addBooking,
  allBookings,
  formatDuration,
  formatPrice,
  getDays,
  getSlots,
  loadBookings,
  longDate,
  maskPhone,
  removeBooking,
  toKey,
  toMin,
} from '../lib/booking'

const SESSION_KEY = 'blade_craft_admin_v1'

const TABS = [
  { id: 'bookings', label: 'Записи' },
  { id: 'services', label: 'Услуги и цены' },
  { id: 'masters', label: 'Мастера и график' },
]

// Порядок дней в интерфейсе: Пн … Вс. d — день недели по JS (0 = Вс)
const DAYS = [
  { d: 1, label: 'Пн' },
  { d: 2, label: 'Вт' },
  { d: 3, label: 'Ср' },
  { d: 4, label: 'Чт' },
  { d: 5, label: 'Пт' },
  { d: 6, label: 'Сб' },
  { d: 0, label: 'Вс' },
]

/* ───────── Общие стили ───────── */
const inp =
  'w-full rounded-xl border border-line bg-[#121212] px-3 py-2 text-sm text-white placeholder:text-zinc-600 outline-none transition focus:border-accent'
const btnSm =
  'rounded-lg border border-line px-3 py-1.5 text-sm text-zinc-300 transition hover:border-accent hover:text-accent disabled:pointer-events-none disabled:opacity-40'
const btnDanger =
  'rounded-lg border border-line px-3 py-1.5 text-sm text-zinc-400 transition hover:border-red-500 hover:text-red-400'
const card = 'rounded-2xl border border-line bg-[#121212] p-4'

const cloneList = (v) => JSON.parse(JSON.stringify(v))

function useCatalog() {
  const [, setV] = useState(0)
  useEffect(() => subscribeCatalog(() => setV((x) => x + 1)), [])
}

function Field({ label, className = '', children }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-xs font-medium text-zinc-400">{label}</span>
      {children}
    </label>
  )
}

function ErrorText({ children }) {
  if (!children) return null
  return (
    <p role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">
      {children}
    </p>
  )
}

/* ───────── Корневой компонент ───────── */
export default function AdminPanel({ open, onClose }) {
  if (!open) return null
  return <Shell onClose={onClose} />
}

function Shell({ onClose }) {
  const [authed, setAuthed] = useState(() => {
    try {
      return sessionStorage.getItem(SESSION_KEY) === '1'
    } catch {
      return false
    }
  })

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose])

  const login = () => {
    try {
      sessionStorage.setItem(SESSION_KEY, '1')
    } catch {
      /* без sessionStorage просто придётся вводить пароль заново */
    }
    setAuthed(true)
  }

  const logout = () => {
    try {
      sessionStorage.removeItem(SESSION_KEY)
    } catch {
      /* ignore */
    }
    setAuthed(false)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-[110] flex items-stretch justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label="Админ-панель">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />
      {authed ? <Panel onClose={onClose} onLogout={logout} /> : <Login onSuccess={login} onClose={onClose} />}
    </div>
  )
}

/* ───────── Вход ───────── */
function Login({ onSuccess, onClose }) {
  const [pw, setPw] = useState('')
  const [error, setError] = useState('')

  const submit = (e) => {
    e.preventDefault()
    if (pw === ADMIN_PASSWORD) onSuccess()
    else setError('Неверный пароль')
  }

  return (
    <form
      onSubmit={submit}
      className="relative m-auto w-full max-w-sm space-y-5 rounded-3xl border border-line bg-[#1C1C1E] p-6 shadow-2xl sm:p-8"
    >
      <div>
        <h2 className="text-xl font-bold text-white">Админ-панель</h2>
        <p className="mt-1 text-sm text-zinc-400">Введите пароль для входа</p>
      </div>
      <Field label="Пароль">
        <input
          type="password"
          autoFocus
          autoComplete="current-password"
          value={pw}
          onChange={(e) => {
            setPw(e.target.value)
            setError('')
          }}
          className={inp}
          placeholder="••••••••"
        />
      </Field>
      <ErrorText>{error}</ErrorText>
      <div className="flex gap-3">
        <button type="button" onClick={onClose} className="btn-ghost flex-1">
          Отмена
        </button>
        <button type="submit" className="btn-accent flex-1">
          Войти
        </button>
      </div>
    </form>
  )
}

/* ───────── Панель с вкладками ───────── */
function Panel({ onClose, onLogout }) {
  useCatalog() // перерисовываем вкладки при любом изменении услуг/мастеров
  const [tab, setTab] = useState('bookings')

  const reset = () => {
    if (window.confirm('Вернуть услуги и мастеров к исходным данным? Ваши изменения будут потеряны. Записи клиентов не затрагиваются.')) {
      resetCatalog()
    }
  }

  return (
    <div className="relative flex h-full w-full max-w-5xl flex-col overflow-hidden border-line bg-[#1C1C1E] shadow-2xl sm:h-[90vh] sm:rounded-3xl sm:border">
      <div className="shrink-0 border-b border-line px-5 pt-5 sm:px-8 sm:pt-6">
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-xl font-bold text-white sm:text-2xl">Админ-панель</h2>
          <div className="flex gap-2">
            <button onClick={onLogout} className={btnSm}>
              Выйти
            </button>
            <button onClick={onClose} aria-label="Закрыть" className={btnSm}>
              ✕
            </button>
          </div>
        </div>
        <div className="-mx-5 mt-4 flex gap-1 overflow-x-auto px-5 sm:-mx-8 sm:px-8" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`shrink-0 border-b-2 px-4 py-2.5 text-sm font-medium transition ${
                tab === t.id ? 'border-accent text-accent' : 'border-transparent text-zinc-400 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-6 sm:px-8">
        {tab === 'bookings' && <BookingsTab />}
        {tab === 'services' && <ServicesTab />}
        {tab === 'masters' && <MastersTab />}
      </div>

      <div className="shrink-0 border-t border-line px-5 py-3 text-right sm:px-8">
        <button onClick={reset} className="text-xs text-zinc-500 underline-offset-2 transition hover:text-red-400 hover:underline">
          Сбросить услуги и мастеров к исходным
        </button>
      </div>
    </div>
  )
}

/* ═════════════════════════ ЗАПИСИ ═════════════════════════ */

function BookingsTab() {
  const [list, setList] = useState(() => loadBookings())
  const [fDate, setFDate] = useState('')
  const [fMaster, setFMaster] = useState('all')
  const [adding, setAdding] = useState(false)

  const refresh = () => setList(loadBookings())
  const masterName = (id) => MASTERS.find((m) => m.id === id)?.name ?? 'Мастер удалён'
  const today = toKey(new Date())

  const rows = useMemo(
    () =>
      list
        .filter((b) => (!fDate || b.date === fDate) && (fMaster === 'all' || b.masterId === fMaster))
        .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)),
    [list, fDate, fMaster],
  )

  const remove = (b) => {
    if (window.confirm(`Отменить запись: ${b.name}, ${longDate(b.date)}, ${b.time}?`)) {
      removeBooking(b.id)
      refresh()
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Дата" className="w-44">
          <input type="date" value={fDate} onChange={(e) => setFDate(e.target.value)} className={inp} />
        </Field>
        <Field label="Мастер" className="w-52">
          <select value={fMaster} onChange={(e) => setFMaster(e.target.value)} className={inp}>
            <option value="all">Все мастера</option>
            {MASTERS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </Field>
        {(fDate || fMaster !== 'all') && (
          <button
            className={btnSm}
            onClick={() => {
              setFDate('')
              setFMaster('all')
            }}
          >
            Сбросить
          </button>
        )}
        <button className="btn-accent ml-auto !px-4 !py-2 text-sm" onClick={() => setAdding((v) => !v)}>
          {adding ? 'Закрыть форму' : '+ Добавить запись вручную'}
        </button>
      </div>

      {adding && (
        <AddBookingForm
          onAdded={() => {
            refresh()
            setAdding(false)
          }}
          onCancel={() => setAdding(false)}
        />
      )}

      <p className="text-sm text-zinc-400">
        Записей: {rows.length}
        {rows.length !== list.length && ` из ${list.length}`}
      </p>

      {rows.length === 0 ? (
        <div className={`${card} text-sm text-zinc-400`}>
          {list.length === 0 ? 'Пока нет ни одной записи.' : 'По выбранным фильтрам записей нет.'}
        </div>
      ) : (
        <ul className="space-y-2">
          {rows.map((b) => (
            <li
              key={b.id}
              className={`${card} flex flex-wrap items-start gap-x-6 gap-y-2 ${b.date < today ? 'opacity-60' : ''}`}
            >
              <div className="w-36 shrink-0">
                <div className="font-semibold text-white">{b.time}</div>
                <div className="text-sm text-zinc-400">{longDate(b.date)}</div>
              </div>
              <div className="min-w-0 flex-1 basis-56">
                <div className="font-medium text-white">{b.name}</div>
                <a href={`tel:${b.phone.replace(/[^\d+]/g, '')}`} className="text-sm text-accent hover:underline">
                  {b.phone}
                </a>
                <div className="mt-1 text-sm text-zinc-400">{(b.services ?? []).join(', ')}</div>
              </div>
              <div className="w-40 shrink-0 text-sm">
                <div className="text-zinc-200">{masterName(b.masterId)}</div>
                <div className="text-zinc-400">
                  {formatDuration(b.duration)}
                  {b.price != null && `, ${formatPrice(b.price)}`}
                </div>
                {b.source === 'admin' && <div className="text-xs text-zinc-500">добавлена вручную</div>}
              </div>
              <button onClick={() => remove(b)} className={btnDanger}>
                Отменить
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function AddBookingForm({ onAdded, onCancel }) {
  const days = useMemo(() => getDays(BOOKING_DAYS), [])
  const [selected, setSelected] = useState([])
  const [masterId, setMasterId] = useState('any')
  const [dateKey, setDateKey] = useState(days[0])
  const [time, setTime] = useState(null)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [error, setError] = useState('')

  const chosen = SERVICES.flatMap((c) => c.items).filter((s) => selected.includes(s.name))
  const duration = chosen.reduce((a, s) => a + s.duration, 0)
  const price = chosen.reduce((a, s) => a + s.price, 0)

  const slots = duration ? getSlots(masterId, dateKey, duration, allBookings()) : []
  const anyFree = slots.some((s) => s.free)

  const toggle = (n) => {
    setSelected((s) => (s.includes(n) ? s.filter((x) => x !== n) : [...s, n]))
    setTime(null)
    setError('')
  }

  const submit = (e) => {
    e.preventDefault()
    if (!chosen.length) return setError('Выберите хотя бы одну услугу')
    if (!time) return setError('Выберите свободное время')
    if (name.trim().length < 2) return setError('Введите имя клиента (минимум 2 символа)')
    if (phone.replace(/\D/g, '').slice(1).length !== 10) return setError('Введите телефон полностью')

    const slot = getSlots(masterId, dateKey, duration, allBookings()).find((s) => s.time === time && s.free)
    if (!slot) {
      setTime(null)
      return setError('Это время уже занято. Выберите другое.')
    }

    addBooking(
      {
        id: `b-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        masterId: slot.masterIds[0],
        date: dateKey,
        time,
        duration,
        price,
        services: chosen.map((s) => s.name),
        name: name.trim(),
        phone,
        createdAt: new Date().toISOString(),
        source: 'admin',
      },
      { source: 'admin' },
    )
    onAdded()
  }

  return (
    <form onSubmit={submit} noValidate className={`${card} space-y-5`}>
      <h3 className="text-base font-semibold text-white">Новая запись</h3>

      <div>
        <span className="mb-2 block text-xs font-medium text-zinc-400">Услуги</span>
        {SERVICES.length === 0 && <p className="text-sm text-zinc-500">Нет услуг. Добавьте их на вкладке «Услуги и цены».</p>}
        <div className="space-y-3">
          {SERVICES.map((cat) => (
            <div key={cat.category}>
              <div className="mb-1.5 text-xs text-zinc-500">{cat.category}</div>
              <div className="flex flex-wrap gap-2">
                {cat.items.map((s) => {
                  const on = selected.includes(s.name)
                  return (
                    <button
                      key={s.name}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggle(s.name)}
                      className={`rounded-full border px-3 py-1.5 text-sm transition ${
                        on ? 'border-accent bg-accent/15 text-accent' : 'border-line text-zinc-300 hover:border-zinc-500'
                      }`}
                    >
                      {s.name}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
        {chosen.length > 0 && (
          <p className="mt-2 text-sm text-zinc-400">
            Итого: {formatDuration(duration)}, {formatPrice(price)}
          </p>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Мастер">
          <select
            value={masterId}
            onChange={(e) => {
              setMasterId(e.target.value)
              setTime(null)
            }}
            className={inp}
          >
            <option value="any">Любой свободный</option>
            {MASTERS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Дата">
          <select
            value={dateKey}
            onChange={(e) => {
              setDateKey(e.target.value)
              setTime(null)
            }}
            className={inp}
          >
            {days.map((k) => (
              <option key={k} value={k}>
                {longDate(k)}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <div>
        <span className="mb-2 block text-xs font-medium text-zinc-400">Свободное время</span>
        {!duration ? (
          <p className="text-sm text-zinc-500">Сначала выберите услуги: от них зависит длительность.</p>
        ) : !anyFree ? (
          <p className="text-sm text-zinc-500">На эту дату нет свободного времени. Выберите другую дату или мастера.</p>
        ) : (
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8">
            {slots.map((s) => (
              <button
                key={s.time}
                type="button"
                disabled={!s.free}
                aria-pressed={s.time === time}
                onClick={() => {
                  setTime(s.time)
                  setError('')
                }}
                className={`rounded-lg border py-2 text-sm transition disabled:cursor-not-allowed disabled:text-zinc-600 disabled:line-through ${
                  s.time === time
                    ? 'border-accent bg-accent text-white'
                    : s.free
                      ? 'border-line text-zinc-200 hover:border-accent hover:text-accent'
                      : 'border-transparent bg-white/[0.03]'
                }`}
              >
                {s.time}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Имя клиента">
          <input value={name} onChange={(e) => setName(e.target.value)} className={inp} placeholder="Как зовут" />
        </Field>
        <Field label="Телефон">
          <input
            type="tel"
            inputMode="tel"
            value={phone}
            onChange={(e) => setPhone((p) => maskPhone(e.target.value, p))}
            className={inp}
            placeholder="+7 (___) ___-__-__"
          />
        </Field>
      </div>

      <ErrorText>{error}</ErrorText>

      <div className="flex gap-3">
        <button type="button" onClick={onCancel} className={btnSm}>
          Отмена
        </button>
        <button type="submit" className="btn-accent !px-5 !py-2 text-sm">
          Добавить запись
        </button>
      </div>
    </form>
  )
}

/* ═════════════════════════ УСЛУГИ ═════════════════════════ */

// Возвращает текст ошибки или ''. selfName — исходное имя редактируемой услуги (чтобы не конфликтовать с самой собой)
function validateService(d, selfName = null) {
  const name = d.name.trim()
  if (name.length < 2) return 'Название: минимум 2 символа'
  const taken = SERVICES.flatMap((c) => c.items).some((s) => s.name.toLowerCase() === name.toLowerCase() && s.name !== selfName)
  if (taken) return 'Услуга с таким названием уже есть'
  if (!d.category.trim()) return 'Укажите категорию'
  const price = Number(d.price)
  if (d.price === '' || !Number.isFinite(price) || price < 0) return 'Цена должна быть числом от 0'
  const dur = Number(d.duration)
  if (!Number.isInteger(dur) || dur < 5 || dur > 480) return 'Длительность: целое число минут от 5 до 480'
  return ''
}

const toService = (d) => ({
  name: d.name.trim(),
  desc: d.desc.trim(),
  duration: Number(d.duration),
  price: Math.round(Number(d.price)),
})

function CategoryPicker({ value, onChange, categories }) {
  const [custom, setCustom] = useState(false)
  return (
    <div className="space-y-2">
      <select
        value={custom ? '__new' : value}
        onChange={(e) => {
          if (e.target.value === '__new') {
            setCustom(true)
            onChange('')
          } else {
            setCustom(false)
            onChange(e.target.value)
          }
        }}
        className={inp}
      >
        {categories.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
        <option value="__new">+ Новая категория…</option>
      </select>
      {custom && <input value={value} onChange={(e) => onChange(e.target.value)} placeholder="Название категории" className={inp} />}
    </div>
  )
}

function ServicesTab() {
  const categories = SERVICES.map((c) => c.category)

  const saveItem = (ci, ii, draft) => {
    const next = cloneList(SERVICES)
    const updated = toService(draft)
    const category = draft.category.trim()
    if (category === next[ci].category) {
      next[ci].items[ii] = updated
    } else {
      next[ci].items.splice(ii, 1)
      let target = next.find((c) => c.category === category)
      if (!target) {
        target = { category, items: [] }
        next.push(target)
      }
      target.items.push(updated)
    }
    setServices(next.filter((c) => c.items.length))
  }

  const deleteItem = (ci, ii) => {
    const s = SERVICES[ci].items[ii]
    if (!window.confirm(`Удалить услугу «${s.name}»? Уже созданные записи сохранятся.`)) return
    const next = cloneList(SERVICES)
    next[ci].items.splice(ii, 1)
    setServices(next.filter((c) => c.items.length))
  }

  const renameCategory = (ci) => {
    const old = SERVICES[ci].category
    const val = window.prompt('Новое название категории', old)?.trim()
    if (!val || val === old) return
    if (categories.some((c, i) => i !== ci && c.toLowerCase() === val.toLowerCase())) {
      window.alert('Категория с таким названием уже есть')
      return
    }
    const next = cloneList(SERVICES)
    next[ci].category = val
    setServices(next)
  }

  const addItem = (draft) => {
    const next = cloneList(SERVICES)
    const category = draft.category.trim()
    let target = next.find((c) => c.category === category)
    if (!target) {
      target = { category, items: [] }
      next.push(target)
    }
    target.items.push(toService(draft))
    setServices(next)
  }

  return (
    <div className="space-y-6">
      <AddServiceForm categories={categories} onAdd={addItem} />

      {SERVICES.length === 0 && <div className={`${card} text-sm text-zinc-400`}>Услуг пока нет. Добавьте первую выше.</div>}

      {SERVICES.map((cat, ci) => (
        <section key={cat.category} className="space-y-2">
          <div className="flex items-center gap-3">
            <h3 className="text-base font-semibold text-white">{cat.category}</h3>
            <button onClick={() => renameCategory(ci)} className="text-xs text-zinc-500 underline-offset-2 hover:text-accent hover:underline">
              переименовать
            </button>
          </div>
          {cat.items.map((s, ii) => (
            <ServiceRow
              key={`${cat.category}|${s.name}|${s.price}|${s.duration}|${s.desc}`}
              service={s}
              category={cat.category}
              categories={categories}
              onSave={(d) => saveItem(ci, ii, d)}
              onDelete={() => deleteItem(ci, ii)}
            />
          ))}
        </section>
      ))}
    </div>
  )
}

function ServiceRow({ service, category, categories, onSave, onDelete }) {
  const [d, setD] = useState({
    name: service.name,
    desc: service.desc ?? '',
    price: String(service.price),
    duration: String(service.duration),
    category,
  })
  const [error, setError] = useState('')
  const set = (k) => (e) => {
    setD((x) => ({ ...x, [k]: e.target.value }))
    setError('')
  }
  const dirty =
    d.name !== service.name ||
    d.desc !== (service.desc ?? '') ||
    Number(d.price) !== service.price ||
    Number(d.duration) !== service.duration ||
    d.category !== category

  const save = () => {
    const err = validateService(d, service.name)
    if (err) return setError(err)
    onSave(d)
  }

  return (
    <div className={`${card} space-y-3`}>
      <div className="grid gap-3 sm:grid-cols-12">
        <Field label="Название" className="sm:col-span-5">
          <input value={d.name} onChange={set('name')} className={inp} />
        </Field>
        <Field label="Цена, ₽" className="sm:col-span-2">
          <input type="number" min="0" step="50" value={d.price} onChange={set('price')} className={inp} />
        </Field>
        <Field label="Длительность, мин" className="sm:col-span-2">
          <input type="number" min="5" max="480" step="5" value={d.duration} onChange={set('duration')} className={inp} />
        </Field>
        <Field label="Категория" className="sm:col-span-3">
          <CategoryPicker value={d.category} onChange={(v) => (setD((x) => ({ ...x, category: v })), setError(''))} categories={categories} />
        </Field>
        <Field label="Описание" className="sm:col-span-12">
          <input value={d.desc} onChange={set('desc')} className={inp} />
        </Field>
      </div>
      <ErrorText>{error}</ErrorText>
      <div className="flex gap-2">
        <button onClick={save} disabled={!dirty} className="btn-accent !px-4 !py-1.5 text-sm disabled:pointer-events-none disabled:opacity-40">
          Сохранить
        </button>
        <button onClick={onDelete} className={btnDanger}>
          Удалить
        </button>
      </div>
    </div>
  )
}

function AddServiceForm({ categories, onAdd }) {
  const blank = { name: '', desc: '', price: '', duration: '60', category: categories[0] ?? '' }
  const [open, setOpen] = useState(false)
  const [d, setD] = useState(blank)
  const [error, setError] = useState('')
  const set = (k) => (e) => {
    setD((x) => ({ ...x, [k]: e.target.value }))
    setError('')
  }

  const submit = (e) => {
    e.preventDefault()
    const err = validateService(d)
    if (err) return setError(err)
    onAdd(d)
    setD({ ...blank, category: d.category.trim() })
    setOpen(false)
  }

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="btn-accent !px-4 !py-2 text-sm">
        + Добавить услугу
      </button>
    )
  }

  return (
    <form onSubmit={submit} noValidate className={`${card} space-y-3`}>
      <h3 className="text-base font-semibold text-white">Новая услуга</h3>
      <div className="grid gap-3 sm:grid-cols-12">
        <Field label="Название" className="sm:col-span-5">
          <input value={d.name} onChange={set('name')} className={inp} autoFocus />
        </Field>
        <Field label="Цена, ₽" className="sm:col-span-2">
          <input type="number" min="0" step="50" value={d.price} onChange={set('price')} className={inp} />
        </Field>
        <Field label="Длительность, мин" className="sm:col-span-2">
          <input type="number" min="5" max="480" step="5" value={d.duration} onChange={set('duration')} className={inp} />
        </Field>
        <Field label="Категория" className="sm:col-span-3">
          <CategoryPicker value={d.category} onChange={(v) => (setD((x) => ({ ...x, category: v })), setError(''))} categories={categories} />
        </Field>
        <Field label="Описание" className="sm:col-span-12">
          <input value={d.desc} onChange={set('desc')} className={inp} />
        </Field>
      </div>
      <ErrorText>{error}</ErrorText>
      <div className="flex gap-2">
        <button type="button" onClick={() => setOpen(false)} className={btnSm}>
          Отмена
        </button>
        <button type="submit" className="btn-accent !px-4 !py-1.5 text-sm">
          Добавить
        </button>
      </div>
    </form>
  )
}

/* ═════════════════════════ МАСТЕРА ═════════════════════════ */

const blankMaster = () => ({
  id: null,
  name: '',
  grade: 'Барбер',
  experience: 1,
  spec: '',
  img: AVATAR_PLACEHOLDER,
  schedule: Object.fromEntries([1, 2, 3, 4, 5].map((d) => [d, { start: '10:00', end: '22:00' }])),
})

const toDraftSchedule = (schedule) =>
  Object.fromEntries(
    DAYS.map(({ d }) => [d, { on: !!schedule?.[d], start: schedule?.[d]?.start ?? '10:00', end: schedule?.[d]?.end ?? '22:00' }]),
  )

const fromDraftSchedule = (draft) =>
  Object.fromEntries(DAYS.filter(({ d }) => draft[d].on).map(({ d }) => [d, { start: draft[d].start, end: draft[d].end }]))

function MastersTab() {
  const [adding, setAdding] = useState(false)
  const grades = [...new Set(MASTERS.map((m) => m.grade))]

  const save = (draft) => {
    const exists = MASTERS.some((m) => m.id === draft.id)
    setMasters(exists ? MASTERS.map((m) => (m.id === draft.id ? draft : m)) : [...MASTERS, draft])
  }

  const remove = (m) => {
    const count = loadBookings().filter((b) => b.masterId === m.id).length
    const extra = count ? `\n\nУ мастера есть записей: ${count}. Они останутся в списке с пометкой «Мастер удалён».` : ''
    if (window.confirm(`Удалить мастера ${m.name}?${extra}`)) setMasters(MASTERS.filter((x) => x.id !== m.id))
  }

  return (
    <div className="space-y-4">
      {!adding && (
        <button onClick={() => setAdding(true)} className="btn-accent !px-4 !py-2 text-sm">
          + Добавить мастера
        </button>
      )}

      {adding && (
        <div className={card}>
          <h3 className="mb-3 text-base font-semibold text-white">Новый мастер</h3>
          <MasterEditor
            initial={blankMaster()}
            grades={grades}
            onSave={(d) => {
              save({ ...d, id: `m-${Date.now().toString(36)}` })
              setAdding(false)
            }}
            onCancel={() => setAdding(false)}
          />
        </div>
      )}

      {MASTERS.length === 0 && !adding && <div className={`${card} text-sm text-zinc-400`}>Мастеров нет. Добавьте первого.</div>}

      {MASTERS.map((m) => (
        <MasterCard key={m.id} master={m} grades={grades} onSave={save} onDelete={() => remove(m)} />
      ))}
    </div>
  )
}

function MasterCard({ master, grades, onSave, onDelete }) {
  const [open, setOpen] = useState(false)
  const workDays = DAYS.filter(({ d }) => master.schedule?.[d])

  return (
    <div className={card}>
      <div className="flex items-start gap-4">
        <img src={master.img || AVATAR_PLACEHOLDER} alt="" className="h-14 w-14 shrink-0 rounded-full border border-line object-cover" />
        <div className="min-w-0 flex-1">
          <div className="font-semibold text-white">{master.name}</div>
          <div className="text-sm text-zinc-400">
            {master.grade}
            {master.spec && `, ${master.spec}`}
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {workDays.length === 0 && <span className="text-xs text-zinc-500">Нет рабочих дней</span>}
            {workDays.map(({ d, label }) => (
              <span key={d} className="rounded-full bg-white/5 px-2.5 py-1 text-xs text-zinc-300">
                {label} {master.schedule[d].start}–{master.schedule[d].end}
              </span>
            ))}
          </div>
        </div>
        <div className="flex shrink-0 gap-2">
          <button onClick={() => setOpen((v) => !v)} className={btnSm}>
            {open ? 'Свернуть' : 'Изменить'}
          </button>
          <button onClick={onDelete} className={btnDanger}>
            Удалить
          </button>
        </div>
      </div>

      {open && (
        <div className="mt-4 border-t border-line pt-4">
          <MasterEditor
            initial={master}
            grades={grades}
            onSave={(d) => {
              onSave(d)
              setOpen(false)
            }}
            onCancel={() => setOpen(false)}
          />
        </div>
      )}
    </div>
  )
}

function MasterEditor({ initial, grades, onSave, onCancel }) {
  const [d, setD] = useState({
    name: initial.name,
    grade: initial.grade,
    spec: initial.spec ?? '',
    experience: String(initial.experience ?? 0),
    img: initial.img === AVATAR_PLACEHOLDER ? '' : initial.img ?? '',
  })
  const [sched, setSched] = useState(() => toDraftSchedule(initial.schedule))
  const [error, setError] = useState('')

  const set = (k) => (e) => {
    setD((x) => ({ ...x, [k]: e.target.value }))
    setError('')
  }
  const setDay = (day, patch) => {
    setSched((s) => ({ ...s, [day]: { ...s[day], ...patch } }))
    setError('')
  }

  const submit = (e) => {
    e.preventDefault()
    if (d.name.trim().length < 2) return setError('Имя: минимум 2 символа')
    if (!d.grade.trim()) return setError('Укажите грейд (например, «Барбер»)')
    const exp = Number(d.experience)
    if (!Number.isInteger(exp) || exp < 0 || exp > 60) return setError('Опыт: целое число лет от 0 до 60')
    for (const { d: day, label } of DAYS) {
      const s = sched[day]
      if (s.on && (!s.start || !s.end || toMin(s.end) <= toMin(s.start))) {
        return setError(`${label}: время окончания должно быть позже начала`)
      }
    }
    onSave({
      ...initial,
      name: d.name.trim(),
      grade: d.grade.trim(),
      spec: d.spec.trim(),
      experience: exp,
      img: d.img.trim() || AVATAR_PLACEHOLDER,
      schedule: fromDraftSchedule(sched),
    })
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-12">
        <Field label="Имя и фамилия" className="sm:col-span-5">
          <input value={d.name} onChange={set('name')} className={inp} />
        </Field>
        <Field label="Грейд" className="sm:col-span-4">
          <input value={d.grade} onChange={set('grade')} list="admin-grades" className={inp} />
          <datalist id="admin-grades">
            {grades.map((g) => (
              <option key={g} value={g} />
            ))}
          </datalist>
        </Field>
        <Field label="Опыт, лет" className="sm:col-span-3">
          <input type="number" min="0" max="60" value={d.experience} onChange={set('experience')} className={inp} />
        </Field>
        <Field label="Специализация" className="sm:col-span-12">
          <input value={d.spec} onChange={set('spec')} placeholder="Например: Fade, борода" className={inp} />
        </Field>
        <Field label="Ссылка на фото (необязательно)" className="sm:col-span-12">
          <input value={d.img} onChange={set('img')} placeholder="https://…" className={inp} />
        </Field>
      </div>

      <div>
        <span className="mb-2 block text-xs font-medium text-zinc-400">График работы</span>
        <div className="space-y-1.5">
          {DAYS.map(({ d: day, label }) => {
            const s = sched[day]
            return (
              <div key={day} className="flex flex-wrap items-center gap-3">
                <label className="flex w-20 cursor-pointer items-center gap-2 text-sm text-zinc-200">
                  <input type="checkbox" checked={s.on} onChange={(e) => setDay(day, { on: e.target.checked })} className="h-4 w-4 accent-[#D97706]" />
                  {label}
                </label>
                {s.on ? (
                  <div className="flex items-center gap-2">
                    <input type="time" value={s.start} onChange={(e) => setDay(day, { start: e.target.value })} className={`${inp} !w-28`} />
                    <span className="text-zinc-500">—</span>
                    <input type="time" value={s.end} onChange={(e) => setDay(day, { end: e.target.value })} className={`${inp} !w-28`} />
                  </div>
                ) : (
                  <span className="text-sm text-zinc-500">выходной</span>
                )}
              </div>
            )
          })}
        </div>
      </div>

      <ErrorText>{error}</ErrorText>

      <div className="flex gap-2">
        <button type="button" onClick={onCancel} className={btnSm}>
          Отмена
        </button>
        <button type="submit" className="btn-accent !px-4 !py-1.5 text-sm">
          Сохранить
        </button>
      </div>
    </form>
  )
}
