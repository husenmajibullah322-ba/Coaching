# JNV MISSIONS — Class 6 Coaching Platform

Official web & mobile-ready coaching platform for **JNV MISSIONS** (`@JNVMISSIONS`, Deoria, UP) — built for **Jawahar Navodaya Vidyalaya (JNVST Class 6)** and **Sainik School (AISSEE Class 6)** entrance exam preparation.

> **Developers & AI Agents:** Read [AGENTS.md](./AGENTS.md) and [`docs/`](./docs/) for architecture diagrams, complete file maps, API references, database schemas, and project rules.

---

## Features

- **Public Coaching Landing Page** — Student-friendly colorful design (Light + deep-navy Dark mode), frosted-glass scroll navbar, and real free `@JNVMISSIONS` YouTube preview videos.
- **Persistent Role-Based Auth** — Students register themselves; Teachers are created by Admin. Password reset via email link. Sessions stay signed in automatically (**400-day cookie** with sliding renewal on every visit).
- **Multi-Teacher Batches** — Head Teachers create batches and invite Co-Teachers. Students enroll in batches to unlock lectures.
- **Recorded Lectures (₹0 Storage)** — Unlisted YouTube embeds using the official IFrame API with auto-mark complete (on `ENDED` or `>= 90%`) and a faint student watermark.
- **In-App Live Classes (LiveKit Cloud)** — Teachers click **Go Live In-App** directly inside the app (no OBS or YouTube Studio needed) with built-in camera, mic, screen share, and instant live chat.
- **Admin & Teacher YouTube OAuth 2.0** — Connect the main Institute channel (`@JNVMISSIONS`) and optionally toggle ON personal YouTube connections for individual teachers. Live classes automatically create **Unlisted** YouTube broadcasts and save replays without stream key collisions.
- **Lock-Screen Push Alerts (Firebase FCM)** — Instant notifications for new lectures, live classes, and co-teacher invites across Web and Android.
- **Server-Side Search & Pagination** — All search, filtering, sorting, counting, and fixed page-based pagination run inside MongoDB with debounced search and loading skeletons.
- **Play Store Ready (PWA + Capacitor)** — Installable web app & Android wrapper config with automatic redirect from `/` to `/dashboard` when signed in.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite 6, Tailwind CSS v4, React Router 7, `lucide-react` (Pure JS/JSX) |
| Backend | Express.js 4, MongoDB Atlas (Mongoose 9), Zod 4, Helmet, `express-rate-limit` |
| Hosting | Vercel Serverless Functions (`api/index.js` + `vercel.json`) |
| Live Classroom | LiveKit Cloud (`livekit-server-sdk`, `@livekit/components-react`) |
| Video Storage & Live Replays | YouTube Unlisted + YouTube Data API v3 (OAuth 2.0) |
| Push Notifications | Firebase Cloud Messaging (`firebase-admin` v14 + `firebase` v13) |
| Mobile App | PWA Manifest + Capacitor Android config (`client/capacitor.config.json`) |

---

## Quick Start (Local Development)

### 1. Prerequisites
- **Node.js 20+** (and `npm`)
- Free accounts for: **MongoDB Atlas**, **LiveKit Cloud**, **Firebase**, and (for auto-YouTube OAuth) **Google Cloud Console**

### 2. Install Dependencies
From the **root folder** (`coaching-app/`):
```powershell
npm run install:all
```

Or install each folder separately:
```powershell
npm --prefix client install
npm --prefix server install
```

> **Adding a new package later?** Always target `client/` or `server/` — do not install dependencies in the root folder:
> ```powershell
> npm --prefix client install <package-name>
> npm --prefix server install <package-name>
> ```

### 3. Create Environment Files
Copy the example templates (do **NOT** commit real `.env` files — `.gitignore` ignores them automatically):
```powershell
# Windows PowerShell
Copy-Item .env.example .env
Copy-Item client\.env.example client\.env
```
```bash
# macOS / Linux / Git Bash
cp .env.example .env
cp client/.env.example client/.env
```
Follow the **Step-by-Step `.env` Setup Guide** below to fill in every key.

