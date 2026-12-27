import { Schema, model } from 'mongoose'
import { menuItem } from './MenuItem.js'

const restaurant = new Schema(
  {
    _id: String,
    name: { type: String, required: true },
    cuisine: String,
    category: String,
    rating: { type: Number, min: 1, max: 5 },
    eta: String,
    fee: { type: Number, min: 0, required: true },
    position: Number,
    menu: {
      type: [menuItem],
      validate: (items) =>
        items.length > 0 &&
        items.length <= 80 &&
        new Set(items.map((i) => i.sku)).size === items.length,
    },
  },
  { versionKey: false },
)
export default model('Restaurant', restaurant)
