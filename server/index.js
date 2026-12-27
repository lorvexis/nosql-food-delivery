import mongoose from 'mongoose'
import { connect, port, production } from './config.js'
import app from './app.js'
import Order from './models/Order.js'
import { loadCatalog } from './catalog.js'

try {
  await connect()
  await Order.init()
  await loadCatalog()
  const server = app.listen(port, production ? '0.0.0.0' : '127.0.0.1', () =>
    console.log('Вилка • порт ' + port),
  )
  process.once('SIGTERM', () => server.close(() => mongoose.disconnect()))
} catch {
  console.error(
    'Ошибка запуска. Проверьте MONGO_URI, доступ к MongoDB и права на коллекции.',
  )
  await mongoose.disconnect()
  process.exitCode = 1
}
