# Redis & Valkey Viewer

> **Attack-hardened, zero-persistence web inspector, CLI console, live telemetry dashboard, and Pub/Sub monitor for Redis & Valkey.**  
> Built with vanilla HTML/CSS/JavaScript and a lightweight **Bun** backend (`server.ts`).

> [!TIP]
> **Running locally (`APP_MODE=local`) is recommended** for personal use — it keeps zero public attack surface and requires no reverse proxy. For remote or shared access, deploy `APP_MODE=production` as a single instance behind HTTPS (Caddy, Nginx, or Cloudflare).

---

## Key Features

- **Dual-Engine Auto-Detection (Redis & Valkey)**
  - Connects seamlessly via `redis://`, `rediss://`, `redis+tls://`, `valkey://`, `valkeys://`, and `valkey+tls://`.
  - Automatically inspects `INFO` metadata to distinguish **Valkey** (`valkey_version` / `server_name`) from **Redis** (`redis_version`) across badges, CLI prompts, telemetry, and JSON exports.
- **Zero-Persistence Ephemeral Architecture**
  - Credentials (`rediss://...`, `valkeys://...`), `tabSecret`, and `csrfToken` are **never** stored in `localStorage`, `sessionStorage`, or `IndexedDB`.
  - Closing a tab (`pagehide` + `navigator.sendBeacon`), reloading the page, clicking **Lock**, or reaching idle timeout immediately closes the database sockets and wipes the encrypted server-side session.
- **12 Supported Data Types & Visual Builders**
  - Inspect, create, and edit **String**, **JSON**, **Hash**, **List**, **Set**, **Sorted Set (ZSet)**, **Stream**, **Geospatial (Geo)**, **HyperLogLog (HLL)**, **Bitmap**, **JSON Doc (`JSON.*` — RedisJSON / Valkey-JSON)**, and **Bloom Filter (`BF.*`)**.
  - Interactive field/list/row builders alongside raw JSON/text editing, inline TTL management, key renaming, hover multi-select & bulk delete, and non-blocking `SCAN` pagination.
- **Safe Interactive CLI Console**
  - Runs Redis/Valkey commands directly via Bun's RESP client with no shell access.
  - Blocks destructive/dangerous commands (`SHUTDOWN`, `EVAL`, `EVALSHA`, `FUNCTION`, `SCRIPT`, `ACL`, `FLUSHALL`, `MODULE LOAD`, `CONFIG SET`, etc.) and enforces Read-Only allowlists when enabled.
- **Live Telemetry & Ticketed SSE Pub/Sub**
  - Real-time `INFO` sampling (ops/sec, cache hit ratio, memory usage, connected clients, RTT latency chart, and largest-keys breakdown).
  - Real-time Pub/Sub monitor backed by Server-Sent Events (`EventSource`) and single-use cryptographic stream tickets.
- **Built-in Browser Sandbox**
  - Works out of the box with an in-memory Redis/Valkey sandbox (`index.html` standalone or default view) before connecting to any live database.

---

## Security Architecture

| Layer | Protection |
| :--- | :--- |
| **Fail-Closed Production Boot** | `APP_MODE=production` refuses to start without `APP_PASSCODE_HASH`, `APP_PASSCODE`, `REDIS_PROFILES`/`VALKEY_PROFILES`, or explicit `AUTO_PASSCODE=true` (enabled in the Docker image). |
| **Two-Factor Session Auth** | Combines a session-only `HttpOnly; SameSite=Strict` cookie (`rv_sid`, `; Secure` over HTTPS) with a per-tab `tabSecret` (`x-session-token`) and `csrfToken` (`x-csrf-token`) held solely inside a private JS closure in RAM. |
| **Encrypted In-Memory Vault** | Server stores connection targets in memory only, encrypted with **AES-256-GCM** using a random 32-byte per-process key (`SessionVault`). Zero disk persistence. |
| **SSRF & Anti-DNS-Rebinding** | Validates schemes, blocks private/loopback/link-local/metadata & IPv4-mapped IPv6 targets in `production` (unless explicitly allowlisted), resolves DNS once, pins the IP, and preserves the original hostname for TLS SNI. |
| **Mandatory TLS in Production** | Requires `rediss://` or `valkeys://` (`*+tls://`) by default when `APP_MODE=production`. |
| **Strict CSP & Input Hygiene** | Zero external CDNs, `script-src 'self'`, Bun dev-script injection disabled (`development: false`), `2 MB` body cap, and recursive stripping of `__proto__`, `constructor`, and `prototype`. |
| **Rate Limiting & Proxy Trust** | Sliding-window rate limiting and auth lockout. `X-Forwarded-For` and `X-Forwarded-Proto` are honored only from loopback sockets or when `TRUST_PROXY=true`. |

---

## Quick Start (Local Development)

