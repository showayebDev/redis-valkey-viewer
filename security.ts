import crypto from "node:crypto";
import dns from "node:dns/promises";
import net from "node:net";

export type AppMode = "local" | "production";

export interface RedisProfile {
  id: string;
  label: string;
  url: string;
  readOnly?: boolean;
}

export interface AppConfig {
  appMode: AppMode;
  host: string;
  port: number;
  appPasscode: string;
  appPasscodeHash: string;
  redisProfiles: RedisProfile[];
  allowedRedisHosts: Set<string>;
  allowInsecureRedis: boolean;
  forceReadOnly: boolean;
  sessionIdleMs: number;
  maxBodyBytes: number;
  ephemeralSandbox: boolean;
  trustProxy: boolean;
  generatedPasscode?: string;
}

export function loadConfig(env: Record<string, string | undefined> = process.env): AppConfig {
  const appMode: AppMode = env.APP_MODE === "production" ? "production" : "local";
  const host = env.HOST || (appMode === "production" ? "0.0.0.0" : "127.0.0.1");
  const port = Number(env.PORT || 3456);
  const appPasscode = env.APP_PASSCODE || "";
  const appPasscodeHash = env.APP_PASSCODE_HASH || "";

  let redisProfiles: RedisProfile[] = [];
  const parseProfiles = (raw: string | undefined, envName: string) => {
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        for (const p of parsed) {
          if (p && typeof p.id === "string" && typeof p.label === "string" && typeof p.url === "string") {
            redisProfiles.push({
              id: p.id,
              label: p.label,
              url: p.url,
              readOnly: Boolean(p.readOnly),
            });
          }
        }
      }
    } catch {
      throw new Error(`Invalid ${envName} JSON in environment.`);
    }
  };
  parseProfiles(env.REDIS_PROFILES, "REDIS_PROFILES");
  parseProfiles(env.VALKEY_PROFILES, "VALKEY_PROFILES");

  const allowedRedisHosts = new Set(
    `${env.ALLOWED_REDIS_HOSTS || ""},${env.ALLOWED_VALKEY_HOSTS || ""}`
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  );

  const cfg: AppConfig = {
    appMode,
    host,
    port,
    appPasscode,
    appPasscodeHash,
    redisProfiles,
    allowedRedisHosts,
    allowInsecureRedis: env.ALLOW_INSECURE_REDIS === "true" || env.ALLOW_INSECURE_VALKEY === "true",
    forceReadOnly: env.FORCE_READ_ONLY === "true",
    sessionIdleMs: Math.max(60_000, Number(env.SESSION_IDLE_MS || 15 * 60 * 1000)),
    maxBodyBytes: Math.max(4096, Number(env.MAX_BODY_BYTES || 2 * 1024 * 1024)),
    ephemeralSandbox: env.EPHEMERAL_SANDBOX !== "false",
    trustProxy: env.TRUST_PROXY === "true",
  };

  if (
    cfg.appMode === "production" &&
    !cfg.appPasscode &&
    !cfg.appPasscodeHash &&
    cfg.redisProfiles.length === 0 &&
    env.AUTO_PASSCODE === "true"
  ) {
    const generated = crypto.randomBytes(12).toString("base64url");
    cfg.appPasscode = generated;
    cfg.generatedPasscode = generated;
  }

  validateStartupConfig(cfg);
  return cfg;
}

export function validateStartupConfig(cfg: AppConfig) {
  if (cfg.appMode === "production" && !cfg.appPasscode && !cfg.appPasscodeHash && cfg.redisProfiles.length === 0) {
    throw new Error(
      "FATAL: APP_MODE=production requires APP_PASSCODE, APP_PASSCODE_HASH, or REDIS_PROFILES / VALKEY_PROFILES to be configured."
    );
  }
}

export function requiresPasscode(cfg: AppConfig): boolean {
  return Boolean(cfg.appPasscode || cfg.appPasscodeHash);
}

export function sha256Hex(input: string): string {
  return crypto.createHash("sha256").update(input).digest("hex");
}

export function timingSafeEqualHex(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a, "utf8"), Buffer.from(b, "utf8"));
}

