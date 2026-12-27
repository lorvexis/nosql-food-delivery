import { useState } from 'react'
export const money = (n) => new Intl.NumberFormat('ru-RU').format(n) + ' ₸'
export const priceFor = (item, option) =>
  item.price + item.options[option].extra
export const steps = ['Принят', 'Готовится', 'Курьер забрал', 'Доставлен']
export const shortId = (order) => order._id.slice(-6).toUpperCase()
export const dateLabel = (date) =>
  new Date(date).toLocaleString('ru-RU', {
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  })
export const navigate = (path) => {
  location.hash = path
}
export const matches = (value, q) =>
  value.toLowerCase().includes(q.trim().toLowerCase())
// An anonymous capability per browser isolates history on the public demo.
let session = localStorage.getItem('vilka.session')
if (!session) {
  session = Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('')
  localStorage.setItem('vilka.session', session)
}
export async function api(route, method = 'GET', body) {
  const response = await fetch('/api/' + route, {
    method,
    headers: { 'X-Vilka-Session': session, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const result = await response.json()
  if (!response.ok) throw new Error(result.error || 'Ошибка запроса')
  return result
}
export function useStored(key, initial) {
  const id = 'vilka.v1.' + key
  const [value, setValue] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(id)) ?? initial
    } catch {
      return initial
    }
  })
  return [
    value,
    (next) => {
      setValue(next)
      try {
        localStorage.setItem(id, JSON.stringify(next))
      } catch {}
    },
  ]
}
