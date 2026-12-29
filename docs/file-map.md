# File-by-File Map

Complete responsibility guide for every source file in `coaching-app`. Use this to locate logic quickly without scanning the whole repository.

---

## Root & Vercel Entry

| Path | Responsibility |
|---|---|
| `package.json` | Root workspace scripts (`dev`, `dev:server`, `build`, `preview`, `seed`, `install:all`) |
| `vercel.json` | Vercel build config, `/api/*` → `api/index.js` rewrite, SPA fallback, security headers |
| `.env.example` | Server environment variable template (no real secrets) |
| `.gitignore` | Ignores `node_modules/`, `dist/`, `.npm-cache/`, `.vercel/`, `.env`, `.env.*` (keeps `!.env.example`) |
| `api/index.js` | Vercel Serverless entry wrapping Express app (`server/app.js`) |
| `README.md` | User & setup guide, step-by-step `.env` instructions, deploy & Android guides |
| `AGENTS.md` | AI agent operating guide, constraints, and technical gotchas |

---

## Backend (`server/`)

### Core Server
| Path | Responsibility |
|---|---|
| `server/package.json` | Express backend dependencies (`mongoose@9`, `zod@4`, `firebase-admin@14`, `livekit-server-sdk`, etc.) |
| `server/app.js` | Express setup (`helmet`, strict `CLIENT_URL` CORS, `10kb` JSON limit, `cookie-parser`, rate limiter, all `/api/*` routes) |
| `server/dev.js` | Local development HTTP server runner (listens on `PORT`, default `5000`) |
| `server/seed.js` | One-time Admin account seeder driven by `ADMIN_*` env vars |

### Config (`server/config/`)
| Path | Responsibility |
|---|---|
| `server/config/env.js` | Loads root `.env` and exports typed-safe config object + `getAllowedOrigins()` + `getJwtSecret()` |
| `server/config/db.js` | Cached serverless-friendly Mongoose connection helper (`connectDB()`) |

### Middleware (`server/middleware/`)
| Path | Responsibility |
|---|---|
| `server/middleware/auth.js` | `requireAuth` (verifies JWT cookie + active user + sliding refresh) and `requireRole(...roles)` |
| `server/middleware/rateLimit.js` | Rate limiters for API, login, register, and forgot/reset password |
| `server/middleware/errorHandler.js` | `notFoundHandler` and safe `errorHandler` (never leaks stack traces in prod) |

### Mongoose Models (`server/models/`)
| Path | Responsibility |
|---|---|
| `server/models/User.js` | Students, Teachers, Admin; hidden `passwordHash`, `resetPasswordTokenHash`, `fcmTokens`, `youtube.encryptedRefreshToken` |
| `server/models/AppSetting.js` | Singleton (`key: 'global'`) storing YouTube OAuth toggles & encrypted Institute YouTube channel |
| `server/models/Batch.js` | Coaching batch with `createdBy` (Head Teacher) and `teachers[]` (Co-Teachers) |
| `server/models/Enrollment.js` | Student ↔ Batch active enrollment gating access to lectures |
| `server/models/Lecture.js` | Recorded (`youtube`) & live (`livekit`) batch lectures, plus YouTube broadcast/stream tracking |
| `server/models/LectureDoubt.js` | Q&A / doubt comments attached to lectures (`isPinned` support) |
| `server/models/Progress.js` | Student per-lecture watch percentage, completed flag, timestamps |
| `server/models/Notification.js` | Persistent in-app notifications shown in navbar bell popover |

### Express Routes (`server/routes/`)
| Path | Responsibility |
|---|---|
| `server/routes/auth.js` | Student signup, login, logout, sliding `/me`, forgot/reset password |
| `server/routes/batches.js` | Batch CRUD, options dropdown, student enroll, Head Teacher co-teacher management |
| `server/routes/lectures.js` | MongoDB search/filter/paginated lectures, detail view, create/edit/delete with ownership checks + FCM push |
| `server/routes/doubts.js` | Load/post/pin/delete lecture doubts |
| `server/routes/livekit.js` | LiveKit status, scoped room token minting, YouTube RTMP Egress start/stop (OAuth-aware + `.env` fallback) |
| `server/routes/youtube.js` | YouTube OAuth status, Admin toggles, OAuth start/callback, disconnect (user & Admin teacher revoke) |
| `server/routes/progress.js` | Role-aware `/dashboard` stats/latest/remaining (`$lookup` + `$facet`), student progress update/toggle |
| `server/routes/notifications.js` | List paginated notifications, read/read-all, FCM device-token register/unregister |
| `server/routes/settings.js` | Read/update profile, notification preferences, change password |
| `server/routes/admin.js` | Admin-only teacher list (with lecture counts & YouTube pill), create, update, password reset, delete |

### Utilities (`server/utils/`)
| Path | Responsibility |
|---|---|
| `server/utils/crypto.js` | AES-256-GCM `encryptSecret()` / `decryptSecret()` for OAuth refresh tokens |
| `server/utils/email.js` | `nodemailer` SMTP sender for password reset emails (console fallback in local dev) |
| `server/utils/firebase.js` | Crash-proof modular `firebase-admin` v14 FCM sender (`sendPushToUsers`) with stale token pruning |
| `server/utils/query.js` | `escapeRegex`, `parsePagination`, `buildPaginationMeta`, `isValidObjectId` |
| `server/utils/tokens.js` | JWT signing, cookie attach/clear helpers (`400d` remember-me max), SHA-256 reset token helpers |
| `server/utils/validators.js` | Strict Zod validation schemas (`validateBody`) |
| `server/utils/youtube.js` | `extractYouTubeVideoId`, `buildYouTubeThumbnail`, Google OAuth helpers, channel resolver, live broadcast create/complete |