export async function verifyPasscode(candidate: string, cfg: AppConfig): Promise<boolean> {
  if (!requiresPasscode(cfg)) return true;
  if (!candidate) return false;
  if (cfg.appPasscodeHash) {
    try {
      return await Bun.password.verify(candidate, cfg.appPasscodeHash);
    } catch {
      return false;
    }
  }
  return timingSafeEqualHex(sha256Hex(candidate), sha256Hex(cfg.appPasscode));
}

/* ==========================================================================
   SSRF & Anti-DNS-Rebinding Protection (Redis & Valkey)
   ========================================================================== */
const ALLOWED_REDIS_PROTOCOLS = new Set([
  "redis:",
  "rediss:",
  "redis+tls:",
  "valkey:",
  "valkeys:",
  "valkey+tls:",
]);

export function normalizeBunClientUrl(rawUrl: string): string {
  const url = new URL(rawUrl);
  if (url.protocol === "valkey:") url.protocol = "redis:";
  else if (url.protocol === "valkeys:" || url.protocol === "valkey+tls:" || url.protocol === "redis+tls:") {
    url.protocol = "rediss:";
  }
  return url.toString();
}

function ipv4ToInt(ip: string): number | null {
  const parts = ip.split(".");
  if (parts.length !== 4) return null;
  let num = 0;
  for (const p of parts) {
    if (!/^\d{1,3}$/.test(p)) return null;
    const n = Number(p);
    if (n < 0 || n > 255) return null;
    num = (num << 8) | n;
  }
  return num >>> 0;
}

function inCidr4(ipInt: number, base: string, maskBits: number): boolean {
  const baseInt = ipv4ToInt(base);
  if (baseInt === null) return false;
  const mask = maskBits === 0 ? 0 : (~0 << (32 - maskBits)) >>> 0;
  return (ipInt & mask) === (baseInt & mask);
}

