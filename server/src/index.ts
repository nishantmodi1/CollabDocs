import express, { Application, Request, Response } from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import connectDB from './config/db'
import authRouter from './routes/authRouter'
import cookieParser from 'cookie-parser'
import { createServer } from 'http'
import { initSocket } from './socket'
import documentRoutes from './routes/documentRoutes'

console.log('documentRoutes loaded:', typeof documentRoutes)

dotenv.config()
connectDB()

const app: Application = express()
const httpServer = createServer(app)

const PORT = process.env.PORT || 7551

const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:3000',
]

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true)
    if (allowedOrigins.includes(origin)) {
      callback(null, true)
    } else {
      callback(new Error(`CORS blocked: ${origin}`))
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}))

// ✅ Fixed wildcard syntax for new Express/path-to-regexp
app.options('/{*path}', cors())

app.use(express.json())
app.use(express.urlencoded({ extended: true }))
app.use(cookieParser())

app.use('/api/auth', authRouter)
app.use('/api/docs', documentRoutes)

console.log('Routes registered:')
console.log('  /api/auth ✅')
console.log('  /api/docs ✅')

app.get('/', (req: Request, res: Response) => {
  res.json({ message: 'Server is running ✅' })
})

initSocket(httpServer).then(() => {
  console.log('✅ Socket.io initialized')
})

httpServer.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`)
})