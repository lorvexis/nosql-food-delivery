import express from 'express'
import { fileURLToPath } from 'node:url'
import { existsSync } from 'node:fs'
import Restaurant from './models/Restaurant.js'
import Order, { states } from './models/Order.js'
import { calculate } from '../pricing.js'

const app = express()
const customerId = 'demo'
const validId = (id) => /^[a-f0-9]{24}$/.test(id)
const text = (value) => (typeof value === 'string' ? value.trim() : '')
const reject = (message, status = 400) => {
  throw Object.assign(new Error(message), { status })
}
app.disable('x-powered-by')
app.use(express.json({ limit: '32kb' }))

app.get('/api/restaurants', async (req, res) => {
  const q = text(req.query.q).toLowerCase()
  const category = text(req.query.category)
  // Six small embedded menus. Avoid evaluating arbitrary search text as a regex.
  const all = await Restaurant.find(category ? { category } : {})
    .sort({ position: 1 })
    .lean()
  res.json(
    all.filter((r) =>
      [r.name, r.category, r.cuisine, ...r.menu.map((i) => i.name)].some(
        (value) => value.toLowerCase().includes(q),
      ),
    ),
  )
})
app.get('/api/restaurants/:id', async (req, res) => {
  const restaurant = await Restaurant.findById(req.params.id).lean()
  if (!restaurant) reject('Ресторан не найден', 404)
  res.json(restaurant)
})
app.get('/api/orders', async (req, res) => {
  res.json(await Order.find({ customerId }).sort({ placedAt: -1 }).lean())
})
app.get('/api/orders/:id', async (req, res) => {
  if (!validId(req.params.id)) reject('Заказ не найден', 404)
  const order = await Order.findOne({ _id: req.params.id, customerId })
  if (!order) reject('Заказ не найден', 404)
  res.json(order)
})
app.post('/api/orders', async (req, res) => {
  const b = req.body || {}
  const requestId = text(b.requestId)
  if (!/^[a-zA-Z0-9-]{10,80}$/.test(requestId)) reject('Неверный номер запроса')
  const previous = await Order.findOne({ customerId, requestId })
  if (previous) return res.json(previous)
  const address = text(b.address),
    comment = text(b.comment),
    promo = text(b.promo).toUpperCase()
  if (address.length < 5 || address.length > 160 || comment.length > 300)
    reject('Проверьте адрес и комментарий')
  if (!['cash', 'card'].includes(b.payment)) reject('Выберите способ оплаты')
  if (b.leaveAtDoor && b.payment === 'cash')
    reject('Для доставки до двери выберите оплату картой')
  if (promo && promo !== 'PROMO10') reject('Промокод не найден')
  if (!Array.isArray(b.lines) || !b.lines.length || b.lines.length > 20)
    reject('Выберите от 1 до 20 позиций')
  const r = await Restaurant.findById(text(b.restaurantId)).lean()
  if (!r) reject('Ресторан не найден', 404)
  const seen = new Set()
  const lines = b.lines.map((l) => {
    const item = r.menu.find((i) => i.sku === l?.sku && i.available)
    if (!item) reject('Блюдо недоступно', 409)
    const { qty, option } = l
    const key = item.sku + ':' + option
    if (
      !Number.isInteger(qty) ||
      qty < 1 ||
      qty > 10 ||
      !Number.isInteger(option) ||
      !item.options[option] ||
      seen.has(key)
    )
      reject('Проверьте количество и добавки')
    seen.add(key)
    const choice = item.options[option]
    return {
      sku: item.sku,
      name: item.name,
      photo: item.photo,
      option,
      optionName: choice.name,
      qty,
      price: item.price + choice.extra,
    }
  })
  const totals = calculate(lines, r.fee, promo)
  if (b.total !== totals.total)
    reject('Цена изменилась. Обновите меню и соберите корзину заново.', 409)
  try {
    const order = await Order.create({
      customerId,
      requestId,
      restaurantId: r._id,
      restaurantName: r.name,
      eta: r.eta,
      address,
      comment,
      promo,
      leaveAtDoor: b.leaveAtDoor === true,
      payment: b.payment,
      lines,
      ...totals,
    })
    res.status(201).json(order)
  } catch (error) {
    if (error.code !== 11000) throw error
    res.json(await Order.findOne({ customerId, requestId }))
  }
})
app.patch('/api/orders/:id/status', async (req, res) => {
  const current = states.indexOf(req.body?.status)
  if (current < 0 || !states[current + 1] || !validId(req.params.id))
    reject('Недопустимый переход', 409)
  const order = await Order.findOneAndUpdate(
    { _id: req.params.id, customerId, status: states[current] },
    { $set: { status: states[current + 1] } },
    { new: true },
  )
  if (!order) reject('Обновите статус заказа', 409)
  res.json(order)
})
app.use('/api', (_req, res) =>
  res.status(404).json({ error: 'Маршрут не найден' }),
)
const dist = fileURLToPath(new URL('../client/dist/', import.meta.url))
if (existsSync(dist + 'index.html')) {
  app.use(express.static(dist))
  app.get('/{*path}', (_req, res) => res.sendFile(dist + 'index.html'))
}
app.use((error, req, res, next) => {
  if (!error.status) console.error(error.message)
  res
    .status(error.status || 500)
    .json({
      error: error.type
        ? 'Ошибка запроса'
        : error.status
          ? error.message
          : 'Ошибка сервера',
    })
})
export default app
