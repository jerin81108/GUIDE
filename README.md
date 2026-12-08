# Glide — Hands-Free Computer Control

Glide is a free, privacy-first web application for hands-free computer control and communication using any standard webcam. Designed for people living with ALS, spinal-cord injury, cerebral palsy, muscular dystrophy, or severe RSI, Glide serves as a zero-cost alternative to $1,000–$4,000 dedicated eye-gaze and head-tracking hardware.

**Built by Jerin**

---

## Privacy Guarantee (Non-Negotiable)

- **Camera frames, video streams, and face landmarks never leave your browser.**
- MediaPipe `FaceLandmarker` (WASM) runs 100% on-device inside a Web Worker (with automatic main-thread fallback).
- Glide works fully offline with **no account** (persisting profiles, settings, calibration numbers, and custom phrases in IndexedDB).
- The optional backend only syncs **settings, profiles, calibration matrices, and custom phrases** after explicit user consent, and rejects any payload containing camera/video/landmark fields at the API boundary.

---

## Core Architecture & Pipeline

```
Webcam / Demo Mode → Tracker (WASM Worker) → One-Euro Filter → 9-Point Affine Calibrate → Gestures → DOM
```

- **Move**: Head movement drives an in-page cursor smoothed with an adaptive `OneEuroFilter2D`.
- **Hold**: Circular SVG dwell ring clicks when held on a target; optional long-blink click with hysteresis.
- **Speak**: Large-key English & Tamil keyboards (vowels, consonants, combining vowel signs), Needs / Quick / Care boards, offline word & bigram prediction, and Web Speech API (`en-US` & `ta-IN`, with a clear alert if a device lacks a Tamil voice).
- **Gestures**: Open mouth = **Speak**, Raised brows = **Delete**.
- **Accessibility Modes**: Row → Cell switch scanning (`Space` / `Esc`), edge scrolling, always-reachable **Pause** (`P`) and **Home**, `prefers-reduced-motion` support, and a calm Control Screen free of scroll-jacking or 3D canvases.
- **Demo Mode**: Feeds synthetic mouse, autopilot, or manual head frames into the exact same `GlidePipeline` as the webcam.

---

## Tech Stack

- **Frontend**: React 18, Vite, TypeScript, Tailwind CSS, PWA Service Worker (`/sw.js`)
- **Tracking**: `@mediapipe/tasks-vision` (`FaceLandmarker` WASM + Web Worker)
- **Landing & 3D**: Three.js, React Three Fiber, custom GLSL gradient noise shader, Spline (`@splinetool/react-spline` with R3F fallback), GSAP + ScrollTrigger, Lenis (landing page only), Framer Motion
- **Backend**: Node.js, Express, TypeScript, PostgreSQL, Prisma, JWT (`httpOnly` refresh cookies), Zod, Helmet, CORS, rate limiting

---

## Local Development

### Prerequisites
- Node.js 22+ (or 24) and `pnpm` (`corepack enable`)
- Optional for cloud sync: PostgreSQL 16+

### 1. Install Dependencies
```powershell
pnpm install
```

### 2. Frontend Only (Works Offline Without Backend)
```powershell
pnpm dev:frontend
```
Open `http://localhost:5173`.

### 3. Backend + PostgreSQL (Optional Cloud Sync)
Copy the environment templates and configure `DATABASE_URL` and JWT secrets:
```powershell
copy .env.example .env
copy backend\.env.example backend\.env
```
Generate Prisma client, push schema, and start the API server:
```powershell
pnpm --filter glide-backend prisma:generate
pnpm --filter glide-backend exec prisma db push
pnpm dev:backend
```

---

## Running Tests & Verification

```powershell
# Typecheck frontend + backend
pnpm typecheck

# Run frontend unit & integration tests (filter, mapping, gestures, calibration, prediction, UI & shared pipeline)
pnpm test:frontend

# Run backend API tests (auth, refresh cookie, consent gating, privacy boundary, profiles, Tamil phrases, export, delete)
pnpm test:backend

# Production builds
pnpm build:frontend
pnpm --filter glide-backend exec tsc
```

---

## Docker Compose Deployment

1. Copy `.env.example` to `.env` and set strong `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` values.
2. Start PostgreSQL, Backend API, and Nginx-served Frontend PWA:
```bash
docker compose up --build -d
```
- Frontend PWA: `http://localhost:8080`
- Backend API: `http://localhost:4000/api/health`

---

Built by Jerin
