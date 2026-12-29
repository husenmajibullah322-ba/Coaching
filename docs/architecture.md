# Architecture — JNV MISSIONS

High-level system design, data flows, permissions, and service boundaries for **JNV MISSIONS** (`@JNVMISSIONS`).

---

## 1. System Architecture

```mermaid
flowchart LR
    User["Student / Teacher / Admin\n(Web Browser, PWA, Android App)"]
    Client["React + Vite + Tailwind v4\n(client/dist on Vercel CDN)"]
    API["Express.js API\n(api/index.js Serverless on Vercel)"]
    DB[("MongoDB Atlas\n(Users, Batches, Lectures, Progress, AppSettings)")]
    LK["LiveKit Cloud\n(WebRTC Live Class + Chat + RTMP Egress)"]
    YT["YouTube\n(Unlisted Videos & Data API v3 OAuth)"]
    FCM["Firebase Cloud Messaging\n(Lock-Screen Push Alerts)"]
    SMTP["SMTP Server\n(Forgot Password Emails)"]

    User --> Client
    Client -- "REST + HttpOnly Cookie (/api/*)" --> API
    API --> DB
    API -- "Mint Scoped Room Token / Start Egress" --> LK
    Client <-- "WebRTC Video / Audio / Screen / Chat" --> LK
    LK -- "Background RTMP Stream" --> YT
    API -- "OAuth 2.0 + Auto Broadcasts" --> YT
    Client -- "Official YT IFrame API (Unlisted Embed)" --> YT
    API -- "firebase-admin v14" --> FCM
    FCM -- "PushEvent" --> User
    API --> SMTP
```

### Why Each Service Exists
| Service | Responsibility | Cost Tier |
|---|---|---|
| **Vercel + Express** | Auth, Batches, Lectures, Progress, Admin, OAuth token management | Free Hobby |
| **MongoDB Atlas** | All structured data, server-side search/filter/pagination (`$lookup` + `$facet`) | Free M0 |
| **LiveKit Cloud** | 1-click in-app Go Live (browsers cannot send raw RTMP), sub-1s latency, built-in chat | Free Build (100 concurrent, 2 Egress) |
| **YouTube Unlisted** | Free unlimited storage & bandwidth for recorded lectures and live replays | ₹0 forever |
| **Firebase FCM** | Push notifications to browsers & Android devices (NOT used for chat) | Free Spark |

---

## 2. Authentication & Persistent Session Flow

- **Public signup (`POST /api/auth/register`)**: Strictly creates `role: 'student'`. Zod `.strict()` rejects injected `role` fields.
- **Teacher accounts**: Created exclusively by Admin (`POST /api/admin/teachers`).
- **Password hashing**: `bcryptjs` (12 rounds). Simple validation: **6–72 chars**.
- **Cookies & sliding sessions**:
  - `HttpOnly`, `SameSite=Lax`, `Secure` (in production) JWT cookie (`jnv_session`).
  - `rememberMe` defaults to `true` → `400d` max browser lifetime (`JWT_REMEMBER_EXPIRES_IN=400d`).
  - `GET /api/auth/me` re-issues a fresh cookie seamlessly so students stay logged in indefinitely.
- **Forgot / Reset password**:
  - Generates random token → stores **SHA-256 hash** with 15-minute expiry in MongoDB (`select: false`).
  - Emails raw link via `nodemailer` SMTP (or prints to terminal in local dev if SMTP creds are blank).
  - Single-use: clears token hash immediately on reset.
- **Mobile / PWA Auto-Login**:
  - `LandingPage.jsx` detects standalone PWA or Capacitor native mode and redirects authenticated users straight from `/` to `/dashboard`.

---

## 3. Multi-Teacher Batch & Permissions Matrix

A `Batch` has one **Head Teacher** (`createdBy`) and zero or more **Co-Teachers** (`teachers[]`). Students unlock a batch's lectures by enrolling (`Enrollment`, `status: 'active'`).

| Action | Admin | Head Teacher | Co-Teacher | Enrolled Student | Non-Enrolled Student |
|---|---|---|---|---|---|
| View batch & lectures | All | Own / joined | Own / joined | Enrolled only | Metadata only |
| Edit / delete batch | Yes | Yes | No | No | No |
| Invite / remove co-teachers | Yes | Yes | No | No | No |
| Add recorded lecture or Go Live | Yes | Yes | Yes | No | No |
| Edit / delete **own** lecture | Yes | Yes | Yes | No | No |
| Edit / delete **other teacher's** lecture | Yes | Yes | **No (`Locked` / `403`)** | No | No |
| Pin / delete doubts spam | Yes | Yes | Yes | No | No |
| Mark lecture progress / watch | — | — | — | Yes | **No (`403`)** |
| Manage teacher accounts & YouTube toggle | Yes | No | No | No | No |

