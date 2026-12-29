# AGENTS.md — AI Agent Operating Guide

Read this file **before** making any edits to **JNV MISSIONS** (`coaching-app`). It defines non-negotiable constraints, repo conventions, and known gotchas.

Deep-dive docs (load only what you need):
- [`docs/architecture.md`](./docs/architecture.md) — system diagram, auth flow, multi-teacher permissions, LiveKit + YouTube OAuth routing
- [`docs/file-map.md`](./docs/file-map.md) — complete file-by-file responsibility map
- [`docs/api-and-models.md`](./docs/api-and-models.md) — all 8 Mongoose models & every `/api/*` route
- [`README.md`](./README.md) — human setup, `.env` instructions, Vercel deploy, Capacitor Android guide

---

## 1. Hard Technical Constraints

- **Pure JavaScript ONLY — NO TypeScript.** Use `.js` and `.jsx` exclusively. Do not add `tsconfig.json`, `.ts`, or `.tsx`.
- **Single Root Git Repo:** Always run `git` commands and commit in the **root folder** (`coaching-app/`), never inside `client/` or `server/`. Keep `.env`, `client/.env`, `node_modules/`, `dist/`, `.npm-cache/`, and `.vercel/` ignored.
- **Zero Secrets in Code or Docs:** Never commit or echo real API keys, MongoDB URIs, JWT secrets, OAuth secrets, or Firebase private keys. Client `VITE_*` variables are public only.
- **Windows PowerShell 5.1:** Do not use `&&` / `||` chaining or bash-only flags (`head -n`, `rm -rf`, `grep`). Use `;` and PowerShell cmdlets.
- **Discuss Before Acting:** If the user prefixes a request with `DISCUSS FIRST =>`, **do not edit files or run mutating commands** — analyze and propose first, then wait for explicit approval.

---

## 2. Non-Negotiable Product & UX Rules

- **Public Signup = Students Only:** `/signup` and `POST /api/auth/register` only create `role: 'student'`. Never add role pickers or target exam selectors to signup. Admin creates teachers via `/teachers`.
- **Simple Password Rule:** Minimum **6 characters**, maximum **72 characters**. Do NOT add uppercase/symbol complexity rules or password strength meters.
- **Persistent Sessions (Kids App):** `rememberMe` defaults to `true`. Cookie `maxAge` is **400 days** (`JWT_REMEMBER_EXPIRES_IN=400d`) with sliding renewal on `GET /api/auth/me`.
- **Minimal Auth UI & Jargon-Free Copy:** Login/Signup/Forgot/Reset must fit cleanly on one screen (`lg:h-[100dvh]`) with zero unnecessary scrolling. Never show security jargon (`SHA-256`, `HttpOnly`, `bcrypt`, `DB`) in student-facing UI copy.
- **Landing Page vs. Batch Lectures Separation:** Public free `@JNVMISSIONS` YouTube videos live strictly in `client/src/data/landingData.js` on the Landing Page. Never seed or mix them into the MongoDB `Lecture` collection.
- **Minimal Sidebar Only:** Only `Dashboard`, `Batches`, `Lectures`, `Teachers` (Admin only), and `Settings`. Do NOT add locked "Coming Soon" tabs.
- **Colorful Student-Friendly Theme (NOT Monochrome):** Royal Indigo primary (`#4f46e5`) with cheerful soft accents (Saffron/Amber, Emerald, Sky, Violet, Rose). Light default + deep-navy Dark mode. YouTube thumbnails must stay **full color** (no `grayscale`).
- **Settings Page Layout:** Centered, flat, cardless layout (`max-w-2xl mx-auto`). Use explicit `borderBottom: '1px solid var(--border)'` hairline dividers — **do NOT use Tailwind v4 `divide-y`** (renders harsh dark borders here).
- **No Live-Class Scheduling:** Do not add `scheduledAt` or `'scheduled'` status to live classes. Teachers go live immediately.
- **No Chat Polling:** Live class chat uses LiveKit's built-in WebRTC data channel. Recorded lecture Q&A (`LiveDoubtChat.jsx`) loads once from MongoDB. Never add `setInterval` polling loops.

