# CollabDocs — Full Project Setup Guide

> **Purpose:** Complete reference for setting up the CollabDocs full-stack app from scratch.
> React + TypeScript + Tailwind (client) · Node + Express + MongoDB + JWT (server)

---

## Table of Contents

1. [Project Structure Overview](#1-project-structure-overview)
2. [Client Setup — React + TypeScript + Vite](#2-client-setup)
3. [Tailwind CSS v4 Setup](#3-tailwind-css-v4-setup)
4. [Server Setup — Node + Express + TypeScript](#4-server-setup)
5. [MongoDB + Authentication Setup](#5-mongodb--authentication-setup)
6. [Testing with Postman](#6-testing-with-postman)
7. [Quick Reference — All Commands](#7-quick-reference)

---

## 1. Project Structure Overview

This is a **monorepo** — both client and server live inside one root folder.

```
CollabDocs/
├── client/        ← React frontend (Vite + TypeScript + Tailwind)
└── server/        ← Node backend (Express + TypeScript + MongoDB)
```

---

## 2. Client Setup

### 2.1 Create the React + TypeScript project

We use **Vite** (faster and lighter than Create React App).

```bash
npm create vite@latest client -- --template react-ts
cd client
npm install
npm run dev
```

> App runs at `http://localhost:5173`

---

### 2.2 Install common packages

Install these based on what your project needs:

```bash
# Page routing (navigate between pages)
npm install react-router-dom

# State management — pick ONE:
npm install zustand              # lightweight, simple (recommended for most projects)
npm install @reduxjs/toolkit     # heavyweight, complex apps

# Tailwind CSS (styling)
npm install tailwindcss

# UI component library (built on top of Tailwind)
npm install shadcn-ui

# HTTP requests (talk to backend)
npm install axios
```

---

### 2.3 Recommended folder structure

```
client/src/
├── components/     ← reusable UI pieces (Button, Modal, Navbar)
├── pages/          ← full pages tied to routes (LoginPage, HomePage)
├── hooks/          ← custom React hooks (useAuth, useFetch)
├── store/          ← global state (Zustand or Redux)
├── types/          ← TypeScript interfaces and types
├── utils/          ← helper functions (formatDate, validateEmail)
├── services/       ← API call functions (authService.ts)
└── assets/         ← images, fonts, icons
```

---

### 2.4 Build for production

```bash
npm run build
```

Output goes to the `dist/` folder — ready to deploy on Vercel, Netlify, etc.

---

## 3. Tailwind CSS v4 Setup

> ⚠️ **Important:** The project uses **Tailwind v4** which has a completely different setup from v3.
> There is **no config file** and **no `npx tailwindcss init`** command in v4.

---

### Step 1 — Install the Vite plugin

```bash
npm install -D @tailwindcss/vite
```

---

### Step 2 — Update `vite.config.ts`

Add `tailwindcss()` as a Vite plugin:

```ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),   // ← add this line
  ],
})
```

---

### Step 3 — Update `src/index.css`

**Delete everything** in `index.css` and replace with just this one line:

```css
@import "tailwindcss";
```

> In v3 you had `@tailwind base; @tailwind components; @tailwind utilities;`
> In v4 it's replaced by a single `@import` — much simpler.

---

### Step 4 — Confirm the CSS import in `main.tsx`

Vite adds this by default, but double-check it exists:

```tsx
import './index.css'   // ← this must be here
```

---

### Step 5 — Test Tailwind is working

Replace the content of `App.tsx` with this and run `npm run dev`:

```tsx
function App() {
  return (
    <div className="flex items-center justify-center h-screen bg-gray-100">
      <h1 className="text-4xl font-bold text-blue-600">
        Tailwind v4 is working! 🎉
      </h1>
    </div>
  )
}

export default App
```

If you see a blue heading centred on a grey background — Tailwind is working correctly.

---

### Tailwind v3 vs v4 — Key Differences

| Feature | v3 | v4 |
|---|---|---|
| Init command | `npx tailwindcss init -p` | ❌ Not needed |
| Config file | `tailwind.config.js` | ❌ Not needed |
| CSS directives | `@tailwind base/components/utilities` | `@import "tailwindcss"` |
| Vite integration | PostCSS plugin | `@tailwindcss/vite` plugin |

---

## 4. Server Setup

### 4.1 Create the server folder

From the `CollabDocs/` root:

```bash
mkdir server
cd server
npm init -y
```

---

### 4.2 Install dependencies

```bash
# Core packages the server needs to run
npm install express cors dotenv

# Dev tools — TypeScript, auto-restart, and type definitions
npm install -D typescript ts-node nodemon @types/node @types/express @types/cors
```

**What each package does:**

| Package | Purpose |
|---|---|
| `express` | Web framework — handles routes and requests |
| `cors` | Allows the React frontend to talk to this server |
| `dotenv` | Loads environment variables from `.env` file |
| `typescript` | Adds TypeScript support |
| `ts-node` | Runs TypeScript files directly (no compile step needed in dev) |
| `nodemon` | Watches files and auto-restarts the server on changes |
| `@types/*` | TypeScript type definitions for Node, Express, and CORS |

---

### 4.3 Set up TypeScript

```bash
npx tsc --init
```

This creates `tsconfig.json`. **Replace its entire content** with:

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "lib": ["ES2020"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

> `rootDir: ./src` means all your code lives in `src/`
> `outDir: ./dist` means compiled JS goes to `dist/` when you run `npm run build`

---

### 4.4 Create the folder structure

```bash
mkdir src
mkdir src/routes
mkdir src/controllers
mkdir src/middleware
mkdir src/types
mkdir src/config
mkdir src/models
```

Final structure:

```
server/
├── src/
│   ├── config/         ← database connection
│   ├── controllers/    ← logic for each route
│   ├── middleware/     ← auth checks, error handling
│   ├── models/         ← MongoDB data schemas
│   ├── routes/         ← route definitions
│   ├── types/          ← TypeScript interfaces
│   └── index.ts        ← entry point (server starts here)
├── .env                ← secret config (never commit this)
├── .gitignore
├── nodemon.json        ← nodemon config
├── tsconfig.json
└── package.json
```

---

### 4.5 Create `nodemon.json`

Nodemon watches your `src/` folder and restarts the server automatically when you save a file.

```json
{
  "watch": ["src"],
  "ext": "ts,json",
  "ignore": ["src/**/*.spec.ts"],
  "exec": "ts-node ./src/index.ts"
}
```

---

### 4.6 Create `.env`

```env
PORT=5000
NODE_ENV=development
```

---

### 4.7 Create `.gitignore`

```
node_modules/
dist/
.env
```

> Never commit `.env` — it contains secrets like database passwords and JWT keys.

---

### 4.8 Create the entry point `src/index.ts`

```ts
import express, { Application, Request, Response } from 'express'
import cors from 'cors'
import dotenv from 'dotenv'

dotenv.config()  // loads .env variables

const app: Application = express()
const PORT = process.env.PORT || 5000

// Middleware — applied to every request
app.use(cors())                              // allow frontend to connect
app.use(express.json())                      // parse JSON request bodies
app.use(express.urlencoded({ extended: true }))  // parse form data

// Health check route — to verify server is running
app.get('/', (req: Request, res: Response) => {
  res.json({ message: 'Server is running ✅' })
})

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`)
})
```

---

### 4.9 Update `package.json` scripts

Open `package.json` and update the `"scripts"` section:

```json
"scripts": {
  "dev": "nodemon",
  "build": "tsc",
  "start": "node dist/index.js"
}
```

| Script | Use |
|---|---|
| `npm run dev` | Run in development with auto-restart |
| `npm run build` | Compile TypeScript to JavaScript |
| `npm start` | Run the compiled JS (for production) |

---

### 4.10 Start the server

```bash
npm run dev
```

You should see:

```
🚀 Server running on http://localhost:5000
```

Visit `http://localhost:5000` in a browser — you should get the JSON health check response.

---

## 5. MongoDB + Authentication Setup

### 5.1 Install MongoDB and Auth packages

```bash
cd server
npm install mongoose bcryptjs jsonwebtoken
npm install -D @types/bcryptjs @types/jsonwebtoken
```

| Package | Purpose |
|---|---|
| `mongoose` | Connect to MongoDB and define data schemas |
| `bcryptjs` | Hash passwords before saving (so raw passwords are never stored) |
| `jsonwebtoken` | Create and verify JWT tokens for authentication |

---

### 5.2 Update `.env` with MongoDB and JWT secrets

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/collabdocs
JWT_SECRET=your_super_secret_key_here
JWT_EXPIRES_IN=7d
```

> Get your `MONGO_URI` from [MongoDB Atlas](https://cloud.mongodb.com):
> Sign in → your cluster → **Connect** → **Drivers** → copy the connection string

---

### 5.3 Create the database connection `src/config/db.ts`

This function connects to MongoDB when the server starts.

```ts
import mongoose from 'mongoose'

const connectDB = async (): Promise<void> => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI as string)
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`)
  } catch (error) {
    console.error(`❌ MongoDB Error: ${error}`)
    process.exit(1)   // stop the server if DB fails to connect
  }
}

export default connectDB
```

---

### 5.4 Create the User model `src/models/User.ts`

A **model** defines the shape of data stored in MongoDB.

```ts
import mongoose, { Document, Schema } from 'mongoose'
import bcrypt from 'bcryptjs'

// TypeScript interface — defines what a User object looks like
export interface IUser extends Document {
  name: string
  email: string
  password: string
  createdAt: Date
  comparePassword(candidatePassword: string): Promise<boolean>
}

const UserSchema: Schema = new Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,       // no two users can have the same email
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 6,
      select: false,      // never return password in query results by default
    },
  },
  { timestamps: true }    // auto-adds createdAt and updatedAt fields
)

// Before saving a user, hash their password
UserSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next()  // only hash if password changed
  const salt = await bcrypt.genSalt(10)
  this.password = await bcrypt.hash(this.password as string, salt)
  next()
})

// Method to compare entered password with hashed password in DB
UserSchema.methods.comparePassword = async function (
  candidatePassword: string
): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password)
}

export default mongoose.model<IUser>('User', UserSchema)
```

---

### 5.5 Create auth types `src/types/auth.ts`

Defines the shape of request body data for signup and login.

```ts
export interface SignupBody {
  name: string
  email: string
  password: string
}

export interface LoginBody {
  email: string
  password: string
}
```

---

### 5.6 Create the auth middleware `src/middleware/auth.ts`

**Middleware** runs before your route handler. This one checks if the user has a valid JWT token — protecting private routes.

```ts
import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'

// Extend Express Request to include userId
export interface AuthRequest extends Request {
  userId?: string
}

export const protect = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void => {
  try {
    const authHeader = req.headers.authorization

    // Check if Authorization header exists and starts with "Bearer "
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ message: 'Not authorized, no token' })
      return
    }

    // Extract and verify the token
    const token = authHeader.split(' ')[1]
    const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as { id: string }

    req.userId = decoded.id   // attach user ID to request for use in controllers
    next()                    // pass to the next handler
  } catch (error) {
    res.status(401).json({ message: 'Not authorized, token failed' })
  }
}
```

---

### 5.7 Create the auth controller `src/controllers/authController.ts`

**Controllers** contain the actual logic for each route (signup, login, get profile).

```ts
import { Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import User from '../models/User'
import { SignupBody, LoginBody } from '../types/auth'
import { AuthRequest } from '../middleware/auth'

// Helper — generates a JWT token for a given user ID
const generateToken = (id: string): string => {
  return jwt.sign({ id }, process.env.JWT_SECRET as string, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  })
}

// POST /api/auth/signup
export const signup = async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, email, password }: SignupBody = req.body

    // Check if a user with this email already exists
    const existingUser = await User.findOne({ email })
    if (existingUser) {
      res.status(400).json({ message: 'User already exists with this email' })
      return
    }

    // Create and save the new user (password is auto-hashed by the model)
    const user = await User.create({ name, email, password })
    const token = generateToken(user._id.toString())

    res.status(201).json({
      success: true,
      token,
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

// POST /api/auth/login
export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password }: LoginBody = req.body

    // Find user by email — use .select('+password') because password is hidden by default
    const user = await User.findOne({ email }).select('+password')
    if (!user) {
      res.status(401).json({ message: 'Invalid email or password' })
      return
    }

    // Compare the entered password with the hashed password in DB
    const isMatch = await user.comparePassword(password)
    if (!isMatch) {
      res.status(401).json({ message: 'Invalid email or password' })
      return
    }

    const token = generateToken(user._id.toString())

    res.status(200).json({
      success: true,
      token,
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

// GET /api/auth/me  ← protected route (requires valid token)
export const getMe = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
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
```

---

### 5.8 Create auth routes `src/routes/authRoutes.ts`

**Routes** map URLs to controller functions.

```ts
import { Router } from 'express'
import { signup, login, getMe } from '../controllers/authController'
import { protect } from '../middleware/auth'

const router = Router()

router.post('/signup', signup)         // public — no token needed
router.post('/login', login)           // public — no token needed
router.get('/me', protect, getMe)      // protected — requires valid JWT token

export default router
```

---

### 5.9 Update `src/index.ts` — connect DB and register routes

```ts
import express, { Application, Request, Response } from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import connectDB from './config/db'
import authRoutes from './routes/authRoutes'

dotenv.config()

connectDB()   // connect to MongoDB on startup

const app: Application = express()
const PORT = process.env.PORT || 5000

app.use(cors())
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// All auth routes are prefixed with /api/auth
app.use('/api/auth', authRoutes)

app.get('/', (req: Request, res: Response) => {
  res.json({ message: 'Server is running ✅' })
})

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`)
})
```

---

### 5.10 Run and verify

```bash
npm run dev
```

Expected output:

```
🚀 Server running on http://localhost:5000
✅ MongoDB Connected: cluster0.xxxxx.mongodb.net
```

---

## 6. Testing with Postman

### Signup — create a new account

```
Method:  POST
URL:     http://localhost:5000/api/auth/signup

Body → raw → JSON:
{
  "name": "Nishant",
  "email": "nishant@example.com",
  "password": "123456"
}
```

Expected response:

```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "664abc...",
    "name": "Nishant",
    "email": "nishant@example.com"
  }
}
```

---

### Login — sign in with existing account

```
Method:  POST
URL:     http://localhost:5000/api/auth/login