---

## 4. In-App Live Class (LiveKit) & YouTube OAuth Routing

### Live Class Lifecycle
1. Teacher creates a `provider: 'livekit'` lecture in a batch → redirects straight to `/lectures/:id`.
2. `LiveRoom.jsx` calls `POST /api/livekit/token`:
   - Express verifies role & batch access (`Enrollment` check for students).
   - Mints a 2-hour scoped LiveKit JWT (`canPublish: isHost`, `roomAdmin: isHost`, `canPublishData: true` for built-in instant chat).
3. Teacher optionally clicks **Stream to YouTube** → `POST /api/livekit/egress/start`:
   - Express resolves the target YouTube channel using the priority order below.
   - If OAuth is resolved: creates an **Unlisted** `liveBroadcast` + unique non-reusable `liveStream` (so multiple teachers can stream concurrently without key collisions), binds them, stores `youtubeBroadcastId` / `youtubeStreamId` / `youtubeVideoId` / `thumbnailUrl`, and tells LiveKit Egress to push RTMP to that unique ingestion URL.
   - If only static `.env` RTMP keys exist: LiveKit pushes to `YOUTUBE_RTMP_URL/YOUTUBE_STREAM_KEY`.
4. Teacher clicks **End Live** → `POST /api/livekit/egress/stop`:
   - Stops LiveKit Egress, calls `liveBroadcasts/transition?broadcastStatus=complete` (when OAuth-managed), sets `liveStatus: 'ended'`, and preserves `youtubeVideoId` so absent students can watch the replay on the same page.

### YouTube OAuth Channel Resolution Priority
1. **Teacher's own channel** — used ONLY when `AppSetting.allowTeacherYouTubeOAuth === true` AND `teacher.youtube.connected === true`.
2. **Institute channel** (`AppSetting.instituteYouTube`) — used when `allowTeacherYouTubeOAuth === false`, OR when `fallbackToInstituteChannel === true`.
3. **Static `.env` RTMP fallback** — `YOUTUBE_RTMP_URL` + `YOUTUBE_STREAM_KEY` if set.
4. Otherwise `Stream to YouTube` stays disabled with a helpful tooltip.

### OAuth Security
- `GET /api/youtube/oauth/start?mode=institute|teacher` signs a 10-minute JWT `state` containing `{ purpose: 'yt-oauth', sub: userId, mode, nonce }`.
- `GET /api/youtube/oauth/callback` verifies `state`, exchanges the authorization code server-side, fetches channel snippet (`channels?mine=true`), encrypts `refresh_token` with **AES-256-GCM** (`server/utils/crypto.js`), saves it in MongoDB (`select: false`), and redirects cleanly back to `/settings`.
- Disconnect endpoints call Google's revoke URL best-effort and clear all channel fields & encrypted tokens.

---

## 5. Recorded Video Playback & Progress Tracking

- Watch page embeds YouTube Unlisted videos via the official `YT.Player` IFrame API with a faint student watermark overlay (`bottom-14 right-3`).
- Auto-marks a lecture complete when the player emits `ENDED` or reaches **`>= 90%`** watched (`PUT /api/progress/:lectureId`).
- Public free `@JNVMISSIONS` showcase videos live strictly in `client/src/data/landingData.js` and are **never** stored in MongoDB `Lecture`.

---

## 6. Push Notifications (Firebase FCM)

- Client enables browser/device alerts from `/settings` via `client/src/lib/firebase.js` (registers `client/public/firebase-messaging-sw.js` using standard `PushEvent`, obtains FCM token with `VITE_FIREBASE_VAPID_KEY`, posts to `POST /api/notifications/device-token`).
- Server (`server/utils/firebase.js`, modular `firebase-admin` v14 imports) sends multicast notifications via `sendEachForMulticast()` when lectures go live/published or co-teachers are invited, and automatically prunes invalid/expired tokens from `User.fcmTokens`.
- In-app notifications persist in the `Notification` collection and show in the navbar bell popover.

---

## 7. Server-Side MongoDB Pagination & Performance

- Zero bulk fetching: every list endpoint accepts `page`, `limit`, `search`, and filters.
- `Lecture`, `Batch`, and `User` (teachers) queries use escaped regex search + compound indexes + `$lookup`/`$facet` aggregations inside MongoDB.
- Client uses `useDebounce(input, 350)` and fixed page-based pagination (`9/page` lectures & batches, `10/page` teachers) with matching skeletons (`Skeleton.jsx`).
