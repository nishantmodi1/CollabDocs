import express, { Application, Request, Response } from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import connectDB from './config/db'
import autRouter from './routes/authRouter'
import cookieParser from 'cookie-parser'

dotenv.config()
connectDB()

const app: Application = express()
const PORT = process.env.PORT || 5000

// Middleware
app.use(cors({
  origin: 'http://localhost:3000', // your React app URL
  credentials: true,  // ← required to send/receive cookies
}))
app.use(express.json()) // ← this line in index.ts handles raw JSON
app.use(express.urlencoded({ extended: true }))
app.use(cookieParser())

// import multer from 'multer'
// const upload = multer()

// // example route that accepts form-data
// router.post('/upload', upload.single('file'), (req, res) => {
//   console.log(req.body)   // text fields
//   console.log(req.file)   // uploaded file
// })
// app.use(express.urlencoded({ extended: true }))  // ← this line handles form data


// Routes
app.use('/api/auth', autRouter)

// Health check
app.get('/', (req: Request, res: Response) => {
  res.json({ message: 'Server is running ✅' })
})

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`)
})