Body → raw → JSON:
{
  "email": "nishant@example.com",
  "password": "123456"
}
```

---

### Get My Profile — protected route

```
Method:   GET
URL:      http://localhost:5000/api/auth/me

Headers:
  Key:    Authorization
  Value:  Bearer eyJhbGciOiJIUzI1NiIs...   ← paste token from login response
```

---

## 7. Quick Reference — All Commands

### Client

```bash
npm create vite@latest client -- --template react-ts
cd client && npm install
npm install react-router-dom zustand axios
npm install -D @tailwindcss/vite
npm run dev
npm run build
```

### Server

```bash
mkdir server && cd server
npm init -y
npm install express cors dotenv mongoose bcryptjs jsonwebtoken
npm install -D typescript ts-node nodemon @types/node @types/express @types/cors @types/bcryptjs @types/jsonwebtoken
npx tsc --init
npm run dev
```

---

## How the Auth Flow Works (Summary)

```
SIGNUP:
User sends name + email + password
  → Model hashes password with bcrypt
  → User saved to MongoDB
  → JWT token generated and returned

LOGIN:
User sends email + password
  → Find user in MongoDB by email
  → Compare entered password with stored hash
  → If match → JWT token returned

PROTECTED ROUTE (/me):
Request comes in with "Authorization: Bearer <token>"
  → Middleware verifies token using JWT_SECRET
  → If valid → userId attached to request
  → Controller fetches user from DB and returns profile