export function isPrivateOrReservedIp(rawIp: string): boolean {
  const ip = rawIp.trim().toLowerCase().replace(/^\[|\]$/g, "");
  if (!net.isIP(ip)) return true;

  // Handle IPv4-mapped IPv6 addresses: ::ffff:127.0.0.1 or ::ffff:7f00:0001
  if (ip.startsWith("::ffff:")) {
    const tail = ip.slice(7);
    if (net.isIPv4(tail)) return isPrivateOrReservedIp(tail);
    const hexParts = tail.split(":");
    if (hexParts.length === 2) {
      const hi = parseInt(hexParts[0], 16);
      const lo = parseInt(hexParts[1], 16);
      if (!Number.isNaN(hi) && !Number.isNaN(lo)) {
        const mapped4 = `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
        return isPrivateOrReservedIp(mapped4);
      }
    }
    return true;
  }

  if (net.isIPv4(ip)) {
    const n = ipv4ToInt(ip);
    if (n === null) return true;
    const blockedRanges: [string, number][] = [
      ["0.0.0.0", 8],
      ["10.0.0.0", 8],
      ["100.64.0.0", 10],
      ["127.0.0.0", 8],
      ["169.254.0.0", 16],
      ["172.16.0.0", 12],
      ["192.0.0.0", 24],
      ["192.0.2.0", 24],
      ["192.168.0.0", 16],
      ["198.18.0.0", 15],
      ["198.51.100.0", 24],
      ["203.0.113.0", 24],
      ["224.0.0.0", 4],
      ["240.0.0.0", 4],
    ];
    return blockedRanges.some(([base, bits]) => inCidr4(n, base, bits));
  }

  // IPv6 reserved / private ranges
  if (ip === "::" || ip === "::1") return true;
  if (ip.startsWith("fc") || ip.startsWith("fd")) return true; // fc00::/7 ULA
  if (/^fe[89ab]/.test(ip)) return true; // fe80::/10 link-local
  if (ip.startsWith("ff")) return true; // ff00::/8 multicast
  return false;
}

export interface SafeRedisTarget {
  originalUrl: string;
  pinnedUrl: string;
  hostname: string;
  isTls: boolean;
  label: string;
  schemeEngineHint: "Redis" | "Valkey";
}

export type DnsLookupFn = (hostname: string) => Promise<{ address: string; family: number }[]>;

const defaultDnsLookup: DnsLookupFn = async (hostname) => {
  return dns.lookup(hostname, { all: true });
};

export async function resolveSafeRedisTarget(
  rawUrl: string,
  cfg: AppConfig,
  lookupFn: DnsLookupFn = defaultDnsLookup
): Promise<SafeRedisTarget> {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new Error("Invalid Redis / Valkey URL");
  }

  if (!ALLOWED_REDIS_PROTOCOLS.has(url.protocol)) {
    throw new Error(
      `Unsupported protocol "${url.protocol}". Only redis://, rediss://, valkey://, and valkeys:// are allowed.`
    );
  }

  const isTls =
    url.protocol === "rediss:" ||
    url.protocol === "redis+tls:" ||
    url.protocol === "valkeys:" ||
    url.protocol === "valkey+tls:";
  if (cfg.appMode === "production" && !isTls && !cfg.allowInsecureRedis) {
    throw new Error("Production mode requires TLS (rediss:// or valkeys://).");
  }

  const hostname = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (!hostname) throw new Error("Missing Redis / Valkey hostname");

  const isWhitelisted = cfg.allowedRedisHosts.has(hostname);
  let resolvedIp = hostname;

  if (net.isIP(hostname)) {
    if (cfg.appMode === "production" && !isWhitelisted && isPrivateOrReservedIp(hostname)) {
      throw new Error("Access to private or loopback IP addresses is blocked in production mode.");
    }
  } else {
    if (cfg.appMode === "production" && !isWhitelisted && (hostname === "localhost" || hostname.endsWith(".local"))) {
      throw new Error("Localhost targets are blocked in production mode.");
    }
    const records = await lookupFn(hostname);
    if (!records || records.length === 0) {
      throw new Error(`Could not resolve host "${hostname}".`);
    }
    if (cfg.appMode === "production" && !isWhitelisted) {
      for (const rec of records) {
        if (isPrivateOrReservedIp(rec.address)) {
          throw new Error(`Resolved address for "${hostname}" points to a restricted private/loopback network.`);
        }
      }
    }
    resolvedIp = records[0].address;
  }

  const pinned = new URL(url.toString());
  pinned.hostname = resolvedIp.includes(":") ? `[${resolvedIp}]` : resolvedIp;

  return {
    originalUrl: url.toString(),
    pinnedUrl: pinned.toString(),
    hostname,
    isTls,
    label: `${url.protocol}//${url.host}`,
    schemeEngineHint: url.protocol.startsWith("valkey") ? "Valkey" : "Redis",
  };
}

/* ==========================================================================
   Encrypted In-Memory Ephemeral Session Vault
   ========================================================================== */
interface EncryptedPayload {
  iv: string;
  tag: string;
  data: string;
}

export interface SessionRecord {
  id: string;
  tabSecretHash: string;
  csrfToken: string;
  encryptedPinnedUrl: EncryptedPayload;
  tlsServerName: string;
  isTls: boolean;
  label: string;
  engine?: "Redis" | "Valkey";
  engineVersion?: string;
  readOnly: boolean;
  activeDb: number;
  lastUsedAt: number;
  clients: Map<number, any>;
  pubsubHub: any | null;
}

export class SessionVault {
  private aesKey: Buffer;
  private sessions = new Map<string, SessionRecord>();

  constructor() {
    this.aesKey = crypto.randomBytes(32);
  }

  private encrypt(plain: string): EncryptedPayload {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv("aes-256-gcm", this.aesKey, iv);
    const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
    const tag = cipher.getAuthTag();
    return {
      iv: iv.toString("base64"),
      tag: tag.toString("base64"),
      data: enc.toString("base64"),
    };
  }

  decryptUrl(session: SessionRecord): string {
    const { iv, tag, data } = session.encryptedPinnedUrl;
    const decipher = crypto.createDecipheriv("aes-256-gcm", this.aesKey, Buffer.from(iv, "base64"));
    decipher.setAuthTag(Buffer.from(tag, "base64"));
    const dec = Buffer.concat([decipher.update(Buffer.from(data, "base64")), decipher.final()]);
    return dec.toString("utf8");
  }

  create(params: {
    pinnedUrl: string;
    tlsServerName: string;
    isTls: boolean;
    label: string;
    engine?: "Redis" | "Valkey";
    engineVersion?: string;
    readOnly: boolean;
  }): { session: SessionRecord; tabSecret: string } {
    const id = crypto.randomBytes(24).toString("hex");
    const tabSecret = crypto.randomBytes(32).toString("hex");
    const csrfToken = crypto.randomBytes(24).toString("hex");
    const session: SessionRecord = {
      id,
      tabSecretHash: sha256Hex(tabSecret),
      csrfToken,
      encryptedPinnedUrl: this.encrypt(params.pinnedUrl),
      tlsServerName: params.tlsServerName,
      isTls: params.isTls,
      label: params.label,
      engine: params.engine || "Redis",
      engineVersion: params.engineVersion || "unknown",
      readOnly: params.readOnly,
      activeDb: 0,
      lastUsedAt: Date.now(),
      clients: new Map(),
      pubsubHub: null,
    };
    this.sessions.set(id, session);
    return { session, tabSecret };
  }

  verify(sid: string | null, tabSecret: string | null, csrfToken?: string | null, requireCsrf = false): SessionRecord | null {
    if (!sid || !tabSecret) return null;
    const session = this.sessions.get(sid);
    if (!session) return null;
    if (!timingSafeEqualHex(sha256Hex(tabSecret), session.tabSecretHash)) return null;
    if (requireCsrf) {
      if (!csrfToken || !timingSafeEqualHex(csrfToken, session.csrfToken)) return null;
    }
    session.lastUsedAt = Date.now();
    return session;
  }

  destroy(sid: string, cleanupFn: (s: SessionRecord) => void): boolean {
    const s = this.sessions.get(sid);
    if (!s) return false;
    this.sessions.delete(sid);
    try {
      cleanupFn(s);
    } catch {
      // ignore cleanup errors
    }
    return true;
  }

  sweepIdle(idleMs: number, cleanupFn: (s: SessionRecord) => void): number {
    const cutoff = Date.now() - idleMs;
    let removed = 0;
    for (const [id, s] of this.sessions.entries()) {
      if (s.lastUsedAt < cutoff) {
        this.destroy(id, cleanupFn);
        removed++;
      }
    }
    return removed;
  }

  getById(sid: string): SessionRecord | undefined {
    return this.sessions.get(sid);
  }

  size(): number {
    return this.sessions.size;
  }
}

/* ==========================================================================
   Rate Limiter, Origin/CSRF, CLI & Read-Only Guards, JSON Sanitizer
   ========================================================================== */
export class SlidingWindowLimiter {
  private buckets = new Map<string, number[]>();

  allow(key: string, limit: number, windowMs: number): boolean {
    const now = Date.now();
    const cutoff = now - windowMs;
    const list = (this.buckets.get(key) || []).filter((t) => t > cutoff);
    if (list.length >= limit) {
      this.buckets.set(key, list);
      return false;
    }
    list.push(now);
    this.buckets.set(key, list);
    return true;
  }
}

export function parseCookies(cookieHeader: string | null): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx > 0) {
      out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return out;
}