### 4. Seed the Initial Admin Account
Once `MONGODB_URI` and `ADMIN_*` are set in root `.env`:
```powershell
npm run seed
```
This creates your Admin account (email from `ADMIN_EMAIL`, password from `ADMIN_PASSWORD`).

### 5. Start Both Dev Servers
Open two terminals in the root folder:
```powershell
# Terminal 1 — Express API (http://localhost:5000, auto-reloads on save)
npm run dev:server

# Terminal 2 — React Vite Client (http://localhost:5173)
npm run dev
```

Or run them directly from each subfolder:
```powershell
# Server (with auto-reload)      # Client
cd server; npm run dev           cd client; npm run dev

# Server (without --watch / prod-like start)
npm --prefix server run start
```

### 6. Verify Both Servers Are Running
```powershell
# Windows PowerShell
Invoke-RestMethod http://localhost:5000/api/health
```
```bash
# macOS / Linux / Git Bash
curl http://localhost:5000/api/health
```
You should receive `{"success":true,"service":"JNV MISSIONS API","status":"ok",...}` and see the app at `http://localhost:5173`.

### Useful Root Scripts
| Command | What it does |
|---|---|
| `npm run install:all` | Installs dependencies in both `client/` and `server/` |
| `npm run dev` | Starts Vite dev server on `http://localhost:5173` |
| `npm run dev:server` | Starts Express API with `node --watch` on `http://localhost:5000` |
| `npm --prefix server run start` | Starts Express API directly without `--watch` |
| `npm run build` | Builds the production React bundle into `client/dist` |
| `npm run preview` | Previews the built `client/dist` bundle locally |
| `npm run seed` | Seeds the initial Admin account into MongoDB |

---

## Step-by-Step `.env` Setup Guide

> **Important:** There are **two** env files:
> - **Root `.env`** (`coaching-app/.env`) — Server secrets (never exposed to browser)
> - **Client `client/.env`** (`coaching-app/client/.env`) — Public `VITE_*` browser config only

---

### A. Root `.env` (Server)

#### 1. Public URLs & Port
```env
NODE_ENV=development
PORT=5000
CLIENT_URL=http://localhost:5173
SERVER_URL=http://localhost:5000
```
- In production (Vercel), set `CLIENT_URL` and `SERVER_URL` to your live HTTPS domain (comma-separate multiple allowed origins in `CLIENT_URL` if needed).

#### 2. `MONGODB_URI` — MongoDB Atlas (Free M0)
1. Go to [mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas) and sign in.
2. Create a free **M0 Shared** cluster (choose **Mumbai `ap-south-1`** for lowest latency in India).
3. Go to **Database Access** → **Add New Database User** → choose **Password** auth → copy the username & password.
4. Go to **Network Access** → **Add IP Address** → **Allow Access From Anywhere (`0.0.0.0/0`)** *(required for Vercel serverless)*.
5. Go to **Database** → **Connect** → **Drivers (Node.js)** → copy the connection string and add the database name `jnv-missions` before `?`:
   ```env
   MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/jnv-missions?retryWrites=true&w=majority
   ```

#### 3. `JWT_SECRET` & `TOKEN_ENCRYPTION_KEY`
Generate two separate random secrets in PowerShell:
```powershell
# Generate JWT_SECRET
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"

# Generate TOKEN_ENCRYPTION_KEY (encrypts YouTube OAuth refresh tokens with AES-256-GCM)
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```
Paste them into root `.env`:
```env
JWT_SECRET=<paste-first-96-char-hex>
JWT_COOKIE_NAME=jnv_session
JWT_EXPIRES_IN=30d
JWT_REMEMBER_EXPIRES_IN=400d
TOKEN_ENCRYPTION_KEY=<paste-second-64-char-hex>
```
> Keep `JWT_REMEMBER_EXPIRES_IN=400d` so kids stay signed in indefinitely (400 days is the browser cookie max, and `/api/auth/me` renews it automatically).

