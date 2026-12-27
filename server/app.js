import { createHash } from 'node:crypto'
import mongoose from 'mongoose'
import express from 'express'
import { fileURLToPath } from 'node:url'
import { existsSync } from 'node:fs'
import Restaurant from './models/Restaurant.js'
import Order, { states } from './models/Order.js'
import { reject, text, receiptFor } from '../checkout.js'

const app = express()

const validId = (id) => /^[a-f0-9]{24}$/.test(id)
app.disable('x-powered-by')
app.use(express.json({ limit: '32kb' }))

app.get('/api/health', async (_req, res) => {
  res.set('Cache-Control', 'no-store')
  try {
    if (mongoose.connection.readyState !== 1) throw new Error()
    await mongoose.connection.db.command({ ping: 1 }, { timeoutMS: 3000 })
    res.json({ ok: true, database: 'MongoDB' })
  } catch {
    res.status(503).json({ ok: false })
  }
})

app.use('/api/orders', (req, res, next) => {
  res.set('Cache-Control', 'private, no-store')
  const token = req.get('X-Vilka-Session') || ''
  if (!/^[a-f0-9]{48}$/.test(token)) reject('Отсутствует ключ сессии', 401)
  req.customerId = createHash('sha256').update(token).digest('hex')
  next()
})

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
  const { customerId } = req
  res.json(await Order.find({ customerId }).sort({ placedAt: -1 }).limit(100))
})
app.get('/api/orders/:id', async (req, res) => {
  const { customerId } = req
  if (!validId(req.params.id)) reject('Заказ не найден', 404)
  const order = await Order.findOne({ _id: req.params.id, customerId })
  if (!order) reject('Заказ не найден', 404)
  res.json(order)
})
app.post('/api/orders', async (req, res) => {
  const { customerId } = req
  const b = req.body || {}
  const requestId = text(b.requestId)
  if (!/^[a-zA-Z0-9-]{10,80}$/.test(requestId)) reject('Неверный номер запроса')
  const previous = await Order.findOne({ customerId, requestId })
  if (previous) return res.json(previous)
  const r = await Restaurant.findById(text(b.restaurantId)).lean()
  const receipt = receiptFor(b, r, requestId)
  try {
    const order = await Order.create({ customerId, ...receipt })
    res.status(201).json(order)
  } catch (error) {
    if (error.code !== 11000) throw error
    res.json(await Order.findOne({ customerId, requestId }))
  }
})
app.patch('/api/orders/:id/status', async (req, res) => {
  const { customerId } = req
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
  if (!error.status) console.error(error.name)
  res.status(error.status || 500).json({
    error: error.type
      ? 'Ошибка запроса'
      : error.status
        ? error.message
        : 'Ошибка сервера',
  })
})
export default app
