# Studio Bar API

FastAPI back-end for cloud backup of projects, tracks and audio. SQLite for data, audio files on disk.

## Run

```powershell
py -3 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:create_app --factory --reload --port 8000
```

Docs at http://localhost:8000/docs (disabled when `ENVIRONMENT=production`).

Tests:

```powershell
.\.venv\Scripts\python.exe -m pytest
```

## Configuration

Environment variables or a `.env` file (see `.env.example`).

| Variable | Default | Notes |
| --- | --- | --- |
| `ENVIRONMENT` | `development` | `production` requires `SECRET_KEY` with 32+ characters and hides `/docs` |
| `SECRET_KEY` | random per start | Signs JWTs. Without it in development, tokens stop working on restart |
| `ACCESS_TOKEN_MINUTES` | `1440` | Token lifetime |
| `DATABASE_URL` | `sqlite:///./data/studio.db` | |
| `AUDIO_DIR` | `data/audio` | Files are stored as `AUDIO_DIR/{userId}/{trackId}` |
| `MAX_AUDIO_BYTES` | `104857600` | Per-upload limit (100 MB) |
| `MAX_TRACKS_PER_PROJECT` | `8` | Same limit as the front-end |
| `ALLOW_REGISTRATION` | `true` | Set to `false` after creating your account |
| `CORS_ORIGINS` | `http://localhost:3000,http://localhost:4173` | Comma-separated |

## Endpoints

All under `/api`. JSON uses camelCase, matching the front-end models. Everything except `health`, `register` and `login` needs `Authorization: Bearer <token>`.

| Method | Path | Description |
| --- | --- | --- |
| GET | `/health` | Liveness |
| POST | `/auth/register` | `{email, password}` (password 8 to 128 characters) |
| POST | `/auth/login` | Form fields `username` (the email) and `password`. Returns `access_token` |
| GET | `/auth/me` | Current user |
| GET, POST | `/projects` | List and create. `id` is optional on create |
| GET, PUT, DELETE | `/projects/{id}` | PUT is partial. DELETE removes tracks and audio |
| GET, POST | `/projects/{id}/tracks` | List and create. `id` is optional on create |
| GET, PUT, DELETE | `/tracks/{id}` | PUT is partial. DELETE removes the audio |
| PUT | `/tracks/{id}/audio` | Raw body with `Content-Type` `audio/webm`, `audio/ogg`, `audio/mp4`, `audio/mpeg` or `audio/wav` |
| GET | `/tracks/{id}/audio` | Streams the file, supports `Range` |
| DELETE | `/tracks/{id}/audio` | Removes only the audio |

Status codes worth knowing: `404` for anything that belongs to another user (existence is not revealed), `409` for a duplicate id, email or track limit, `413` for audio above the limit, `415` when the audio type is not allowed or the file content does not match the declared type.

## Security notes

- Passwords hashed with Argon2 (`pwdlib`). Login takes the same path for unknown emails to avoid timing differences.
- JWT HS256 with required `exp` and `sub`. Tokens signed with other keys or `alg=none` are rejected.
- Audio is validated by magic bytes, never by file name, and stored under a path built from server-side ids only.
- Upload is streamed to a temporary file, size-capped while streaming and moved into place only after validation.
- Ids sent by the client are limited to `[A-Za-z0-9_-]{1,64}`.

## Not implemented yet

- Rate limiting on `login` and `register`. Put a reverse proxy or add a limiter before exposing it to the internet.
- Per-user storage quota.
- Database migrations (tables are created with `create_all`). Add Alembic before changing the schema in production.
- Token revocation and refresh.
- Front-end integration and sync.
