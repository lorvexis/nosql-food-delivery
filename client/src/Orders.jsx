import React, { useState, useEffect } from 'react'
import {
  Clock3,
  ArrowLeft,
  RotateCcw,
  Check,
  ReceiptText,
  ChevronRight,
} from 'lucide-react'
import { money, shortId, api, dateLabel, steps } from './lib'
import { Totals } from './Checkout'

export default function Orders({ id, repeat }) {
  const [data, set] = useState(null),
    [error, report] = useState(''),
    [busy, wait] = useState(false)
  const route = id ? 'orders/' + id : 'orders'
  function load() {
    report('')
    api(route)
      .then(set)
      .catch((e) => report(e.message))
  }
  useEffect(load, [route])
  async function advance() {
    wait(true)
    report('')
    try {
      set(await api(route + '/status', 'PATCH', { status: data.status }))
    } catch (e) {
      report(e.message)
    } finally {
      wait(false)
    }
  }
  if (error)
    return (
      <div className="empty">
        <p role="alert">{error}</p>
        <button className="primary" onClick={load}>
          Обновить
        </button>
      </div>
    )
  if (!data) return <p className="empty">Загрузка…</p>
  if (!id)
    return (
      <section className="history">
        <a className="back" href="#/">
          <ArrowLeft size={18} />
          Рестораны
        </a>
        <h1>Мои заказы</h1>
        {!data.length && (
          <div className="empty">
            <ReceiptText size={50} />
            <h3>Здесь появятся ваши заказы</h3>
            <a className="primary" href="#/">
              Выбрать ресторан
            </a>
          </div>
        )}
        {data.map((o) => (
          <article key={o._id}>
            <a href={'#/orders/' + o._id}>
              <img src={o.lines[0].photo} alt="" />
              <div className="grow">
                <h3>{o.restaurantName}</h3>
                <small>
                  № {shortId(o)} · {dateLabel(o.placedAt)}
                </small>
                <strong>
                  {o.status} · {money(o.total)}
                </strong>
              </div>
              <ChevronRight />
            </a>
            <button className="soft" onClick={() => repeat(o)}>
              <RotateCcw size={16} />
              Повторить заказ
            </button>
          </article>
        ))}
      </section>
    )
  const current = steps.indexOf(data.status)
  return (
    <section className="tracking">
      <a className="back" href="#/orders">
        <ArrowLeft size={18} />
        Мои заказы
      </a>
      <h1>Заказ № {shortId(data)}</h1>
      <p>
        {data.restaurantName} · {dateLabel(data.placedAt)}
      </p>
      <div className="trackbox">
        <h2>{current === 3 ? 'Заказ доставлен!' : 'Заказ в работе'}</h2>
        <p className="flex gap-2 items-center">
          <Clock3 size={17} />
          {current === 3
            ? 'Приятного аппетита!'
            : 'Время доставки: ' + data.eta + ' мин'}
        </p>
        <ol>
          {steps.map((s, n) => (
            <li key={s} className={n <= current ? 'on' : ''}>
              <span>{n <= current ? <Check size={18} /> : n + 1}</span>
              {s}
            </li>
          ))}
        </ol>
        {current < 3 ? (
          <button className="primary" disabled={busy} onClick={advance}>
            Следующий статус · демо <ChevronRight size={18} />
          </button>
        ) : (
          <button className="primary" onClick={() => repeat(data)}>
            <RotateCcw size={18} />
            Повторить заказ
          </button>
        )}
      </div>
      <h3>Доставка</h3>
      <p>
        {data.address} ·{' '}
        {data.payment === 'cash' ? 'Наличными курьеру' : 'Тестовая карта'}
        {data.leaveAtDoor ? ' · Оставить у двери' : ''}
      </p>
      {data.comment && <p>{data.comment}</p>}
      <h3>Состав заказа</h3>
      {data.lines.map((l) => (
        <div className="receipt" key={l.sku + l.option}>
          <img src={l.photo} alt="" />
          <div className="grow">
            {l.name} × {l.qty}
            <small>{l.optionName}</small>
          </div>
          {money(l.qty * l.price)}
        </div>
      ))}
      <Totals bill={data} />
    </section>
  )
}
