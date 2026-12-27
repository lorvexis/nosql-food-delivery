import React, { useEffect, useState, useRef } from 'react'
import {
  X,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  ChevronRight,
  ArrowLeft,
  MapPin,
  Banknote,
  CreditCard,
} from 'lucide-react'
import { money, priceFor, api, navigate } from './lib'
import { calculate } from '../../pricing'

export function Modal({ title, close, children, drawer = false }) {
  const dialog = useRef()
  useEffect(() => {
    const el = dialog.current
    el.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      el.close()
      document.body.style.overflow = ''
    }
  }, [])
  return (
    <dialog
      ref={dialog}
      className={drawer ? 'drawer' : ''}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === dialog.current) close()
      }}
    >
      <div className="panel">
        <button className="close" aria-label="Закрыть" onClick={close}>
          <X size={20} />
        </button>
        {children}
      </div>
    </dialog>
  )
}

export function Address({ value, save }) {
  const [text, set] = useState(value)
  return (
    <form
      className="padded"
      onSubmit={(e) => {
        e.preventDefault()
        if (text.trim().length >= 5) save(text.trim())
      }}
    >
      <h2>Куда доставить?</h2>
      <p>Астана</p>
      <label className="field">
        Улица, дом и квартира
        <input
          autoFocus
          required
          maxLength={160}
          placeholder="Например, ул. Сауран, 12"
          value={text}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      <button className="primary w-full" disabled={text.trim().length < 5}>
        Сохранить адрес
      </button>
    </form>
  )
}

function Quantity({ qty, change }) {
  return (
    <div className="counter">
      <button
        type="button"
        aria-label="Уменьшить"
        onClick={() => change(qty - 1)}
      >
        <Minus size={17} />
      </button>
      {qty}
      <button
        type="button"
        aria-label="Увеличить"
        disabled={qty >= 10}
        onClick={() => change(qty + 1)}
      >
        <Plus size={17} />
      </button>
    </div>
  )
}

export function Item({ item, add }) {
  const [option, choose] = useState(0),
    [qty, set] = useState(1)
  return (
    <>
      <img className="largeFood" src={item.photo} alt={item.name} />
      <div className="padded">
        <h2>{item.name}</h2>
        <small>{item.weight}</small>
        <p>{item.description}</p>
        <h4>Дополнительно</h4>
        {item.options.map((o, n) => (
          <label className="choice" key={n}>
            <input
              type="radio"
              name="extra"
              checked={option === n}
              onChange={() => choose(n)}
            />
            {o.name}
            <span>{o.extra ? '+' + money(o.extra) : ''}</span>
          </label>
        ))}
        <div className="flex gap-3 mt-6">
          <Quantity qty={qty} change={(n) => set(Math.max(1, n))} />
          <button
            className="primary grow"
            onClick={() => add({ sku: item.sku, option, qty })}
          >
            Добавить · {money(priceFor(item, option) * qty)}
          </button>
        </div>
      </div>
    </>
  )
}

export function Totals({ bill }) {
  return (
    <div className="totals">
      <div>
        Блюда<span>{money(bill.subtotal)}</span>
      </div>
      {bill.discount > 0 && (
        <div className="free">
          Скидка 10%<span>−{money(bill.discount)}</span>
        </div>
      )}
      <div>
        Доставка<span>{bill.fee ? money(bill.fee) : 'Бесплатно'}</span>
      </div>
      <div>
        Сервисный сбор<span>{money(bill.service)}</span>
      </div>
      <div>
        Итого<span>{money(bill.total)}</span>
      </div>
    </div>
  )
}

