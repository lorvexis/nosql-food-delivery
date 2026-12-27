import { Schema } from 'mongoose'

const option = new Schema(
  {
    name: { type: String, required: true },
    extra: { type: Number, min: 0, required: true },
  },
  { _id: false },
)

export const menuItem = new Schema(
  {
    sku: { type: String, required: true },
    name: { type: String, required: true },
    category: { type: String, required: true },
    description: { type: String, required: true },
    weight: { type: String, required: true },
    price: { type: Number, min: 1, required: true },
    photo: { type: String, required: true },
    options: [option],
    available: { type: Boolean, default: true },
  },
  { _id: false },
)