export function isTrustedOrigin(req: Request, cfg: AppConfig): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true; // non-browser / same-origin sendBeacon without Origin or direct curl
  if (origin === "null") return cfg.appMode === "local";
  try {
    const o = new URL(origin);
    const reqHost = req.headers.get("host");
    if (reqHost && o.host.toLowerCase() === reqHost.toLowerCase()) return true;
    if (cfg.appMode === "local" && (o.hostname === "localhost" || o.hostname === "127.0.0.1")) return true;
  } catch {
    return false;
  }
  return false;
}

export function securityHeaders(isHttps = false): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Security-Policy":
      "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
    "Cache-Control": "no-store",
  };
  if (isHttps) {
    headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains";
  }
  return headers;
}

const DANGEROUS_CLI_CMDS = new Set([
  "SHUTDOWN", "DEBUG", "SLAVEOF", "REPLICAOF", "SAVE", "BGSAVE",
  "BGREWRITEAOF", "MIGRATE", "MONITOR", "SUBSCRIBE", "PSUBSCRIBE",
  "SSUBSCRIBE", "BLPOP", "BRPOP", "BLMOVE", "BZPOPMIN", "BZPOPMAX",
  "EVAL", "EVALSHA", "FUNCTION", "SCRIPT", "ACL", "FLUSHALL",
]);

