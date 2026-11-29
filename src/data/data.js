const U = (id, w = 900) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`

export const SHOP = {
  name: 'BLADE & CRAFT',
  address: 'ул. Большая Никитская, 21, стр. 2',
  city: 'Москва',
  phone: '+7 (495) 123-45-67',
  rating: 4.9,
  reviews: 1280,
  hours: [
    { days: 'Пн — Пт', time: '10:00 — 22:00' },
    { days: 'Сб', time: '10:00 — 21:00' },
    { days: 'Вс', time: '11:00 — 20:00' },
  ],
  socials: { instagram: '#', telegram: '#', whatsapp: '#' },
}

// ───── Админ-панель ─────
// Внимание: пароль лежит в клиентском коде, это защита «от случайного клика», а не настоящая авторизация.
// Для продакшена нужен бэкенд.
export const ADMIN_PASSWORD = 'admin123'

// ───── Настройки онлайн-записи ─────
export const BOOKING_DAYS = 14 // на сколько дней вперёд можно записаться
export const SLOT_STEP = 30 // шаг сетки времени, минут
export const BOOKING_LEAD_MIN = 30 // нельзя записаться на время, которое начнётся раньше чем через N минут

export const NAV = [
  { id: 'home', label: 'Главная' },
  { id: 'services', label: 'Услуги и цены' },
  { id: 'masters', label: 'Мастера' },
  { id: 'gallery', label: 'Галерея' },
  { id: 'contacts', label: 'Контакты' },
]

export const HERO_IMG = U('photo-1503951914875-452162b0f3f1', 1800)

/* ───────── Исходные данные (используются при первом запуске и при сбросе) ───────── */

const DEFAULT_SERVICES = [
  {
    category: 'Стрижки',
    items: [
      { name: 'Мужская стрижка', desc: 'Консультация, мытьё головы, стрижка и укладка стайлингом.', duration: 60, price: 2500 },
      { name: 'Стрижка машинкой', desc: 'Однородная длина или fade-переход под насадку.', duration: 40, price: 1800 },
      { name: 'Fade / Скин-фейд', desc: 'Точный переход «в ноль», детальная проработка контура.', duration: 70, price: 3000 },
      { name: 'Детская стрижка', desc: 'Для юных джентльменов до 12 лет.', duration: 40, price: 1600 },
    ],
  },
  {
    category: 'Борода',
    items: [
      { name: 'Моделирование бороды', desc: 'Форма, контуры, уход маслом и бальзамом.', duration: 40, price: 1800 },
      { name: 'Королевское бритьё', desc: 'Опасная бритва, горячие полотенца, масла для кожи.', duration: 45, price: 2200 },
      { name: 'Оформление усов', desc: 'Коррекция формы и длины, воск для укладки.', duration: 20, price: 900 },
    ],
  },
  {
    category: 'Комплексы',
    items: [
      { name: 'Классика', desc: 'Стрижка + моделирование бороды. Наш бестселлер.', duration: 90, price: 4000 },
      { name: 'BLADE Premium', desc: 'Стрижка, королевское бритьё, массаж головы, уход за кожей.', duration: 120, price: 5800 },
      { name: 'Отец + Сын', desc: 'Две стрижки в одно время у двух мастеров.', duration: 60, price: 3800 },
    ],
  },
]

// График: ключ — день недели по JS: 0 = Вс, 1 = Пн, … 6 = Сб. Нет ключа — выходной.
const WEEKDAYS = (start, end, days) => Object.fromEntries(days.map((d) => [d, { start, end }]))

const DEFAULT_MASTERS = [
  {
    id: 'artem',
    name: 'Артём Волков',
    grade: 'Топ-барбер',
    experience: 9,
    spec: 'Fade, классические стрижки',
    img: U('photo-1599351431202-1e0f0137899a', 700),
    // Пн–Пт 10–22, Сб 10–21, Вс выходной
    schedule: { ...WEEKDAYS('10:00', '22:00', [1, 2, 3, 4, 5]), ...WEEKDAYS('10:00', '21:00', [6]) },
  },
  {
    id: 'igor',
    name: 'Игорь Левин',
    grade: 'Топ-барбер',
    experience: 7,
    spec: 'Королевское бритьё, борода',
    img: U('photo-1621605815971-fbc98d665033', 700),
    // Вт–Пт 12–22, Сб 10–21, Вс 11–20, Пн выходной
    schedule: {
      ...WEEKDAYS('12:00', '22:00', [2, 3, 4, 5]),
      ...WEEKDAYS('10:00', '21:00', [6]),
      ...WEEKDAYS('11:00', '20:00', [0]),
    },
  },
  {
    id: 'maxim',
    name: 'Максим Орлов',
    grade: 'Барбер',
    experience: 4,
    spec: 'Современные укладки, текстура',
    img: U('photo-1622286342621-4bd786c2447c', 700),
    // Пн, Ср, Пт 10–22, Сб 10–21
    schedule: { ...WEEKDAYS('10:00', '22:00', [1, 3, 5]), ...WEEKDAYS('10:00', '21:00', [6]) },
  },
  {
    id: 'denis',
    name: 'Денис Громов',
    grade: 'Барбер',
    experience: 3,
    spec: 'Машинка, детские стрижки',
    img: U('photo-1605497788044-5a32c7078486', 700),
    // Чт–Пт 10–22, Сб 10–21, Вс 11–20
    schedule: {
      ...WEEKDAYS('10:00', '22:00', [4, 5]),
      ...WEEKDAYS('10:00', '21:00', [6]),
      ...WEEKDAYS('11:00', '20:00', [0]),
    },
  },
]

// Заглушка для мастера без фото
const AVATAR_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#27272a"/><circle cx="50" cy="38" r="16" fill="#52525b"/><path d="M18 92c2-20 16-30 32-30s30 10 32 30z" fill="#52525b"/></svg>'
export const AVATAR_PLACEHOLDER = `data:image/svg+xml;utf8,${encodeURIComponent(AVATAR_SVG)}`

/* ───────── Каталог в localStorage ─────────
   SERVICES и MASTERS — это изменяемые массивы: админка правит их «на месте» и
   сохраняет в localStorage, поэтому все компоненты, которые импортируют их
   из '../data', видят актуальные данные без изменений в их коде.
   После сохранения App перерисовывает страницу (см. subscribeCatalog). */

const LS_SERVICES = 'blade_craft_services_v1'
const LS_MASTERS = 'blade_craft_masters_v1'

const clone = (v) => JSON.parse(JSON.stringify(v))

function readLS(key) {
  try {
    const v = JSON.parse(localStorage.getItem(key))
    return Array.isArray(v) ? v : null
  } catch {
    return null
  }
}

function writeLS(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* приватный режим или переполнение — изменения живут до перезагрузки */
  }
}

export const SERVICES = []
export const MASTERS = []

function loadCatalog() {
  SERVICES.splice(0, SERVICES.length, ...(readLS(LS_SERVICES) ?? clone(DEFAULT_SERVICES)))
  MASTERS.splice(0, MASTERS.length, ...(readLS(LS_MASTERS) ?? clone(DEFAULT_MASTERS)))
}
loadCatalog()

const listeners = new Set()
const emit = () => listeners.forEach((fn) => fn())

export function subscribeCatalog(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function setServices(next) {
  SERVICES.splice(0, SERVICES.length, ...next)
  writeLS(LS_SERVICES, SERVICES)
  emit()
}

export function setMasters(next) {
  MASTERS.splice(0, MASTERS.length, ...next)
  writeLS(LS_MASTERS, MASTERS)
  emit()
}

export function resetCatalog() {
  setServices(clone(DEFAULT_SERVICES))
  setMasters(clone(DEFAULT_MASTERS))
}

// Изменения из другой вкладки браузера
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === LS_SERVICES || e.key === LS_MASTERS) {
      loadCatalog()
      emit()
    }
  })
}

export const GALLERY = [
  { id: 1, src: U('photo-1585747860715-2ba37e788b70', 1400), alt: 'Рабочее место барбера', tall: true },
  { id: 2, src: U('photo-1512690459411-b9245aed614b', 1400), alt: 'Свежая стрижка' },
  { id: 3, src: U('photo-1517832606299-7ae9b720a186', 1400), alt: 'Интерьер барбершопа' },
  { id: 4, src: U('photo-1503951914875-452162b0f3f1', 1400), alt: 'Мастер за работой', tall: true },
  { id: 5, src: U('photo-1493256338651-d82f7acb2b38', 1400), alt: 'Лофт-интерьер' },
  { id: 6, src: U('photo-1621605815971-fbc98d665033', 1400), alt: 'Fade-стрижка' },
  { id: 7, src: U('photo-1599351431202-1e0f0137899a', 1400), alt: 'Моделирование бороды' },
  { id: 8, src: U('photo-1622286342621-4bd786c2447c', 1400), alt: 'Укладка' },
]
