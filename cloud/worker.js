import { restaurants } from '../catalog.js'
import { receiptFor, text, reject } from '../checkout.js'

const files = STATIC_FILES
const stages = ['Принят', 'Готовится', 'Курьер забрал', 'Доставлен']
const json = (data, status = 200) =>
  Response.json(data, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  })
const present = (row) => ({
  ...JSON.parse(row.receipt),
  _id: row.id,
  status: stages[row.step],
})
async function handle(request, { DB }) {
  const url = new URL(request.url)
  const path = url.pathname
  const method = request.method
  if (!path.startsWith('/api/')) {
    const asset = files[path === '/' ? '/index.html' : path]
    if (!asset) return new Response('Not found', { status: 404 })
    const [type, encoded] = asset
    return new Response(
      method === 'HEAD'
        ? null
        : Uint8Array.from(atob(encoded), (x) => x.charCodeAt(0)),
      {
        headers: {
          'Content-Type': type,
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': type.startsWith('text/html')
            ? 'no-cache'
            : 'public,max-age=86400',
        },
      },
    )
  }
  if (method === 'GET' && path === '/api/restaurants') {
    const q = (url.searchParams.get('q') || '').toLowerCase()
    const category = url.searchParams.get('category')
    return json(
      restaurants.filter(
        (r) =>
          (!category || r.category === category) &&
          [r.name, r.category, r.cuisine, ...r.menu.map((m) => m.name)].some(
            (s) => s.toLowerCase().includes(q),
          ),
      ),
    )
  }
  if (method === 'GET' && path.startsWith('/api/restaurants/')) {
    const r = restaurants.find((x) => path === '/api/restaurants/' + x._id)
    return r ? json(r) : json({ error: 'Ресторан не найден' }, 404)
  }
  const token = request.headers.get('X-Vilka-Session') || ''
  if (!/^[0-9a-f]{48}$/.test(token)) reject('Откройте приложение заново', 401)
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(token),
  )
  const owner = btoa(String.fromCharCode(...new Uint8Array(digest)))
  const one = (id) =>
    DB.prepare('SELECT id,step,receipt FROM orders WHERE owner=? AND id=?')
      .bind(owner, id)
      .first()
  if (method === 'GET' && path === '/api/orders') {
    const rows = await DB.prepare(
      'SELECT id,step,receipt FROM orders WHERE owner=? ORDER BY placed DESC LIMIT 100',
    )
      .bind(owner)
      .all()
    return json(rows.results.map(present))
  }
  const match = path.match(/^\/api\/orders\/([a-f0-9-]{32,48})(\/status)?$/)
  if (method === 'GET' && match && !match[2]) {
    const order = await one(match[1])
    if (!order) reject('Заказ не найден', 404)
    return json(present(order))
  }
  if (!['POST', 'PATCH'].includes(method)) reject('Маршрут не найден', 404)
  if (
    !request.headers.get('content-type')?.startsWith('application/json') ||
    Number(request.headers.get('content-length')) > 32768
  )
    reject('Неверный формат запроса')
  const body = await request.json().catch(() => null)
  if (!body) reject('Нет данных')
  if (method === 'POST' && path === '/api/orders') {
    const id = text(body.requestId)
    if (!/^[0-9a-f-]{32,48}$/.test(id)) reject('Неверный номер запроса')
    const previous = await one(id)
    if (previous) return json(present(previous))
    const now = Date.now()
    const receipt = receiptFor(
      body,
      restaurants.find((r) => r._id === body.restaurantId),
      id,
    )
    receipt.placedAt = new Date(now).toISOString()
    await DB.prepare(
      'INSERT OR IGNORE INTO orders(owner,id,placed,step,receipt) VALUES(?,?,?,0,?)',
    )
      .bind(owner, id, now, JSON.stringify(receipt))
      .run()
    return json(present(await one(id)), 201)
  }
  if (method === 'PATCH' && match && match[2]) {
    const step = stages.indexOf(body.status)
    if (step < 0 || step >= stages.length - 1)
      reject('Недопустимый переход', 409)
    const row = await DB.prepare(
      'UPDATE orders SET step=step+1 WHERE owner=? AND id=? AND step=? RETURNING id,step,receipt',
    )
      .bind(owner, match[1], step)
      .first()
    if (!row) reject('Обновите статус заказа', 409)
    return json(present(row))
  }
  reject('Маршрут не найден', 404)
}
export default {
  async fetch(request, env) {
    try {
      return await handle(request, env)
    } catch (e) {
      return json(
        { error: e.status ? e.message : 'Сервис временно недоступен' },
        e.status || 500,
      )
    }
  },
}
