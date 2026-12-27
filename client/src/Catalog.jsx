import React, { useState } from 'react'
import {
  Check,
  Copy,
  Heart,
  Clock3,
  Star,
  SlidersHorizontal,
  ChevronDown,
  LayoutGrid,
  ArrowLeft,
  Plus,
  SearchX,
  Bike,
  ChevronRight,
} from 'lucide-react'
import { money, matches, navigate } from './lib'

const slides = [
  {
    title: 'Скидка 10% на заказ',
    text: 'На все блюда по промокоду',
    image: 'hero',
    color: '#ffdf48',
  },
  {
    title: 'Доставка за 0 ₸',
    text: 'Пицца и десерты без доплаты за доставку',
    image: 'cat1',
    color: '#ffd7bb',
    action: 'Выбрать ресторан',
  },
  {
    title: 'Время для кофе',
    text: 'Начните день с капучино и круассана',
    image: 'cat5',
    color: '#c9edd7',
    action: 'Открыть меню',
  },
]
function Banner({ free, notify }) {
  const [i, slide] = useState(0)
  const touch = React.useRef(null)
  const [copied, copy] = useState(false)
  const s = slides[i]
  async function click() {
    if (i === 1) return free()
    if (i === 2) return navigate('/restaurant/brew')
    try {
      await navigator.clipboard.writeText('PROMO10')
      copy(true)
      setTimeout(() => copy(false), 2200)
    } catch {
      notify('Введите PROMO10 при оформлении')
    }
  }
  return (
    <section
      onTouchStart={(e) => {
        touch.current = e.touches[0].clientX
      }}
      onTouchEnd={(e) => {
        const dx = e.changedTouches[0].clientX - touch.current
        if (Math.abs(dx) > 48)
          slide((i + (dx > 0 ? slides.length - 1 : 1)) % slides.length)
      }}
      className={'banner slide' + i}
      style={{ background: s.color }}
    >
      <div className="pitch">
        <h1>{s.title}</h1>
        <p>{s.text}</p>
        <button onClick={click} className="code">
          {s.action || (copied ? 'Скопировано' : 'PROMO10')}
          {i ? (
            <ChevronRight size={17} />
          ) : copied ? (
            <Check size={17} />
          ) : (
            <Copy size={16} />
          )}
        </button>
      </div>
      <div className="art">
        <img alt="" src={'/food/' + s.image + '.webp'} />
        <svg
          className="scribble"
          viewBox="0 0 600 250"
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M97 64 71 42m39 11-6-24M88 80l-30-6M485 182l20 16m-3-32 29 8m-53 24 6 18" />
          <path d="M458 23q-3 19-20 21 19 1 21 20 3-20 20-21-18-4-21-20ZM86 163q-2 17-17 18 16 2 18 17 2-16 16-18-15-1-17-17Z" />
        </svg>
      </div>
      <button
        className="next"
        aria-label="Следующая акция"
        onClick={() => slide((i + 1) % slides.length)}
      >
        <ChevronRight size={21} />
      </button>
      <div className="dots">
        {slides.map((x, n) => (
          <button
            aria-label={x.title}
            key={n}
            aria-pressed={i === n}
            onClick={() => slide(n)}
          />
        ))}
      </div>
    </section>
  )
}
function Meta({ r }) {
  return (
    <div className="meta">
      <span>
        <Star size={16} fill="#ffbf00" stroke="#ffbf00" />
        {r.rating.toFixed(1)}
      </span>
      <b>·</b>
      {r.cuisine}
      <b>·</b>
      <span className={r.fee ? '' : 'free'}>
        {r.fee ? 'Доставка ' + money(r.fee) : 'Бесплатная доставка'}
      </span>
    </div>
  )
}
export function Catalog({
  restaurants,
  q,
  resetQuery,
  favs,
  toggle,
  notify,
  filters,
  setFilters,
}) {
  const { cat, sort, liked, free } = filters
  const change = (edits) => setFilters({ ...filters, ...edits })
  const [open, show] = useState(false)
  const sorters = {
    'По умолчанию': (a, b) => a.position - b.position,
    'По рейтингу': (a, b) => b.rating - a.rating,
    'Сначала быстрые': (a, b) => parseInt(a.eta) - parseInt(b.eta),
    'По цене доставки': (a, b) => a.fee - b.fee,
  }
  const visible = restaurants
    .filter(
      (r) =>
        (!cat || r.category === cat) &&
        (!liked || favs.includes(r._id)) &&
        (!free || r.fee === 0) &&
        [r.name, r.cuisine, r.category, ...r.menu.map((m) => m.name)].some(
          (s) => matches(s, q),
        ),
    )
    .sort(sorters[sort])
  const clear = () => {
    setFilters({ cat: '', sort: 'По умолчанию', liked: false, free: false })
    resetQuery()
  }
  return (
    <>
      {!q && (
        <Banner
          notify={notify}
          free={() => change({ cat: '', free: true, liked: false })}
        />
      )}
      <div className="categories no-scroll">
        <button aria-pressed={!cat} onClick={() => change({ cat: '' })}>
          <LayoutGrid size={21} />
          Все
        </button>
        {restaurants.map((r) => (
          <button
            key={r._id}
            aria-pressed={r.category === cat}
            onClick={() =>
              change({ cat: cat === r.category ? '' : r.category })
            }
          >
            <img src={'/food/cat' + r.position + '.webp'} alt="" />
            {r.category}
          </button>
        ))}
      </div>
      <div className="sectionhead">
        <h2>{q ? 'Результаты поиска' : liked ? 'Избранное' : 'Рестораны'}</h2>
        <div className="tools">
          <button
            className="tool"
            aria-label="Избранное"
            aria-pressed={liked}
            onClick={() => change({ liked: !liked })}
          >
            <Heart size={18} fill={liked ? 'currentColor' : 'none'} />
          </button>
          <button
            className="tool"
            aria-label="Сортировка и фильтры"
            aria-expanded={open}
            aria-pressed={free || sort !== 'По умолчанию'}
            onClick={() => show(!open)}
          >
            <SlidersHorizontal size={17} />
            <span>
              {free
                ? 'Бесплатная доставка'
                : sort === 'По умолчанию'
                  ? 'Фильтры'
                  : sort}
            </span>
            <ChevronDown size={15} />
          </button>
          {open && (
            <>
              <button
                aria-label="Закрыть фильтры"
                className="scrim"
                onClick={() => show(false)}
              />
              <div className="dropdown">
                <strong>Сортировка</strong>
                {Object.keys(sorters).map((s) => (
                  <button
                    key={s}
                    onClick={() => {
                      change({ sort: s })
                      show(false)
                    }}
                  >
                    {s}
                    {sort === s && <Check size={16} />}
                  </button>
                ))}
                <label>
                  <input
                    type="checkbox"
                    checked={free}
                    onChange={() => change({ free: !free })}
                  />
                  Бесплатная доставка
                </label>
                <button
                  onClick={() => {
                    clear()
                    show(false)
                  }}
                >
                  Сбросить всё
                </button>
              </div>
            </>
          )}
        </div>
      </div>
      {!visible.length && (
        <div className="empty">
          <SearchX size={46} />
          <h3>{liked ? 'Нет подходящих избранных' : 'Ничего не нашли'}</h3>
          <button className="primary" onClick={clear}>
            Показать все рестораны
          </button>
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-8">
        {visible.map((r) => {
          const found = q && r.menu.find((m) => matches(m.name, q))
          const like = favs.includes(r._id)
          return (
            <article className="restaurant" key={r._id}>
              <a href={'#/restaurant/' + r._id}>
                <div className="cover">
                  <img
                    src={found ? found.photo : r.menu[0].photo}
                    alt={r.name}
                  />
                  <span className="time">
                    <Clock3 size={15} />
                    {r.eta} мин
                  </span>
                </div>
                <h3>{r.name}</h3>
                <Meta r={r} />
                {found && (
                  <p className="match">
                    {found.name} · {money(found.price)}
                  </p>
                )}
              </a>
              <button
                className="like"
                aria-pressed={like}
                aria-label={'В избранное: ' + r.name}
                onClick={() => toggle(r._id)}
              >
                <Heart size={20} fill={like ? 'currentColor' : 'none'} />
              </button>
            </article>
          )
        })}
      </div>
    </>
  )
}
export function Menu({ r, q, pick, resetQuery }) {
  const [cat, select] = useState('')
  const items = r.menu.filter(
    (i) =>
      (!cat || i.category === cat) &&
      (!q ||
        matches(i.name, q) ||
        matches(r.name, q) ||
        matches(r.cuisine, q) ||
        matches(r.category, q)),
  )
  return (
    <>
      <a className="back" href="#/" onClick={resetQuery}>
        <ArrowLeft size={19} />
        Все рестораны
      </a>
      <section className="menuTop">
        <img src={r.menu[0].photo} alt="" />
        <div>
          <h1>{r.name}</h1>
          <Meta r={r} />
          <span className="flex items-center gap-2">
            <Bike size={19} />
            {r.eta} мин
          </span>
        </div>
      </section>
      <div className="tabs no-scroll">
        {['', ...new Set(r.menu.map((i) => i.category))].map((s) => (
          <button
            key={s}
            aria-pressed={cat === s}
            onClick={() => {
              select(s)
              resetQuery()
            }}
          >
            {s || 'Все блюда'}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {items.map((i) => (
          <button
            className="dish"
            key={i.sku}
            disabled={!i.available}
            onClick={() => pick(i)}
          >
            <img src={i.photo} alt={i.name} />
            <div>
              <h3>{i.name}</h3>
              <small>{i.weight}</small>
              <p>{i.description}</p>
              <footer>
                {money(i.price)}
                <span>
                  <Plus size={20} />
                </span>
              </footer>
            </div>
          </button>
        ))}
      </div>
      {!items.length && (
        <button
          className="primary"
          onClick={() => {
            select('')
            resetQuery()
          }}
        >
          Показать всё меню
        </button>
      )}
    </>
  )
}