```

---

## How to connect redis
Download from: https://github.com/redis-windows/redis-windows/releases
go to downloads directeries: with cd Downloads
./redis-server.exe
then in terminal show: Redis will accept connections from any local client.

now open new terminal:
Nishanth@VENW-010 MINGW64 ~/Downloads/Redis-8.6.2-Windows-x64-cygwin-with-Service
$ ./redis-cli.exe
127.0.0.1:6379> PING
PONG

*Last updated: April 2026 · Stack: React 18 · Vite · Tailwind v4 · Node · Express · MongoDB · JWT*


















# provided link for full setup
https://claude.ai/chat/6eb0a440-3355-48bf-884f-ea5ac8f3456d

# Scaffold the Project client

npm create vite@latest my-app -- --template react-ts
cd my-app
npm install
npm run dev

# install required package:
## Routing
npm install react-router-dom

## State management
npm install zustand          # lightweight
npm install @reduxjs/toolkit # heavyweight

## Styling
npm install tailwindcss      # utility-first CSS

## UI components
npm install shadcn-ui        # headless + styled

## HTTP requests
npm install axios

## Build for Production
npm run build

## installation process of tailwind v4 latest
npm install -D @tailwindcss/vite

Step 2: Update vite.config.ts
tsimport { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
})

## Replace everything in index.css with just one line:
@import "tailwindcss";

## Make sure it's imported in main.tsx
import './index.css'

npm run dev

function App() {
  return (
    <div className="flex items-center justify-center h-screen bg-gray-100">
      <h1 className="text-4xl font-bold text-blue-600">
        Tailwind v4 is working! 🎉
      </h1>
    </div>
  )
}

# Scaffold the Project server

npm init -y
npm install express cors dotenv
npm install -D typescript ts-node nodemon @types/node @types/express @types/cors
npx tsc --init

## Then replace the content of tsconfig.json with:
json{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "lib": ["ES2020"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}

mkdir src
mkdir src/routes
mkdir src/controllers
mkdir src/middleware
mkdir src/types

add index.ts  

## Create nodemon.json in the server root:
json{
  "watch": ["src"],
  "ext": "ts,json",
  "ignore": ["src/**/*.spec.ts"],
  "exec": "ts-node ./src/index.ts"
}

## Create .env
envPORT=5000
NODE_ENV=development

## Create .gitignore
node_modules/
dist/
.env

Create the entry point src/index.ts
tsimport express, { Application, Request, Response } from 'express'
import cors from 'cors'
import dotenv from 'dotenv'

dotenv.config()

const app: Application = express()
const PORT = process.env.PORT || 5000

// Middleware
app.use(cors())
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// Health check route
app.get('/', (req: Request, res: Response) => {
  res.json({ message: 'Server is running ✅' })
})

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`)
})

## Update package.json scripts
Open package.json and update the scripts section:
json"scripts": {
  "dev": "nodemon",
  "build": "tsc",
  "start": "node dist/index.js"
}

## Run the server
npm run dev

## Here's the complete MongoDB + Auth setup:
cd server
npm install mongoose bcryptjs jsonwebtoken
npm install -D @types/bcryptjs @types/jsonwebtoken

## update .env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/collabdocs
JWT_SECRET=your_super_secret_key_here
JWT_EXPIRES_IN=7d

## Create MongoDB Connection src/config/db.ts
bashmkdir src/config
tsimport mongoose from 'mongoose'

const connectDB = async (): Promise<void> => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI as string)
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`)
  } catch (error) {
    console.error(`❌ MongoDB Error: ${error}`)
    process.exit(1)
  }
}

export default connectDB

