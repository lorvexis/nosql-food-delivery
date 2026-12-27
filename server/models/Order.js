import { Schema, model } from 'mongoose'
export const states = ['Принят', 'Готовится', 'Курьер забрал', 'Доставлен']
const line = new Schema(
  {
    sku: String,
    name: String,
    photo: String,
    price: Number,
    qty: { type: Number, min: 1, max: 10 },
    option: Number,
    optionName: String,
  },
  { _id: false },
)

const order = new Schema(
  {
    customerId: { type: String, required: true },
    requestId: { type: String, required: true },
    restaurantId: { type: String, ref: 'Restaurant', required: true },
    restaurantName: String,
    eta: String,
    lines: {
      type: [line],
      validate: (items) => items.length > 0 && items.length <= 20,
    },
    address: { type: String, required: true, maxlength: 160 },
    comment: { type: String, maxlength: 300 },
    leaveAtDoor: Boolean,
    payment: { type: String, enum: ['cash', 'card'], required: true },
    promo: String,
    subtotal: Number,
    discount: Number,
    fee: Number,
    service: Number,
    total: Number,
    status: { type: String, enum: states, default: states[0] },
    placedAt: { type: Date, default: Date.now },
  },
  {
    versionKey: false,
    toJSON: {
      transform(_doc, result) {
        delete result.customerId
      },
    },
  },
)
order.index({ customerId: 1, requestId: 1 }, { unique: true })
order.index({ customerId: 1, placedAt: -1 })
export default model('Order', order)