const READ_ONLY_ALLOWED_CMDS = new Set([
  "PING", "ECHO", "DBSIZE", "SCAN", "KEYS", "EXISTS", "TYPE", "TTL", "PTTL",
  "STRLEN", "GET", "GETRANGE", "SUBSTR", "LCS", "MGET",
  "HGET", "HGETALL", "HKEYS", "HVALS", "HLEN", "HSCAN", "HRANDFIELD", "HTTL", "HPTTL", "HEXPIRETIME",
  "LRANGE", "LLEN", "LINDEX", "SMEMBERS", "SCARD", "SISMEMBER", "SSCAN", "SRANDMEMBER",
  "ZRANGE", "ZREVRANGE", "ZSCORE", "ZRANK", "ZCARD", "ZSCAN", "ZRANDMEMBER",
  "XRANGE", "XREVRANGE", "XLEN", "XINFO", "GEOPOS", "GEODIST", "GEOHASH", "GEOSEARCH",
  "PFCOUNT", "GETBIT", "BITCOUNT", "BITPOS",
  "JSON.GET", "JSON.TYPE", "JSON.OBJKEYS", "JSON.ARRLEN", "JSON.STRLEN",
  "BF.EXISTS", "BF.MEXISTS", "BF.INFO",
  "INFO", "TIME", "MEMORY", "OBJECT", "SLOWLOG", "LATENCY", "CLUSTER",
  "COMMAND", "MODULE", "CONFIG", "CLIENT",
]);

export function checkCliCommandAllowed(
  rawCmd: string,
  args: string[],
  readOnly: boolean
): { allowed: boolean; reason?: string } {
  const cmd = rawCmd.toUpperCase();
  if (!/^[A-Z0-9._-]+$/.test(cmd)) {
    return { allowed: false, reason: "ERR invalid Redis / Valkey command syntax" };
  }
  const sub = args[0]?.toUpperCase();
  if (
    DANGEROUS_CLI_CMDS.has(cmd) ||
    (cmd === "MODULE" && sub && sub !== "LIST") ||
    (cmd === "CONFIG" && sub && sub !== "GET") ||
    (cmd === "CLIENT" && sub && sub !== "LIST" && sub !== "INFO" && sub !== "ID" && sub !== "GETNAME")
  ) {
    return { allowed: false, reason: `ERR command '${cmd}' is disabled in browser CLI for safety` };
  }
  if (readOnly) {
    if (!READ_ONLY_ALLOWED_CMDS.has(cmd)) {
      return { allowed: false, reason: `ERR command '${cmd}' is blocked in Read-Only mode` };
    }
    if (
      (cmd === "SLOWLOG" && sub !== "GET" && sub !== "LEN") ||
      (cmd === "LATENCY" && !["LATEST", "HISTORY", "DOCTOR", "GRAPH"].includes(sub || "")) ||
      (cmd === "CLUSTER" && !["INFO", "NODES", "SLOTS", "SHARDS", "MYID"].includes(sub || ""))
    ) {
      return { allowed: false, reason: `ERR subcommand '${cmd} ${sub || ""}' is blocked in Read-Only mode` };
    }
  }
  return { allowed: true };
}

export function stripPrototypePollution<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripPrototypePollution(item)) as unknown as T;
  }
  if (value && typeof value === "object") {
    const clean: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (k === "__proto__" || k === "constructor" || k === "prototype") continue;
      clean[k] = stripPrototypePollution(v);
    }
    return clean as T;
  }
  return value;
}

export async function readJsonBody(req: Request, maxBytes: number): Promise<any> {
  const lenHeader = Number(req.headers.get("content-length") || 0);
  if (lenHeader > maxBytes) {
    const err: any = new Error("Payload too large");
    err.status = 413;
    throw err;
  }
  const buf = await req.arrayBuffer();
  if (buf.byteLength > maxBytes) {
    const err: any = new Error("Payload too large");
    err.status = 413;
    throw err;
  }
  if (buf.byteLength === 0) return {};
  return stripPrototypePollution(JSON.parse(new TextDecoder().decode(buf)));
}

export function auditLog(event: Record<string, unknown>) {
  console.log(JSON.stringify({ ts: new Date().toISOString(), ...event }));
}
