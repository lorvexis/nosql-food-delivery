import { connect, port } from './config.js'
import app from './app.js'
import Order from './models/Order.js'

await connect()
await Order.init()
app.listen(port, '127.0.0.1', () =>
  console.log('Вилка • http://127.0.0.1:' + port),
)
