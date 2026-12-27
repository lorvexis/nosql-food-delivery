import React, { useEffect, useState, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Search,
  MapPin,
  ShoppingBag,
  ChevronDown,
  ReceiptText,
  X,
} from 'lucide-react'
import '@fontsource-variable/manrope'
import './style.css'
import { useStored, api, navigate, priceFor, money } from './lib'
import { Modal, Item, Address, Cart } from './Checkout'
import { Catalog, Menu } from './Catalog'
import Orders from './Orders'

const defaults = { cat: '', sort: 'По умолчанию', liked: false, free: false }
const empty = { lines: [], restaurantId: null }
const uuid = () =>
  crypto.randomUUID?.() ||
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) =>
    n.toString(16).padStart(2, '0'),
  ).join('')
const makeCart = (restaurantId, lines) => ({
  restaurantId,
  lines,
  requestId: uuid(),
})
const path = () => location.hash.slice(2).split('/')
function App() {
  const [route, setRoute] = useState(path)
  const [page, id] = route
  const [catalog, load] = useState(null),
    [error, fail] = useState('')
  const [filters, filter] = useState(defaults),
    [q, search] = useState('')
  const [address, save] = useStored('address', 'пр. Кабанбай батыра, 53')
  const [cart, store] = useStored('cart', empty),
    [favs, mark] = useStored('favs', [])
  const [modal, open] = useState(null),
    [toast, say] = useState('')
  const timer = useRef()
  function notify(text) {
    say(text)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => say(''), 2100)
  }
  const close = () => open(null)
  useEffect(() => {
    api('restaurants')
      .then(load)
      .catch(() =>
        fail('Не удалось загрузить меню. Проверьте подключение к серверу.'),
      )
    function go() {
      setRoute(path())
      close()
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', go)
    return () => window.removeEventListener('hashchange', go)
  }, [])
  const restaurant = catalog?.find((r) => r._id === id)
  const shop = catalog?.find((r) => r._id === cart.restaurantId)
  const lines = cart.lines.flatMap((l) => {
    const item = shop?.menu.find((i) => i.sku === l.sku)
    return item?.options[l.option]
      ? [{ ...item, ...l, price: priceFor(item, l.option) }]
      : []
  })
  const total = lines.reduce((s, l) => s + l.qty * l.price, 0)
  const reset = () => {
    search('')
    filter(defaults)
  }
  function replace(next) {
    if (cart.lines.length) open({ type: 'replace', next })
    else {
      store(next)
      open({ type: 'cart' })
    }
  }
  function add(line) {
    if (cart.lines.length && cart.restaurantId !== id)
      return replace(makeCart(id, [line]))
    const next = cart.lines.map((l) => ({ ...l }))
    const existing = next.find(
      (l) => l.sku === line.sku && l.option === line.option,
    )
    if (existing && line.qty + existing.qty > 10) {
      close()
      return notify('Максимум 10 порций одной позиции')
    }
    if (existing) existing.qty += line.qty
    else next.push(line)
    store(makeCart(id, next))
    open({ type: 'cart' })
  }
  function edit(index, qty) {
    const updated = lines
      .map((l, i) => ({
        sku: l.sku,
        option: l.option,
        qty: i === index ? qty : l.qty,
      }))
      .filter((l) => l.qty > 0)
    store(updated.length ? makeCart(cart.restaurantId, updated) : empty)
  }
  function repeat(o) {
    const r = catalog.find((i) => i._id === o.restaurantId)
    if (
      !o.lines.every((l) =>
        r?.menu.some(
          (i) => i.available && i.sku === l.sku && i.options[l.option],
        ),
      )
    )
      return notify('Некоторые блюда больше недоступны')
    replace(
      makeCart(
        o.restaurantId,
        o.lines.map(({ sku, qty, option }) => ({ sku, qty, option })),
      ),
    )
  }
  const toggle = (key) =>
    mark(favs.includes(key) ? favs.filter((k) => k !== key) : [...favs, key])
  const menu = page === 'restaurant' && restaurant
  const titles = {
    item: modal?.item?.name,
    cart: 'Корзина',
    address: 'Адрес доставки',
    replace: 'Заменить корзину?',
  }
  return (
    <>
      <header>
        <div className="wrap navigation">
          <a className="brand" href="#/" onClick={reset}>
            <img src="/vilka.svg" alt="" />
            Вилка
          </a>
          <button
            className="location"
            onClick={() => open({ type: 'address' })}
          >
            <MapPin size={20} />
            <span>{address || 'Указать адрес'}</span>
            <ChevronDown size={16} />
          </button>
          <div className="search">
            <Search size={21} />
            <input
              type="search"
              aria-label="Поиск"
              placeholder={menu ? 'Поиск по меню' : 'Найти ресторан или блюдо'}
              value={q}
              onChange={(e) => {
                if (page === 'orders') navigate('/')
                if (!menu) filter(defaults)
                search(e.target.value)
              }}
            />
            {q && (
              <button aria-label="Очистить" onClick={() => search('')}>
                <X size={18} />
              </button>
            )}
          </div>
          <a
            className="ordersLink"
            aria-label="Мои заказы"
            href="#/orders"
            onClick={reset}
          >
            <ReceiptText size={21} />
            <span>Мои заказы</span>
          </a>
          <button
            className="cartBtn"
            aria-label="Корзина"
            disabled={!catalog}
            onClick={() => open({ type: 'cart' })}
          >
            <ShoppingBag size={20} />
            <span>{total ? money(total) : 'Корзина'}</span>
            {!!total && <i>{lines.reduce((s, l) => s + l.qty, 0)}</i>}
          </button>
        </div>
      </header>
      <main className="wrap">
        {error || catalog?.length === 0 ? (
          <div className="empty">
            {error || 'Меню пока пусто. Запустите npm run seed.'}
            <button className="primary" onClick={() => location.reload()}>
              Обновить
            </button>
          </div>
        ) : !catalog ? (
          <div className="empty">Загружаем меню…</div>
        ) : page === 'orders' ? (
          <Orders key={id || 'all'} id={id} repeat={repeat} />
        ) : menu ? (
          <Menu
            key={id}
            r={restaurant}
            q={q}
            resetQuery={() => search('')}
            pick={(item) => open({ type: 'item', item })}
          />
        ) : (
          <Catalog
            restaurants={catalog}
            q={q}
            resetQuery={() => search('')}
            favs={favs}
            toggle={toggle}
            notify={notify}
            filters={filters}
            setFilters={filter}
          />
        )}
      </main>
      {modal && (
        <Modal
          key={modal.type}
          title={titles[modal.type]}
          close={close}
          drawer={modal.type === 'cart'}
        >
          {modal.type === 'address' && (
            <Address
              value={address}
              save={(v) => {
                save(v)
                close()
                notify('Адрес сохранён')
              }}
            />
          )}
          {modal.type === 'item' && <Item item={modal.item} add={add} />}
          {modal.type === 'cart' && (
            <Cart
              lines={lines}
              restaurant={shop}
              edit={edit}
              address={address}
              saveAddress={save}
              requestId={cart.requestId}
              close={close}
              complete={(order) => {
                store(empty)
                reset()
                close()
                navigate('/orders/' + order._id)
              }}
            />
          )}
          {modal.type === 'replace' && (
            <div className="padded">
              <h2>Заменить корзину?</h2>
              <p>
                В корзине уже есть блюда. Если продолжить, они будут заменены
                новыми позициями по текущим ценам.
              </p>
              <button
                className="primary w-full"
                onClick={() => {
                  store(modal.next)
                  open({ type: 'cart' })
                }}
              >
                Заменить
              </button>
              <button className="soft w-full mt-2" onClick={close}>
                Отмена
              </button>
            </div>
          )}
        </Modal>
      )}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </>
  )
}
createRoot(document.getElementById('root')).render(<App />)