---

## 3. Server-Side Security & MongoDB Rules

- **All Filtering, Searching, Sorting, Counting & Pagination Run in MongoDB:** Never fetch bulk documents into Node/JS and filter in memory. Use `useDebounce(search, 350)` on the client and fixed **page-based pagination** (`9/page` for lectures/batches, `10/page` for teachers) with matching skeletons (`Skeleton.jsx`). No infinite scroll.
- **Minimal Projections Only:** Always use `.select(...)` / `$project` to return only fields needed by the UI.
- **Secret Fields Stay Hidden:** `passwordHash`, `resetPasswordTokenHash`, `fcmTokens`, `youtube.encryptedRefreshToken`, and `instituteYouTube.encryptedRefreshToken` MUST remain `select: false`.
- **Encrypt OAuth Refresh Tokens:** Always encrypt/decrypt Google refresh tokens via `server/utils/crypto.js` (AES-256-GCM using `TOKEN_ENCRYPTION_KEY`). Never send OAuth tokens to the browser.
- **Strict Validation & Ownership Checks:** Use Zod `.strict()` schemas in `server/utils/validators.js`. Verify batch membership and lecture ownership server-side (Head Teacher / Admin can edit/delete any lecture in a batch; Co-Teacher can only edit/delete their own).

---

## 4. Known Library & Codebase Gotchas

- **`firebase-admin` v14.7.0 (ESM):** The legacy namespace API (`admin.credential.cert`, `admin.apps`, `admin.messaging()`) does NOT exist on the default import. Always use modular imports:
  ```js
  import { initializeApp, cert, getApps } from 'firebase-admin/app';
  import { getMessaging } from 'firebase-admin/messaging';
  ```
- **Preserve `server/utils/youtube.js` Exports:** Both `server/routes/lectures.js` and `server/routes/livekit.js` depend on this file. **Never overwrite** `extractYouTubeVideoId` or `buildYouTubeThumbnail` when editing YouTube OAuth helpers.
- **Mongoose 9 Deprecation:** Use `{ returnDocument: 'after' }` instead of `{ new: true }` in `findOneAndUpdate`.
- **Local `.env` Quote Handling:** `FIREBASE_SERVICE_ACCOUNT_JSON` in root `.env` must be wrapped in **single quotes** (`'{"type":"service_account",...}'`) so `dotenv` preserves `\n` escapes inside `private_key`.
- **LiveKit Host Conversion:** `EgressClient` expects `https://` (or `http://`), NOT `wss://`. Use `getLiveKitHttpHost()` in `server/routes/livekit.js`.
- **LiveKit SDK Note:** `StartRoomCompositeEgress` works in `livekit-server-sdk` v2.21.0 (used for RTMP push to YouTube). Before changing LiveKit SDK API calls, read the `reading-livekit-docs` skill or inspect installed `server/node_modules/livekit-server-sdk/dist/*.d.ts`.
- **Public Service Worker:** `client/public/firebase-messaging-sw.js` uses standard `PushEvent` so zero Firebase keys live inside `public/`.
- **Root `package.json` Scripts:** Both `client/` and `server/` have independent `package.json` files; run `npm run dev`, `npm run dev:server`, `npm run build`, and `npm run seed` from the root folder.

---

## 5. Verification Checklist After Edits

1. **Client build:** Run `npm run build` from root and ensure Vite compiles cleanly with zero errors.
2. **Server check:** Confirm the Express dev server (`npm run dev:server`, port `5000`) reloaded with no syntax/import errors:
   ```powershell
   Invoke-RestMethod http://localhost:5000/api/health
   ```
3. **Auth guard check on new routes:** Verify unauthenticated requests return `401` (or `302` for OAuth callback).
4. **Unit checks for helpers:** When changing `crypto.js`, `youtube.js`, or `firebase.js`, run a short `node --input-type=module` check inside `Push-Location server` without printing real secrets.
5. **Clean git status:** Confirm `.env` and `client/.env` remain ignored (`git check-ignore -v .env client/.env`).