---

## Frontend (`client/`)

### Config & Public Assets
| Path | Responsibility |
|---|---|
| `client/package.json` | React, Vite, Tailwind v4, React Router 7, LiveKit components, Firebase v13 |
| `client/vite.config.js` | Vite config (`@tailwindcss/vite` + `/api` proxy to `localhost:5000`) |
| `client/index.html` | HTML entry, PWA manifest link, theme color `#4f46e5`, favicon |
| `client/capacitor.config.json` | Android wrapper config (`com.jnvmissions.app`, `webDir: 'dist'`) |
| `client/.env.example` | Public client env template (`VITE_API_URL`, `VITE_SITE_URL`, `VITE_FIREBASE_*`) |
| `client/public/favicon.svg` | Brand favicon |
| `client/public/manifest.webmanifest` | Installable PWA web manifest |
| `client/public/firebase-messaging-sw.js` | Background Web Push service worker (standard `PushEvent`, zero secrets) |

### App Entry, Context, Hooks & Helpers (`client/src/`)
| Path | Responsibility |
|---|---|
| `client/src/main.jsx` | React root mount with `ThemeProvider` and `AuthProvider` |
| `client/src/App.jsx` | Route table (Landing, Auth, Protected Dashboard/Batches/Lectures/Watch/Teachers/Settings) |
| `client/src/index.css` | Tailwind v4 import + colorful Light/Dark CSS variables (`--primary`, `--surface`, `--border`, etc.) |
| `client/src/context/AuthContext.jsx` | Current user session state, `login`, `register`, `logout`, `refreshUser` |
| `client/src/context/ThemeContext.jsx` | Light/Dark theme state persisted in `localStorage` |
| `client/src/hooks/useDebounce.js` | 350ms debounce hook for search inputs |
| `client/src/lib/api.js` | Credentialed `fetch` wrapper (`credentials: 'include'`, safe JSON error handling) |
| `client/src/lib/constants.js` | Shared subjects list & UI constants |
| `client/src/lib/firebase.js` | Client FCM setup (`isWebPushConfigured`, `enableWebPush`, `disableWebPush`) |
| `client/src/lib/youtube.js` | Client YouTube URL/ID parsing & thumbnail helpers |
| `client/src/data/landingData.js` | Hardcoded public `@JNVMISSIONS` showcase videos, course cards, FAQs (never in DB) |

### Pages (`client/src/pages/`)
| Path | Responsibility |
|---|---|
| `client/src/pages/LandingPage.jsx` | Public coaching landing page + standalone PWA/Capacitor auto-login redirect |
| `client/src/pages/LoginPage.jsx` | One-screen Student / Teacher / Admin login (`rememberMe` default checked) |
| `client/src/pages/SignupPage.jsx` | One-screen Students-only signup (no role/exam picker, no password strength meter) |
| `client/src/pages/ForgotPasswordPage.jsx` | Request password reset email |
| `client/src/pages/ResetPasswordPage.jsx` | Set new password from single-use reset link |
| `client/src/pages/DashboardPage.jsx` | Role-aware dashboard (Student stats/continue/remaining; Teacher `My Batches` & stats) |
| `client/src/pages/BatchesPage.jsx` | Search/paginated batch list, create/edit/delete batch, student enroll, invite co-teachers |
| `client/src/pages/LecturesPage.jsx` | Search/filter/paginated lecture cards, add recorded/LiveKit lecture, locked badge for co-teachers |
| `client/src/pages/WatchLecturePage.jsx` | Renders `<LiveRoom />` for active LiveKit rooms, or YouTube auto-complete player + watermark + Q&A |
| `client/src/pages/TeachersPage.jsx` | Admin-only faculty management table (YouTube pill + disconnect, reset password, toggle active, delete) |
| `client/src/pages/SettingsPage.jsx` | Centered flat cardless settings (Profile, Notifications + Push Alerts, YouTube OAuth, Appearance, Password) |

### Components (`client/src/components/`)
| Path | Responsibility |
|---|---|
| `auth/AuthLayout.jsx` | Split-screen auth frame with Class 6 progress snapshot (zero vertical scroll on desktop) |
| `auth/ProtectedRoute.jsx` | Auth + optional role gate redirecting unauthenticated users to `/login` |
| `batches/ManageBatchTeachersModal.jsx` | Head Teacher / Admin modal to search, invite, and remove co-teachers on a batch |
| `layout/DashboardLayout.jsx` | Minimal sidebar (`Dashboard`, `Batches`, `Lectures`, `Teachers` [Admin], `Settings`), mobile drawer, notification bell |
| `lectures/LectureModal.jsx` | Create/edit lecture modal (`Go Live In-App (LiveKit)` vs `Recorded Video (YouTube)`) |
| `lectures/LiveRoom.jsx` | Embedded LiveKit classroom (`VideoConference` + `RoomAudioRenderer`) + `Stream to YouTube` / `End Live` strip |
| `lectures/LiveDoubtChat.jsx` | Recorded lecture Q&A panel (loads once from MongoDB, no polling, teacher pin/delete) |
| `settings/YouTubeOAuthSection.jsx` | Admin Institute channel + teacher OAuth toggle + fallback toggle; Teacher personal connect (hidden when disabled) |
| `ui/Pagination.jsx` | Fixed page-based pagination bar |
| `ui/Skeleton.jsx` | Loading skeletons for cards, dashboard, and tables |
| `landing/*` | `Navbar`, `HeroSection`, `CourseCategoriesSection`, `FreeLecturesSection`, `StudyResourcesSection`, `PortalBannerSection`, `YoutubeCommunitySection`, `FaqSection`, `Footer` |
