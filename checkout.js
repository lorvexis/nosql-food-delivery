import { calculate } from './pricing.js'
export const text = (value) => (typeof value === 'string' ? value.trim() : '')
export const reject = (message, status = 400) => {
  throw Object.assign(new Error(message), { status })
}
export function receiptFor(b, r, requestId) {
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
  return {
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
  }
}
