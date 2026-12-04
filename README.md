# Redis & Valkey Viewer

An advanced, attack-hardened **Redis & Valkey** Data Inspector, CLI Console, Telemetry & Pub/Sub Viewer built with **HTML, CSS, JavaScript**, and a **Bun (`server.ts`)** backend.

## Dual Engine & Ephemeral Security Design

- **Full Redis & Valkey Support:** Connect with `redis://`, `rediss://`, `valkey://`, or `valkeys://` URIs. Server telemetry and badges automatically detect **Valkey** (`valkey_version` / `server_name`) vs **Redis** (`redis_version`).
- **Zero Browser Persistence:** Credentials (`rediss://...`, `valkeys://...`), `tabSecret`, and `csrfToken` are never saved to `localStorage` or `sessionStorage`.
- **Automatic Wipe on Close / Reload:**
  - `rv_sid` is a session-only `HttpOnly; SameSite=Strict` cookie (no `Max-Age`/`Expires`).
  - `tabSecret` and `csrfToken` exist strictly inside a private JavaScript closure in RAM.
  - Closing a tab (`pagehide` + `navigator.sendBeacon`), refreshing (`F5`), or closing the browser immediately terminates the Redis / Valkey connection and wipes the server-side AES-256-GCM encrypted session.
- **Dual Mode (`local` & `production`):**
  - `APP_MODE=local` (default): Binds `127.0.0.1`, allows local `redis://` / `valkey://` and external `rediss://` / `valkeys://`, with Read-Only toggle, safe CLI, `SCAN` pagination, and strict CSP.
  - `APP_MODE=production`: Fail-closed startup (requires `APP_PASSCODE`/`APP_PASSCODE_HASH` or `REDIS_PROFILES`/`VALKEY_PROFILES`), anti-DNS-rebinding SSRF protection, mandatory TLS (`rediss://` or `valkeys://`), brute-force lockout, rate limiting, and redacted audit logs.

## Running Locally

```bash
bun run server.ts
```

Open `http://127.0.0.1:3456` (or `index.html` directly for pure in-memory Browser Sandbox mode).

## Running in Production

1. Copy `.env.example` to `.env` and set `APP_MODE=production` plus an Argon2 hash:
   ```bash
   bun -e "console.log(await Bun.password.hash('your-strong-passcode'))"
   ```
2. Start behind HTTPS reverse proxy (Caddy/Nginx/Cloudflare):
   ```bash
   APP_MODE=production HOST=127.0.0.1 PORT=3456 bun start
   ```
   *(If running behind a non-loopback / Docker bridge proxy, also set `TRUST_PROXY=true`.)*

   Or build with Docker:
   ```bash
   docker build -t redis-valkey-viewer .
   docker run -p 127.0.0.1:3456:3456 -e TRUST_PROXY=true -e APP_PASSCODE_HASH="..." redis-valkey-viewer
   ```
   *(If started without `APP_PASSCODE` / `APP_PASSCODE_HASH`, the Docker image auto-generates a secure one-time boot passcode (`AUTO_PASSCODE=true`) and prints it in the container logs.)*

## GitHub Packages (GHCR)

[docker-publish.yml](.github/workflows/docker-publish.yml) runs **only when triggered manually** from GitHub (`Actions` → `Build and Publish Docker Image` → `Run workflow` via `workflow_dispatch`; it will not run on `push` or `pull_request`). It runs `bun test`, reads `version` from `package.json`, and publishes:
- `ghcr.io/<owner>/<repo>:<package.json version>`
- `ghcr.io/<owner>/<repo>:latest` (for stable non-prerelease versions)

## Automated Security & API Tests

```bash
bun test
```

*(Optionally pass `TEST_REDIS_URL=valkeys://...` to verify the integration suite against a live Redis/Valkey server instead of the built-in mock RESP server.)*