#### 4. `SMTP_*` — Gmail App Password (Forgot Password Emails)
Leave `SMTP_USER` and `SMTP_PASS` blank during local dev if you want reset links printed directly in the server terminal. For real emails:
1. Enable **2-Step Verification** on your Google account.
2. Go to **Google Account → Security → App passwords**.
3. Create an App Password named `JNV MISSIONS` and copy the 16-character password (no spaces).
4. Fill in root `.env`:
   ```env
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=465
   SMTP_SECURE=true
   SMTP_USER=yourgmail@gmail.com
   SMTP_PASS=<16-char-app-password>
   EMAIL_FROM="JNV MISSIONS <yourgmail@gmail.com>"
   ```

#### 5. Initial Admin Account
```env
ADMIN_NAME=JNV Missions Admin
ADMIN_EMAIL=admin@jnvmissions.example
ADMIN_PASSWORD=YourStrongAdminPassword!1
```
Run `npm run seed` once after saving.

#### 6. LiveKit Cloud (`LIVEKIT_*`) — In-App Go Live (Free Build Plan)
1. Sign up at [cloud.livekit.io](https://cloud.livekit.io) (no credit card required for the free Build plan).
2. Create a new project (choose nearest region, e.g. India/Singapore).
3. Go to **Settings → Keys** → click **Create New Key**.
4. Copy the WebSocket URL, API Key, and API Secret into root `.env`:
   ```env
   LIVEKIT_URL=wss://your-project-xxxxxx.livekit.cloud
   LIVEKIT_API_KEY=APIxxxxxxxxxxxx
   LIVEKIT_API_SECRET=xxxxxxxxxxxxxxxxxxxxxxxx
   ```
> Free Build plan caps: 100 concurrent participants and 2 concurrent Egress (YouTube push) streams.

#### 7. Google OAuth 2.0 + YouTube Data API v3 (`GOOGLE_OAUTH_*`)
Enables **Connect Institute Channel** (Admin) and optional **Connect My YouTube** (Teachers) so LiveKit streams automatically create **Unlisted** YouTube live broadcasts and save replays without stream key collisions.

1. Go to [console.cloud.google.com](https://console.cloud.google.com) and create (or select) a project.
2. Open **APIs & Services → Library** → search **YouTube Data API v3** → click **Enable**.
3. Open **APIs & Services → OAuth consent screen**:
   - Choose **External** → enter App Name (`JNV MISSIONS`), support email, and developer contact email.
   - Under **Data Access / Scopes**, add:
     - `https://www.googleapis.com/auth/youtube`
     - `https://www.googleapis.com/auth/youtube.force-ssl`
   - Under **Test users**, add your Admin Gmail and any Teacher Gmail accounts.
   - *Important:* While in **Testing** mode, Google expires refresh tokens after **7 days**. Switch the app to **In Production** when ready so tokens don't expire every week (your internal teachers just click **Advanced → Continue** once).
4. Open **APIs & Services → Credentials → Create Credentials → OAuth client ID**:
   - Application type: **Web application**
   - **Authorized redirect URIs** (add both local and production):
     - Local: `http://localhost:5000/api/youtube/oauth/callback`
     - Prod: `https://your-domain.vercel.app/api/youtube/oauth/callback`
5. Copy Client ID & Client Secret into root `.env`:
   ```env
   GOOGLE_OAUTH_CLIENT_ID=xxxxxxxxxxxx-xxxxxxxxxxxxxxxx.apps.googleusercontent.com
   GOOGLE_OAUTH_CLIENT_SECRET=GOCSPX-xxxxxxxxxxxxxxxx
   GOOGLE_OAUTH_REDIRECT_URI=http://localhost:5000/api/youtube/oauth/callback
   ```
> **After starting the app:** Sign in as Admin → **Settings → YouTube Channels** → click **Connect Channel** to link `@JNVMISSIONS`, and optionally flip on **Allow teachers to connect their own YouTube channel**.

#### 8. Optional Static YouTube RTMP Fallback (`YOUTUBE_*`)
Only needed if you want LiveKit's **Stream to YouTube** button to work **without** setting up Google OAuth:
1. Open **YouTube Studio → Create → Go live → Stream**.
2. Set visibility to **Unlisted**.
3. Copy **Stream URL** and **Stream key** into root `.env`:
   ```env
   YOUTUBE_RTMP_URL=rtmp://a.rtmp.youtube.com/live2
   YOUTUBE_STREAM_KEY=xxxx-xxxx-xxxx-xxxx
   ```
*(Note: A single static key only supports 1 YouTube stream at a time, and replay links are added manually after class ends. OAuth above removes both limits.)*

#### 9. `FIREBASE_SERVICE_ACCOUNT_JSON` — Firebase Admin SDK (Server Push Alerts)
1. Go to [console.firebase.google.com](https://console.firebase.google.com) → open your project.
2. Click the gear icon → **Project settings → Service accounts**.
3. Click **Generate new private key** → **Generate key** (downloads a `.json` file).
4. Compress that JSON to **one single line** in PowerShell:
   ```powershell
   (Get-Content -Raw "$env:USERPROFILE\Downloads\your-firebase-adminsdk.json" | ConvertFrom-Json | ConvertTo-Json -Compress)
   ```
5. Wrap the output in **single quotes** inside root `.env` *(critical so `\n` escapes in `private_key` stay intact!)*:
   ```env
   FIREBASE_SERVICE_ACCOUNT_JSON='{"type":"service_account",...}'
   ```
6. Delete the downloaded `.json` file from `Downloads` once pasted, and **never commit `.env`**.

---

### B. Client `client/.env` (Browser Public Config)

```env
# Leave blank locally so Vite proxies /api -> http://localhost:5000
VITE_API_URL=
VITE_SITE_URL=http://localhost:5173
VITE_GOOGLE_CLIENT_ID=

# Firebase Web App Config (FCM Push Notifications)
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project
VITE_FIREBASE_MESSAGING_SENDER_ID=1234567890
VITE_FIREBASE_APP_ID=1:1234567890:web:xxxxxxxxxxxx
VITE_FIREBASE_VAPID_KEY=Bxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

#### How to Get the Firebase Web Config & VAPID Key
1. In Firebase Console → **Project settings → General**.
2. Scroll to **Your apps** → click the **Web `</>`** icon → register an app (e.g. `JNV MISSIONS Web`).
3. Copy `apiKey`, `authDomain`, `projectId`, `messagingSenderId`, and `appId` into the `VITE_FIREBASE_*` keys above.
4. Go to **Project settings → Cloud Messaging**.
5. Scroll to **Web configuration → Web Push certificates** → click **Generate key pair**.
6. Copy the generated **Key pair** string into `VITE_FIREBASE_VAPID_KEY`.

Restart `npm run dev` and `npm run dev:server` after editing either `.env` file.

---

## Changing Client ↔ Server URLs

| Scenario | `client/.env` (`VITE_API_URL`) | Root `.env` (`CLIENT_URL` / `SERVER_URL`) |
|---|---|---|
| **Local Dev (default)** | Leave **blank** (`vite.config.js` proxies `/api` → `http://localhost:5000`) | `CLIENT_URL=http://localhost:5173`, `SERVER_URL=http://localhost:5000` |
| **Single Vercel Deploy (recommended)** | Leave **blank** (`vercel.json` routes `/api/*` → `api/index.js` on same domain) | Set both to `https://your-app.vercel.app` |
| **Separate API Server / Android App** | `VITE_API_URL=https://api.yourdomain.com/api` *(include `/api`)* | Add frontend origin to `CLIENT_URL` (comma-separated for multiple) & update `SERVER_URL` + `GOOGLE_OAUTH_REDIRECT_URI` |
| **Different Local Port (e.g. `8080`)** | Leave blank and update `target` in `client/vite.config.js` *(or set `VITE_API_URL=http://localhost:8080/api`)* | `PORT=8080`, `SERVER_URL=http://localhost:8080` |

> **Cross-domain cookie note:** Session cookies currently use `SameSite=Lax`, which works best when client and server share the **same domain** (default Vercel setup or Vite proxy). If you host them on two separate domains later, update `server/utils/tokens.js` to use `sameSite: 'none'` with `secure: true` over HTTPS. For Android/Capacitor builds, set `VITE_API_URL=https://your-app.vercel.app/api` before running `npm run build`.

---

## Deploying to Vercel

1. Push the **root** repository (`coaching-app/`) to GitHub.
2. Import the repository in **Vercel** — `vercel.json` is already configured:
   - Build command: `npm --prefix client run build`
   - Output directory: `client/dist`
   - `/api/*` automatically routes to `api/index.js` (Express serverless function)
3. Add **all** environment variables from **both** root `.env` and `client/.env` inside **Vercel Project → Settings → Environment Variables**.
   - Update `CLIENT_URL` and `SERVER_URL` to your `https://your-app.vercel.app` domain.
   - Update `GOOGLE_OAUTH_REDIRECT_URI` to `https://your-app.vercel.app/api/youtube/oauth/callback` and add that exact URI in Google Cloud Console.
   - Paste `FIREBASE_SERVICE_ACCOUNT_JSON` **without** surrounding quotes in the Vercel dashboard (raw single-line JSON string).
   - Use fresh strong values for `JWT_SECRET`, `TOKEN_ENCRYPTION_KEY`, and `ADMIN_PASSWORD`.
4. Deploy!

---

## Android Play Store Wrapper (Capacitor)

The app already includes [client/public/manifest.webmanifest](client/public/manifest.webmanifest) and [client/capacitor.config.json](client/capacitor.config.json) (`appId: com.jnvmissions.app`), plus auto-login redirect (`/` → `/dashboard`) when opened as an installed app.

```powershell
cd client
npm run build
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap add android
npx cap sync android
npx cap open android
```
Build the signed `.aab` in Android Studio and upload it to Google Play Console.

---

## Troubleshooting

- **Changed `.env` or `client/.env` and nothing updated:** Restart both `npm run dev` and `npm run dev:server`. Vite and Express only read `.env` on startup.
- **Firebase Admin JSON parse error:** In local root `.env`, wrap `FIREBASE_SERVICE_ACCOUNT_JSON` in **single quotes** (`'{"type":"service_account",...}'`). Double quotes break `\n` escapes in `private_key`.
- **Google OAuth stops working after 7 days:** Your OAuth consent screen in Google Cloud Console is still in **Testing** mode. Switch it to **In Production** to remove the 7-day refresh token expiry.
- **Google OAuth `redirect_uri_mismatch`:** Verify `GOOGLE_OAUTH_REDIRECT_URI` in `.env` matches **character-for-character** with an Authorized redirect URI in Google Cloud Console.
- **LiveKit `Stream to YouTube` button is disabled:** Either connect a YouTube channel in **Settings → YouTube Channels**, or add `YOUTUBE_RTMP_URL` + `YOUTUBE_STREAM_KEY` to root `.env`.
- **Forgot Password link not arriving:** If `SMTP_USER` / `SMTP_PASS` are empty, reset links print in the Express server terminal instead of emailing.
- **Port 5000 or 5173 busy:** Stop old dev server terminals before starting a new one.

---

## Documentation Index

- **[AGENTS.md](./AGENTS.md)** — AI agent operating guide, hard constraints, coding rules, and technical gotchas
- **[docs/architecture.md](./docs/architecture.md)** — System diagram, auth & session flow, multi-teacher permissions, LiveKit + YouTube OAuth routing, FCM push flow
- **[docs/file-map.md](./docs/file-map.md)** — Complete file-by-file map of `api/`, `server/`, and `client/`
- **[docs/api-and-models.md](./docs/api-and-models.md)** — All 8 Mongoose schemas and complete `/api/*` endpoint reference
