import { Request, Response } from 'express'
import jwt, { decode } from 'jsonwebtoken'
import User from '../models/User'
import { SignupBody, LoginBody } from '../types/auth'
import { AuthRequest } from '../middleware/auth'
import { access } from 'node:fs'

// Generate JWT token
const generateAccessToken = (id: string): string => {
  const secret = process.env.JWT_ACCESS_SECRET as string
  const expiresIn = process.env.JWT_ACCESS_EXPIRES_IN || '15m'
  return jwt.sign({ id }, secret, { expiresIn } as jwt.SignOptions
)}

const generateRefreshToken = (id: string): string => {
  const secret = process.env.JWT_REFRESH_SECRET as string
  const expiresIn = process.env.JWT_REFERSH_EXPIRES_IN || '7d'
  return jwt.sign({id}, secret, {expiresIn} as jwt.SignOptions)
}

const setRefreshTokenCookie = (res: Response, token: string): void => {
  res.cookie('refreshToken', token, {
    httpOnly: true, // JS cannot access this cookie (XSS safe)
    secure: process.env.NODE_ENV === 'production', // HTTPS only in production
    sameSite: 'strict', // CSRF protection
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in milisecond
  })
}

// @route   POST /api/auth/signup
export const signup = async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, email, password }: SignupBody = req.body

    // Check if user already exists
    const existingUser = await User.findOne({ email })
    if (existingUser) {
      res.status(400).json({ message: 'User already exists with this email' })
      return
    }

    // Create user
    const user = await User.create({ name, email, password })

     // Generate both tokens
    const accessToken = generateAccessToken(user._id.toString())
    const refreshToken = generateRefreshToken(user._id.toString())

     // Send refresh token as httpOnly cookie
    setRefreshTokenCookie(res, refreshToken)

    res.status(201).json({
      success: true,
      accessToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    })
  } catch (error) {
    res.status(500).json({ message: 'Server error', error })
  }
}

// @route   POST /api/auth/login
export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password }: LoginBody = req.body

    // Find user and include password for comparison
    const user = await User.findOne({ email }).select('+password +refreshToken')
    if (!user) {
      res.status(401).json({ message: 'Invalid email or password' })
      return
    }

    // Check password
    const isMatch = await user.comparePassword(password)
    if (!isMatch) {
      res.status(401).json({ message: 'Invalid email or password' })
      return
    }

    // Generate both tokens
    const accessToken = generateAccessToken(user._id.toString())
    const refreshToken = generateRefreshToken(user._id.toString())

    // Save new refresh token in DB
    user.refreshToken = refreshToken
    await user.save({ validateBeforeSave: false })

    // Send refresh token as httpOnly cookie
    setRefreshTokenCookie(res, refreshToken)

    res.status(200).json({
      success: true,
      accessToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    })
  } catch (error) {
    res.status(500).json({ message: 'Server error', error })
  }
}

// ─── Refresh ──────────────────────────────────────────────

// POST /api/auth/refresh
// Called automatically by frontend when access token expires
export const refresh = async (req: Request, res: Response): Promise<void> => {
  try {
    // Read refresh token from cookie
    const token = req.cookies.refreshToken

    if (!token) {
      res.status(401).json({ message: 'Not authorized, no refresh token' })
      return
    }

    // verify the refresh token using REFRESH secret
    let decoded: { id: string }
    try {
      decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET as string) as { id: string }
    } catch (error) {
      res.status(401).json({ message: 'Invalid or expired refresh token' })
      return
    }

    // Find user and check if refresh token matches what's in DB
    // (this lets us invalidate tokens on logout)
    const user = await User.findById(decoded.id).select('+refreshToken')
    if (!user || user.refreshToken !== token) {
      res.status(401).json({ message: 'Refresh token mismatch' })
      return
    }

    // Generate new access token
    const newAccessToken = generateAccessToken(user._id.toString())

    // Also rotate the refresh token (better security)
    const newRefreshToken = generateRefreshToken(user._id.toString())
    user.refreshToken = newRefreshToken
    await user.save({ validateBeforeSave: false })
    setRefreshTokenCookie(res, newRefreshToken)

    res.status(200).json({
      success: true,
      accessToken: newAccessToken, // <- frontend updates its stored token
    })
  } catch(error) {
    res.status(500).json({ message: 'Server error', error })
  }
}

// ─── Logout ───────────────────────────────────────────────

// POST /api/auth/logout
export const logout = async (req: AuthRequest, res: Response): Promise<void> => {
  try{
    // Clear refresh token from DB
    await User.findByIdAndUpdate(req.userId, { refreshToken: '' })

    // Clear the cookie
    res.clearCookie('refreshToken', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
    })

    res.status(200).json({ success: true, message: 'Logged out successfully' })
  } catch(error) {
    res.status(500).json({ message: 'Server error', error })
  }
}

// @route   GET /api/auth/me  (protected)
// Called automatically by frontend when access token expires
export const getMe = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    // Read refresh token from cookie
    // const token = req.cookies.refreshToken

    // if(!token) {
    //   res.status(401).json({ message: 'Not authorized, no refresh token' })
    //   return
    // }

    const user = await User.findById(req.userId)
    if (!user) {
      res.status(404).json({ message: 'User not found' })
      return
    }
    res.status(200).json({ success: true, user })
  } catch (error) {
    res.status(500).json({ message: 'Server error', error })
  }
}