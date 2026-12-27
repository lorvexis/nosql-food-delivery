import mongoose from 'mongoose'
import { loadCatalog } from './catalog.js'
import { connect } from './config.js'

import { restaurants } from '../catalog.js'
try {
  await connect()
  await loadCatalog({ replace: true })
  console.log(
    'Ресторанов:',
    restaurants.length,
    'Блюд:',
    restaurants.flatMap((r) => r.menu).length,
  )
} catch {
  console.error(
    'Не удалось загрузить каталог. Проверьте MONGO_URI и доступ к базе.',
  )
  process.exitCode = 1
} finally {
  await mongoose.disconnect()
}