export function Cart({
  lines,
  restaurant,
  edit,
  address,
  saveAddress,
  complete,
  close,
  requestId,
}) {
  const [checkout, proceed] = useState(false),
    [draft, setDraft] = useState(''),
    [promo, apply] = useState(''),
    [problem, fail] = useState('')
  const [payment, pay] = useState('card'),
    [comment, write] = useState(''),
    [door, leave] = useState(false)
  const [number, type] = useState(''),
    [busy, wait] = useState(false),
    [error, report] = useState('')
  const basketRef = useRef()
  useEffect(() => {
    basketRef.current?.closest('dialog')?.scrollTo(0, 0)
  }, [checkout])
  const bill = calculate(lines, restaurant?.fee || 0, promo)
  const testNumber = '4242 4242 4242 4242'
  async function submit(e) {
    e.preventDefault()
    if (busy) return
    if (address.trim().length < 5) return report('Укажите улицу и номер дома')
    if (payment === 'card' && number !== testNumber)
      return report('Используйте только тестовую карту 4242 4242 4242 4242')
    report('')
    wait(true)
    try {
      const order = await api('orders', 'POST', {
        restaurantId: restaurant._id,
        requestId,
        lines: lines.map(({ sku, qty, option }) => ({ sku, qty, option })),
        total: bill.total,
        promo,
        address: address.trim(),
        comment,
        payment,
        leaveAtDoor: door,
      })
      complete(order)
    } catch (e) {
      report(e.message)
      wait(false)
    }
  }
  if (!lines.length)
    return (
      <div className="empty">
        <ShoppingBag size={54} />
        <h2>Корзина пуста</h2>
        <p>Выберите что-нибудь в меню</p>
        <button
          className="primary"
          onClick={() => {
            close()
            navigate('/')
          }}
        >
          К ресторанам
        </button>
      </div>
    )
  return (
    <div className="padded basket" ref={basketRef}>
      {checkout && (
        <button
          className="back"
          onClick={() => {
            proceed(false)
            report('')
          }}
        >
          <ArrowLeft size={18} />
          Корзина
        </button>
      )}
      <h2>{checkout ? 'Оформление заказа' : 'Корзина'}</h2>
      <p>
        {restaurant.name} · {restaurant.eta} мин
      </p>
      {!checkout ? (
        <>
          <div className="cartlist">
            {lines.map((l, i) => (
              <div className="cartrow" key={l.sku + l.option}>
                <img src={l.photo} alt="" />
                <div className="grow">
                  <strong>{l.name}</strong>
                  <small>{l.options[l.option].name}</small>
                  <div className="flex items-center justify-between mt-2">
                    <Quantity qty={l.qty} change={(n) => edit(i, n)} />
                    <strong>{money(l.price * l.qty)}</strong>
                  </div>
                </div>
                <button aria-label="Удалить блюдо" onClick={() => edit(i, 0)}>
                  <Trash2 size={18} />
                </button>
              </div>
            ))}
          </div>
          <form
            className="promo"
            onSubmit={(e) => {
              e.preventDefault()
              if (promo) {
                apply('')
                setDraft('')
                return
              }
              if (draft.trim().toUpperCase() === 'PROMO10') {
                apply('PROMO10')
                fail('')
              } else fail('Такого промокода нет')
            }}
          >
            <input
              aria-label="Промокод"
              placeholder="Промокод"
              disabled={!!promo}
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value)
                fail('')
              }}
            />
            <button>{promo ? 'Убрать' : 'Применить'}</button>
          </form>
          {problem && <p role="alert">{problem}</p>}
          <Totals bill={bill} />
          <button className="primary w-full" onClick={() => proceed(true)}>
            К оформлению <ChevronRight size={18} />
          </button>
        </>
      ) : (
        <form onSubmit={submit}>
          <label className="field">
            <span className="flex items-center gap-1">
              <MapPin size={17} />
              Тестовый адрес в Астане
            </span>
            <input
              required
              value={address}
              maxLength={160}
              onChange={(e) => saveAddress(e.target.value)}
            />
          </label>
          <label className="field">
            Комментарий курьеру
            <textarea
              maxLength={300}
              value={comment}
              onChange={(e) => write(e.target.value)}
              placeholder="Подъезд, этаж или ориентир"
            />
          </label>
          <h4>Способ оплаты</h4>
          <div className="pay">
            {[
              ['card', 'Картой', CreditCard],
              ['cash', 'Наличными', Banknote],
            ].map(([k, text, Icon]) => (
              <button
                type="button"
                key={k}
                aria-pressed={payment === k}
                onClick={() => {
                  pay(k)
                  report('')
                  if (k === 'cash') leave(false)
                }}
              >
                <Icon size={20} />
                {text}
              </button>
            ))}
          </div>
          {payment === 'card' ? (
            <>
              <label className="field">
                Только тестовая карта · без списания
                <input
                  inputMode="numeric"
                  autoComplete="off"
                  value={number}
                  placeholder={testNumber}
                  onChange={(e) =>
                    type(
                      e.target.value
                        .replace(/\D/g, '')
                        .slice(0, 16)
                        .replace(/(\d{4})(?=\d)/g, '$1 '),
                    )
                  }
                />
              </label>
              <button
                className="demo"
                type="button"
                onClick={() => {
                  type(testNumber)
                  report('')
                }}
              >
                Подставить тестовый номер
              </button>
              <label className="choice">
                <input
                  type="checkbox"
                  checked={door}
                  onChange={(e) => leave(e.target.checked)}
                />
                Оставить у двери
              </label>
            </>
          ) : (
            <p>Оплата при получении. Курьер передаст заказ лично.</p>
          )}
          <Totals bill={bill} />
          {error && <p role="alert">{error}</p>}
          <button className="primary w-full" disabled={busy}>
            {busy
              ? 'Создаём заказ…'
              : (payment === 'card' ? 'Оплатить ' : 'Оформить за ') +
                money(bill.total)}
          </button>
        </form>
      )}
    </div>
  )
}
