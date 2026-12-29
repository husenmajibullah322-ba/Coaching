# Database Models & API Reference

Exact reference for all **8 Mongoose models** (`server/models/`) and every **Express endpoint** (`server/routes/`).

---

## 1. Mongoose Models

> **Security Rule:** Every field marked `select: false` is excluded from default queries and must never be serialized to the client.

### `User` (`server/models/User.js`)
- `name` (String, 2–80, required)
- `email` (String, unique, lowercase, indexed)
- `passwordHash` (String, **`select: false`**)
- `role` (`'student' | 'teacher' | 'admin'`, default `'student'`, indexed)
- `subjectSpecialty` (String, default `''`)
- `notificationPrefs`: `{ newLectures: true, announcements: true, emailUpdates: false }`
- `fcmTokens` (`[String]`, **`select: false`**)
- `youtube`:
  - `connected` (Boolean), `channelId`, `channelTitle`, `channelThumbnail`, `connectedAt`
  - `encryptedRefreshToken` (String, **`select: false`**, AES-256-GCM)
- `isActive` (Boolean, default `true`, indexed)
- `resetPasswordTokenHash` (String, **`select: false`**), `resetPasswordExpiresAt` (Date, **`select: false`**)
- `lastLoginAt` (Date)

### `AppSetting` (`server/models/AppSetting.js`)
Singleton document (`key: 'global'`, unique, immutable).
- `allowTeacherYouTubeOAuth` (Boolean, default `false`)
- `fallbackToInstituteChannel` (Boolean, default `true`)
- `instituteYouTube`:
  - `connected` (Boolean), `channelId`, `channelTitle`, `channelThumbnail`, `connectedBy` (ref `User`), `connectedAt`
  - `encryptedRefreshToken` (String, **`select: false`**, AES-256-GCM)

### `Batch` (`server/models/Batch.js`)
- `title`, `description`, `subject`, `isPublished`
- `createdBy` (ObjectId ref `User` — **Head Teacher**)
- `teachers` (`[ObjectId]` ref `User` — **Co-Teachers**)

### `Enrollment` (`server/models/Enrollment.js`)
- `userId` (ref `User`), `batchId` (ref `Batch`)
- `status` (`'active' | 'revoked'`)

### `Lecture` (`server/models/Lecture.js`)
- `title` (3–140), `description` (0–2000), `subject` (enum `ALLOWED_SUBJECTS`), `chapter`, `duration`
- `provider` (`'youtube' | 'livekit'`, default `'youtube'`, indexed)
- `livekitRoomName`, `egressId`
- `youtubeVideoId` (optional 11-char ID), `thumbnailUrl`
- `youtubeBroadcastId`, `youtubeStreamId`, `youtubeChannelOwner` (`'none' | 'manual' | 'institute' | 'teacher'`), `youtubeOwnerUserId` (ref `User`)
- `resources`: `[{ title, url }]`
- `batchId` (ref `Batch`, required, indexed)
- `type` (`'recorded' | 'live'`), `liveStatus` (`'live' | 'ended'`), `isPublished` (Boolean)
- `createdBy` (ref `User`, required, indexed)
- **Indexes:** `{ batchId, isPublished, createdAt }`, `{ batchId, isPublished, subject, createdAt }`, `{ createdBy, createdAt }`, `{ createdBy, isPublished, createdAt }`

### `LectureDoubt` (`server/models/LectureDoubt.js`)
- `lectureId` (ref `Lecture`), `userId` (ref `User`), `text`, `isPinned` (Boolean)

### `Progress` (`server/models/Progress.js`)
- `userId` (ref `User`), `lectureId` (ref `Lecture`)
- `percentWatched` (Number 0–100), `completed` (Boolean), `lastWatchedAt` (Date)

### `Notification` (`server/models/Notification.js`)
- `userId` (ref `User`), `title`, `body`, `link`, `type`, `isRead` (Boolean)

---

## 2. API Endpoints (`/api/*`)

All protected routes verify the `jnv_session` HttpOnly JWT cookie via `requireAuth`. Base health check: **`GET /api/health`** (public).

### Auth (`/api/auth` — `server/routes/auth.js`)
| Method | Path | Access | Notes |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public (rate limited) | Students only (`role: 'student'` forced) |
| `POST` | `/api/auth/login` | Public (rate limited) | Sets cookie (`400d` when `rememberMe: true`) |
| `POST` | `/api/auth/logout` | Public | Clears `jnv_session` cookie |
| `GET` | `/api/auth/me` | Auth | Returns safe user + sliding cookie renewal |
| `POST` | `/api/auth/forgot-password` | Public (rate limited) | Creates 15-min SHA-256 reset token & sends email |
| `POST` | `/api/auth/reset-password` | Public (rate limited) | Validates single-use token & updates password |

### Batches (`/api/batches` — `server/routes/batches.js`)
| Method | Path | Access | Notes |
|---|---|---|---|
| `GET` | `/api/batches/options` | Auth | Minimal dropdown options |
| `GET` | `/api/batches` | Auth | Paginated, searched & filtered in MongoDB |
| `POST` | `/api/batches` | Teacher / Admin | Creator becomes Head Teacher (`createdBy`) |
| `GET` | `/api/batches/:id/teachers` | Teacher / Admin | Lists Head Teacher + Co-Teachers |
| `GET` | `/api/batches/:id/teachers/search` | Teacher / Admin | Searches teachers to invite |
| `POST` | `/api/batches/:id/teachers` | Head Teacher / Admin | Adds co-teacher + sends FCM push |
| `DELETE` | `/api/batches/:id/teachers/:teacherId` | Head Teacher / Admin | Removes co-teacher |
| `PATCH` | `/api/batches/:id` | Head Teacher / Admin | Updates batch metadata |
| `DELETE` | `/api/batches/:id` | Head Teacher / Admin | Deletes batch |
| `POST` | `/api/batches/:id/enroll` | Student | Enrolls student (`status: 'active'`) |

