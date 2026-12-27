import dotenv from 'dotenv'
import { fileURLToPath } from 'node:url'
import mongoose from 'mongoose'

dotenv.config({
  path: fileURLToPath(new URL('../.env', import.meta.url)),
  quiet: true,
})
export const port = Number(process.env.PORT || 4100)

export const production = process.env.NODE_ENV === 'production'
export function connect() {
  const uri =
    process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/vilka_food_demo'
  if (production) {
    const url = new URL(uri)
    if (
      url.protocol !== 'mongodb+srv:' ||
      !url.hostname.endsWith('.mongodb.net') ||
      url.searchParams.get('tls') === 'false'
    )
      throw new Error('Atlas SRV URI required')
  }
  return mongoose.connect(uri, {
    ...(production ? { dbName: 'vilka_food_demo', tls: true } : {}),
    serverSelectionTimeoutMS: 10000,
    maxPoolSize: 10,
  })
}
