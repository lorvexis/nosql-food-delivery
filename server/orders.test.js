import test from 'node:test'
import assert from 'node:assert/strict'
import mongoose from 'mongoose'
import { randomUUID, randomBytes, createHash } from 'node:crypto'
import app from './app.js'
import { connect } from './config.js'
import Order from './models/Order.js'

test('Seeded catalog, checkout validation, retries, receipts and status changes', async (t) => {
  await connect()
  const requestId = randomUUID()
  const token = randomBytes(24).toString('hex')
  const other = randomBytes(24).toString('hex')
  const customerId = createHash('sha256').update(token).digest('hex')
  const server = app.listen(0, '127.0.0.1')
  t.after(async () => {
    await Order.deleteMany({ customerId, requestId })
    server.close()
    await mongoose.disconnect()
  })
  await Order.init()
  const api = async (
    path,
    expected = 200,
    body,
    method = body ? 'POST' : 'GET',
    session = token,
  ) => {
    const res = await fetch(
      'http://127.0.0.1:' + server.address().port + '/api/' + path,
      {
        method,
        headers: {
          'X-Vilka-Session': session,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      },
    )
    const json = await res.json()
    assert.equal(res.status, expected, JSON.stringify(json).slice(0, 120))
    return json
  }
  assert.equal((await api('health')).ok, true)
  await api('orders', 401, undefined, 'GET', '')
  const all = await api('restaurants')
  assert.equal(all.length, 6)
  assert.equal(all.flatMap((r) => r.menu).length, 24)
  assert.equal((await api('restaurants?q=Филадельфия'))[0]._id, 'nori')
  assert.equal((await api('restaurants?category=Пицца')).length, 1)
  const r = await api('restaurants/smash')
  const b = {
    restaurantId: r._id,
    requestId,
    address: 'Тестовая улица, 10',
    payment: 'card',
    promo: 'promo10',
    lines: [{ sku: r.menu[0].sku, qty: 2, option: 1, price: 1 }],
    total: 6321,
  }
  await api('orders', 400, { ...b, promo: 'OTHER' })
  await api('orders', 400, { ...b, payment: 'cash', leaveAtDoor: true })
  await api('orders', 400, { ...b, lines: [{ ...b.lines[0], qty: -1 }] })
  await api('orders', 409, { ...b, total: 1 })
  const order = await api('orders', 201, b)
  assert.equal(order.lines[0].price, 3240)
  assert.equal(order.discount, 648)
  assert.equal((await api('orders', 200, b))._id, order._id)
  assert.equal(
    (await api('orders')).filter((o) => o.requestId === requestId).length,
    1,
  )
  const path = 'orders/' + order._id
  assert.equal(order.customerId, undefined)
  assert.deepEqual(await api('orders', 200, undefined, 'GET', other), [])
  await api(path, 404, undefined, 'GET', other)
  await api(path + '/status', 409, { status: 'Принят' }, 'PATCH', other)
  const update = (status, code = 200) =>
    api(path + '/status', code, { status }, 'PATCH')
  assert.equal((await update('Принят')).status, 'Готовится')
  await update('Принят', 409)
  await update('Готовится')
  await update('Курьер забрал')
  await update('Доставлен', 409)
  assert.equal((await api(path)).status, 'Доставлен')
})
