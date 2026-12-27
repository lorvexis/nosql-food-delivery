export function calculate(lines, fee, promo) {
  const subtotal = lines.reduce((sum, l) => sum + l.qty * l.price, 0)
  const discount = promo === 'PROMO10' ? Math.round(subtotal * 0.1) : 0
  const service = subtotal ? 99 : 0
  return {
    subtotal,
    fee,
    discount,
    service,
    total: subtotal - discount + fee + service,
  }
}
