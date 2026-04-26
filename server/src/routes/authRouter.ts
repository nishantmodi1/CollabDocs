import { Router } from 'express'
import { signup, login, refresh, logout, getMe } from '../controllers/authController'
import { protect } from '../middleware/auth'

const authRouter = Router()

authRouter.post('/signup', signup)
authRouter.post('/login', login)
authRouter.post('/refresh', refresh)
authRouter.post('/logout', protect, logout)
authRouter.get('/me', protect, getMe)

export default authRouter