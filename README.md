# Secure Auth System (MERN + Docker)

A full-stack user sign-up and login system built with **MongoDB**, **Express**, **React (Vite)**, and **Docker**.

## Core Features

1. **Sign-Up**: Register with email or international phone number, Date of Birth (`YYYY-MM-DD`, minimum age 13), surname, and a 6-digit numeric passcode (`scrypt`-hashed with a 32-byte random salt).
2. **Login**: Authenticate using a **6-digit passcode** or **Face ID / Biometrics** (challenge-response credential flow).
3. **Single Active Device Limit**: Enforces strictly one active session per user (`unique: true` on `Session.userId`). Logging in from a new device atomically revokes the previous device's session token.
4. **Account Security**: Blocks login for **1 hour** (`3,600,000 ms`) after **5 consecutive failed attempts** (`423 ACCOUNT_LOCKED`), and resets the counter upon successful login or after the 1-hour window expires.

## Project Structure

```text
.
├── backend/                 # Express API, Mongoose models, auth/session/lockout services, tests
│   ├── src/
│   │   ├── config/          # DB connection & security constants
│   │   ├── controllers/     # Auth & user controllers
│   │   ├── middleware/      # Bearer token & single-device session validation
│   │   ├── models/          # User, Session, BiometricCredential, AuditLog
│   │   ├── routes/          # /api/auth and /api/user routes
│   │   └── services/        # AuthService, BiometricService, SessionService, LockoutService
│   ├── tests/auth.test.js   # Node test suite
│   └── Dockerfile
├── client/                  # React + Vite frontend
│   ├── src/components/      # SignUpForm, LoginForm, DeviceSimulator, LockoutBanner
│   ├── vite.config.js
│   └── Dockerfile
└── docker-compose.yml       # Orchestrates mongodb, backend, and client
```

## Quick Start (Docker)

```bash
docker compose up --build
```

- **Frontend**: `http://localhost:5173`
- **Backend API**: `http://localhost:5000`
- **MongoDB**: `mongodb://localhost:27017/auth_db`

## Local Development (Without Docker)

### Backend

```bash
cd backend
npm install
npm run dev
```

Runs on `http://localhost:5000`. If MongoDB is not running locally, the backend falls back to an in-memory store for standalone testing.

### Frontend

```bash
cd client
npm install
npm run dev
```

Runs on `http://localhost:5173` and proxies `/api` requests to `http://localhost:5000`.

## API Endpoints

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/signup` | Public | Register with `identifier`, `surname`, `dateOfBirth`, `passcode` |
| `POST` | `/api/auth/login/passcode` | Public | Login with `identifier`, `passcode`, `deviceId`, `deviceName` |
| `POST` | `/api/auth/biometrics/register-challenge` | Bearer | Issue biometric enrollment challenge |
| `POST` | `/api/auth/biometrics/register-verify` | Bearer | Verify & save biometric credential |
| `POST` | `/api/auth/biometrics/login-challenge` | Public | Issue biometric login challenge |
| `POST` | `/api/auth/biometrics/login-verify` | Public | Verify biometric login & issue single-device session |
| `POST` | `/api/auth/logout` | Bearer | Terminate current active session |
| `GET` | `/api/user/profile` | Bearer | Fetch authenticated user profile |
| `GET` | `/api/health` | Public | Health check |

## Running Tests

```bash
cd backend
npm test
```