### Lectures (`/api/lectures` — `server/routes/lectures.js`)
| Method | Path | Access | Notes |
|---|---|---|---|
| `GET` | `/api/lectures` | Auth | MongoDB search/filter/pagination (`9/page`); students see enrolled only |
| `GET` | `/api/lectures/:id` | Auth | Lecture detail + `canEdit` ownership flag |
| `POST` | `/api/lectures` | Teacher / Admin | Creates YouTube or LiveKit lecture + sends FCM push |
| `PATCH` | `/api/lectures/:id` | Owner / Head / Admin | Edits lecture (`403` for other Co-Teachers) |
| `DELETE` | `/api/lectures/:id` | Owner / Head / Admin | Deletes lecture (`403` for other Co-Teachers) |

### Doubts (`/api/doubts` — `server/routes/doubts.js`)
| Method | Path | Access | Notes |
|---|---|---|---|
| `GET` | `/api/doubts/:lectureId` | Auth | Loads saved Q&A list once |
| `POST` | `/api/doubts/:lectureId` | Auth | Posts a doubt comment |
| `PATCH` | `/api/doubts/:id/pin` | Teacher / Admin | Pins/unpins a doubt |
| `DELETE` | `/api/doubts/:id` | Author / Teacher / Admin | Deletes a doubt |

### LiveKit Classroom (`/api/livekit` — `server/routes/livekit.js`)
| Method | Path | Access | Notes |
|---|---|---|---|
| `GET` | `/api/livekit/status` | Auth | Boolean config status (`configured`, `rtmpConfigured`, `youtubeMode`) |
| `POST` | `/api/livekit/token` | Auth | Mints 2h scoped LiveKit room token (enforces batch enrollment) |
| `POST` | `/api/livekit/egress/start` | Owner / Head / Admin | Resolves OAuth channel (or `.env` RTMP), creates Unlisted broadcast, starts RTMP Egress |
| `POST` | `/api/livekit/egress/stop` | Owner / Head / Admin | Stops Egress, completes YouTube broadcast, optionally marks `liveStatus: 'ended'` |

### YouTube OAuth (`/api/youtube` — `server/routes/youtube.js`)
| Method | Path | Access | Notes |
|---|---|---|---|
| `GET` | `/api/youtube/status` | Auth | Safe config, toggle flags, Institute & user channel summaries (zero tokens) |
| `PATCH` | `/api/youtube/settings` | Admin | Updates `allowTeacherYouTubeOAuth` & `fallbackToInstituteChannel` |
| `GET` | `/api/youtube/oauth/start` | Teacher / Admin | Query `?mode=institute|teacher`; returns signed Google OAuth `{ url }` |
| `GET` | `/api/youtube/oauth/callback` | Google Redirect | Verifies signed `state` JWT, encrypts & stores refresh token, redirects to `/settings` |
| `DELETE` | `/api/youtube/disconnect` | Teacher / Admin | Query `?mode=institute|teacher`; revokes token & clears DB |
| `DELETE` | `/api/youtube/admin/teachers/:id` | Admin | Revokes & disconnects a specific teacher's channel |

### Progress & Dashboard (`/api/progress` — `server/routes/progress.js`)
| Method | Path | Access | Notes |
|---|---|---|---|
| `GET` | `/api/progress/dashboard` | Auth | Role-aware dashboard stats (`$lookup` + `$facet`), latest/remaining, Teacher `My Batches` |
| `PUT` | `/api/progress/:lectureId` | Student | Updates watched `%` (auto-completes at `>= 90%`) |
| `POST` | `/api/progress/:lectureId/toggle` | Student | Manually toggles completed state |

### Notifications (`/api/notifications` — `server/routes/notifications.js`)
| Method | Path | Access | Notes |
|---|---|---|---|
| `GET` | `/api/notifications` | Auth | Paginated in-app notifications + unread count |
| `POST` | `/api/notifications/device-token` | Auth | Registers browser/Android FCM token |
| `DELETE` | `/api/notifications/device-token` | Auth | Unregisters FCM token |
| `PATCH` | `/api/notifications/read-all` | Auth | Marks all unread notifications read |
| `PATCH` | `/api/notifications/:id/read` | Auth | Marks single notification read |

### Settings (`/api/settings` — `server/routes/settings.js`)
| Method | Path | Access | Notes |
|---|---|---|---|
| `GET` | `/api/settings` | Auth | Returns current user safe settings |
| `PATCH` | `/api/settings/profile` | Auth | Updates name & (non-student) `subjectSpecialty` |
| `PATCH` | `/api/settings/notifications` | Auth | Updates notification toggles |
| `PATCH` | `/api/settings/password` | Auth | Verifies current password & updates hash (6–72 chars) |

### Admin Teachers (`/api/admin` — `server/routes/admin.js`, strictly Admin only)
| Method | Path | Access | Notes |
|---|---|---|---|
| `GET` | `/api/admin/teachers` | Admin | Search/filter/paginated (`10/page`) with lecture counts & safe `youtube` status |
| `POST` | `/api/admin/teachers` | Admin | Creates new teacher account |
| `PATCH` | `/api/admin/teachers/:id` | Admin | Updates teacher metadata or `isActive` |
| `PATCH` | `/api/admin/teachers/:id/password` | Admin | Admin resets teacher password |
| `DELETE` | `/api/admin/teachers/:id` | Admin | Removes teacher account |
