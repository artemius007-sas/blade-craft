import { MASTERS, BOOKING_DAYS, SLOT_STEP, BOOKING_LEAD_MIN } from '../data'

const STORAGE_KEY = 'blade_craft_bookings_v1'

/* ───────── Даты и время ───────── */

export const pad = (n) => String(n).padStart(2, '0')

// 'YYYY-MM-DD' по локальному времени (toISOString сдвигает дату из-за UTC)
export const toKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const parseKey = (k) => {
  const [y, m, d] = k.split('-').map(Number)
  return new Date(y, m - 1, d)
}
export const toMin = (t) => {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}
export const fromMin = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`

export function getDays(count = BOOKING_DAYS) {
  const t = new Date()
  return Array.from({ length: count }, (_, i) => toKey(new Date(t.getFullYear(), t.getMonth(), t.getDate() + i)))
}

/* ───────── Форматирование ───────── */

export const formatPrice = (n) => `${n.toLocaleString('ru-RU')} ₽`

export function formatDuration(min) {
  const h = Math.floor(min / 60)
  const m = min % 60
  if (!h) return `${m} мин`
  return m ? `${h} ч ${m} мин` : `${h} ч`
}

export function plural(n, [one, few, many]) {
  const a = Math.abs(n) % 100
  const b = a % 10
  if (a > 10 && a < 20) return many
  if (b > 1 && b < 5) return few
  if (b === 1) return one
  return many
}

const fmtShortWeekday = new Intl.DateTimeFormat('ru-RU', { weekday: 'short' })
const fmtMonthShort = new Intl.DateTimeFormat('ru-RU', { month: 'short' })
const fmtLong = new Intl.DateTimeFormat('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' })

export const weekdayShort = (key) => fmtShortWeekday.format(parseKey(key))
export const monthShort = (key) => fmtMonthShort.format(parseKey(key)).replace('.', '')
export const dayNumber = (key) => parseKey(key).getDate()
export const longDate = (key) => fmtLong.format(parseKey(key))

export function relativeDate(key) {
  const today = toKey(new Date())
  const tomorrow = toKey(new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate() + 1))
  if (key === today) return 'сегодня'
  if (key === tomorrow) return 'завтра'
  return longDate(key)
}

/* ───────── Телефон: маска +7 (XXX) XXX-XX-XX ───────── */

// Достаёт до 10 цифр номера без кода страны
export function extractPhoneDigits(raw) {
  let d = raw.replace(/\D/g, '')
  if (d.startsWith('7') || d.startsWith('8')) d = d.slice(1)
  return d.slice(0, 10)
}

export function formatPhoneDigits(d) {
  if (!d.length) return ''
  let out = `+7 (${d.slice(0, 3)}`
  if (d.length >= 3) out += ')'
  if (d.length > 3) out += ` ${d.slice(3, 6)}`
  if (d.length > 6) out += `-${d.slice(6, 8)}`
  if (d.length > 8) out += `-${d.slice(8, 10)}`
  return out
}

// Обработчик onChange: корректно работает со Backspace (не «застревает» на скобке или дефисе)
export function maskPhone(raw, prev) {
  const next = formatPhoneDigits(extractPhoneDigits(raw))
  if (raw.length < prev.length && next === prev) {
    return formatPhoneDigits(extractPhoneDigits(prev).slice(0, -1))
  }
  return next
}

/* ───────── Хранилище (localStorage) ───────── */

export function loadBookings() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY))
    return Array.isArray(data) ? data : []
  } catch {
    return []
  }
}

export function saveBookings(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
  } catch {
    /* приватный режим или переполнение — запись просто не сохранится */
  }
}

/* ───────── Тестовые занятые записи ─────────
   Привязаны к ближайшему рабочему дню мастера, поэтому всегда попадают
   в окно из 14 дней, а не «протухают». В localStorage не пишутся. */
const DEMO_SEEDS = [
  { masterId: 'artem', fromDay: 1, time: '14:30', duration: 60, name: 'Демо' }, // 14:30–15:30
  { masterId: 'igor', fromDay: 1, time: '12:00', duration: 45, name: 'Демо' }, // 12:00–12:45
  { masterId: 'artem', fromDay: 2, time: '11:00', duration: 90, name: 'Демо' }, // 11:00–12:30
]

export function getDemoBookings() {
  const days = getDays()
  return DEMO_SEEDS.flatMap((s, i) => {
    const master = MASTERS.find((m) => m.id === s.masterId)
    const date = days.slice(s.fromDay).find((k) => master?.schedule[parseKey(k).getDay()])
    if (!date) return []
    return [{ id: `demo-${i}`, demo: true, masterId: s.masterId, date, time: s.time, duration: s.duration, name: s.name }]
  })
}

export const allBookings = () => [...getDemoBookings(), ...loadBookings()]

/* ───────── Расчёт слотов ───────── */

function masterSlots(master, dateKey, duration, bookings, now) {
  const hours = master.schedule[parseKey(dateKey).getDay()]
  if (!hours) return []

  const start = toMin(hours.start)
  const end = toMin(hours.end)
  const isToday = dateKey === toKey(now)
  const nowMin = now.getHours() * 60 + now.getMinutes()

  const busy = bookings
    .filter((b) => b.masterId === master.id && b.date === dateKey)
    .map((b) => [toMin(b.time), toMin(b.time) + b.duration])

  const slots = []
  for (let t = start; t < end; t += SLOT_STEP) {
    const fits = t + duration <= end // услуга должна закончиться до конца смены
    const past = isToday && t < nowMin + BOOKING_LEAD_MIN
    const clash = busy.some(([s, e]) => t < e && s < t + duration) // пересечение интервалов
    slots.push({ time: fromMin(t), free: fits && !past && !clash, masterId: master.id })
  }
  return slots
}

/**
 * Слоты на день для мастера или для 'any'.
 * Возвращает [{ time, free, masterIds }], где masterIds — кто свободен в это время.
 */
export function getSlots(masterId, dateKey, duration, bookings, now = new Date()) {
  const list = masterId === 'any' ? MASTERS : MASTERS.filter((m) => m.id === masterId)
  const map = new Map()
  for (const m of list) {
    for (const s of masterSlots(m, dateKey, duration, bookings, now)) {
      const row = map.get(s.time) ?? { time: s.time, free: false, masterIds: [] }
      if (s.free) {
        row.free = true
        row.masterIds.push(m.id)
      }
      map.set(s.time, row)
    }
  }
  return [...map.values()].sort((a, b) => toMin(a.time) - toMin(b.time))
}

// Ближайшее свободное окно в пределах окна записи
export function findNextSlot(masterId, duration, bookings, now = new Date()) {
  for (const dateKey of getDays()) {
    const slot = getSlots(masterId, dateKey, duration, bookings, now).find((s) => s.free)
    if (slot) return { dateKey, time: slot.time }
  }
  return null
}