**Prerequisites:** [Bun](https://bun.sh/) `v1.x`

```bash
bun start               # starts APP_MODE=local on http://127.0.0.1:3456
```

- Development hot-reload: `bun run dev`
- Or open `index.html` directly in your browser to use **Browser Sandbox** mode without running the server.

---

## Production & VPS Deployment

> **Deployment Note:** Session state (`SessionVault`) and rate limiters live in process memory. Deploy as a **single instance / single replica** behind an HTTPS reverse proxy (Nginx, Caddy, Traefik, or Cloudflare).

### Option A — Run Directly on a VPS (with Your Own Database URI at Login)

1. Generate a strong Argon2 passcode hash:
   ```bash
   bun -e "console.log(await Bun.password.hash('your-strong-passcode'))"
   ```
2. Create `.env` from `.env.example` (keep `REDIS_PROFILES` and `VALKEY_PROFILES` unset so you enter your URI per session in the browser):
   ```dotenv
   APP_MODE=production
   HOST=127.0.0.1
   PORT=3456

   # Single quotes prevent $argon2id$ variable expansion
   APP_PASSCODE_HASH='$argon2id$v=19$m=65536,t=2,p=1$...'

   ALLOW_INSECURE_REDIS=false
   FORCE_READ_ONLY=false
   SESSION_IDLE_MS=900000
   ```
3. Lock file permissions and start behind Caddy/Nginx/Cloudflare HTTPS:
   ```bash
   chmod 600 .env
   bun start
   ```

*(Alternatively, configure server-side presets in `REDIS_PROFILES` or `VALKEY_PROFILES` so raw database URIs and passwords stay strictly on the server and are never sent to the browser.)*

### Option B — Docker

Build and run with a configured Argon2 hash:

```bash
docker build -t redis-valkey-viewer .

docker run -d --name redis-valkey-viewer \
  -p 127.0.0.1:3456:3456 \
  -e TRUST_PROXY=true \
  -e APP_PASSCODE_HASH='$argon2id$v=19$m=65536,t=2,p=1$...' \
  redis-valkey-viewer
```

- **Zero-config Docker startup:** The `Dockerfile` sets `ENV AUTO_PASSCODE=true`. If started without `APP_PASSCODE`, `APP_PASSCODE_HASH`, or profiles, the container stays in `production` mode, generates a one-time cryptographic boot passcode, and prints it to `docker logs`.
- **Local Docker testing:** Pass `-e APP_MODE=local` if you want to test local/non-TLS targets without a passcode.
- **Healthcheck:** The image includes a built-in Docker `HEALTHCHECK` probing `GET /api/meta`.

---

## Configuration Reference

See [`.env.example`](.env.example) for a copyable template.

| Variable | Default | Description |
| :--- | :--- | :--- |
| `APP_MODE` | `local` | `local` (loopback dev, allows non-TLS/private hosts) or `production` (fail-closed, TLS & SSRF enforced). |
| `HOST` | `127.0.0.1` (`local`) / `0.0.0.0` (`production`) | Network bind interface. Use `127.0.0.1` when proxied locally via Nginx/Caddy. |
| `PORT` | `3456` | HTTP server port. |
| `APP_PASSCODE_HASH` | — | Argon2id passcode hash (`Bun.password.hash`). Recommended for production. |
| `APP_PASSCODE` | — | Plaintext fallback passcode (constant-time SHA-256 comparison). |
| `AUTO_PASSCODE` | `false` (`true` in `Dockerfile`) | Generates a random one-time boot passcode when `APP_MODE=production` has no auth or profiles set. |
| `REDIS_PROFILES` / `VALKEY_PROFILES` | `[]` | JSON array of server-side presets: `[{"id":"prod-ro","label":"Valkey RO","url":"valkeys://...","readOnly":true}]`. |
| `ALLOWED_REDIS_HOSTS` / `ALLOWED_VALKEY_HOSTS` | — | Comma-separated hostnames permitted to bypass production private-IP SSRF checks (e.g. `redis.internal`). |
| `ALLOW_INSECURE_REDIS` / `ALLOW_INSECURE_VALKEY` | `false` | Set `true` only if you must allow non-TLS `redis://` or `valkey://` in `production` mode. |
| `FORCE_READ_ONLY` | `false` | Locks all sessions globally in Read-Only mode. |
| `SESSION_IDLE_MS` | `900000` | Idle session expiry in milliseconds (minimum `60000`; default 15 minutes). |
| `MAX_BODY_BYTES` | `2097152` | Maximum JSON request payload size in bytes (2 MB default, minimum `4096`). |
| `TRUST_PROXY` | `false` | Set `true` only behind a non-loopback trusted reverse proxy (e.g. Docker bridge/Traefik/Cloudflare). |

---

## GitHub Packages (GHCR) Workflow

[`.github/workflows/docker-publish.yml`](.github/workflows/docker-publish.yml) is configured strictly for manual execution (`workflow_dispatch` only — it does not trigger on `push` or `pull_request`):

1. Runs the `bun test` security & API suite.
2. Reads `version` from [`package.json`](package.json) and publishes the container image to GitHub Container Registry:
   - `ghcr.io/<owner>/<repo>:<package.json version>`
   - `ghcr.io/<owner>/<repo>:latest` (for stable non-prerelease versions)

Trigger it from **GitHub → Actions → Build and Publish Docker Image → Run workflow**.

---

## Testing & Project Structure

Run the self-contained test suite (includes an in-process mock Valkey RESP server with zero external dependencies):

```bash
bun test
```

*(Optionally pass `TEST_REDIS_URL=valkeys://...` with `bun test --timeout 15000` to test against a live external Redis/Valkey instance.)*

Bundle verification build:

```bash
bun run build
```
