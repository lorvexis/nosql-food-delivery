import mongoose from 'mongoose'
import Restaurant from './models/Restaurant.js'
import { connect } from './config.js'

import { restaurants } from '../catalog.js'
await connect()
try {
  for (const r of restaurants) {
    const doc = new Restaurant(r)
    await doc.validate()
    await Restaurant.replaceOne({ _id: r._id }, doc.toObject(), {
      upsert: true,
    })
  }
  console.log(
    'Ресторанов:',
    restaurants.length,
    'Блюд:',
    restaurants.flatMap((r) => r.menu).length,
  )
} finally {
  await mongoose.disconnect()
}
