import Restaurant from './models/Restaurant.js'
import { restaurants } from '../catalog.js'

export async function loadCatalog({ replace = false } = {}) {
  const operations = restaurants.map((data) => {
    const doc = new Restaurant(data)
    const error = doc.validateSync()
    if (error) throw error
    const filter = { _id: data._id }
    const record = doc.toObject()
    return replace
      ? { replaceOne: { filter, replacement: record, upsert: true } }
      : {
          updateOne: { filter, update: { $setOnInsert: record }, upsert: true },
        }
  })
  await Restaurant.bulkWrite(operations)
}
