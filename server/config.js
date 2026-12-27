import dotenv from 'dotenv'
import { fileURLToPath } from 'node:url'
import mongoose from 'mongoose'

dotenv.config({
  path: fileURLToPath(new URL('../.env', import.meta.url)),
  quiet: true,
})
export const port = Number(process.env.PORT || 4100)
export function connect() {
  const uri =
    process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/vilka_food_demo'
  return mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 })
}
