import crypto from "node:crypto";
import { serve, RedisClient } from "bun";
import homepage from "./index.html";
import {
  type AppConfig,
  type DnsLookupFn,
  type SessionRecord,
  SessionVault,
  SlidingWindowLimiter,
  auditLog,
  checkCliCommandAllowed,
  isTrustedOrigin,
  loadConfig,
  normalizeBunClientUrl,
  parseCookies,
  readJsonBody,
  requiresPasscode,
  resolveSafeRedisTarget,
  securityHeaders,
} from "./security.ts";

interface PubSubMessage {
  id: number;
  channel: string;
  payload: string;
  time: string;
}

interface PubSubHub {
  subscriber: RedisClient | null;
  channels: Set<string>;
  messages: PubSubMessage[];
  nextId: number;
  listeners: Set<(msg: PubSubMessage) => void>;
}

interface SseTicket {
  sessionId: string;
  expiresAt: number;
}

const COLLECTION_PREVIEW_LIMIT = 500;
const MAX_EXPORT_KEYS = 5000;

function parseTokens(input: string): string[] {
  const tokens: string[] = [];
  let cur = "";
  let quote: string | null = null;
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (quote) {
      if (ch === "\\" && i + 1 < input.length) cur += input[++i];
      else if (ch === quote) quote = null;
      else cur += ch;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (/\s/.test(ch)) {
      if (cur.length > 0) {
        tokens.push(cur);
        cur = "";
      }
    } else {
      cur += ch;
    }
  }
  if (cur.length > 0) tokens.push(cur);
  return tokens;
}

function parseRedisInfo(raw: string): Record<string, string> {
  const map: Record<string, string> = {};
  for (const line of raw.split(/\r?\n/)) {
    if (!line || line.startsWith("#")) continue;
    const idx = line.indexOf(":");
    if (idx > 0) {
      map[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
    }
  }
  return map;
}

export function detectServerEngine(
  rawInfo: string,
  fallbackHint: "Redis" | "Valkey" = "Redis"
): { engine: "Redis" | "Valkey"; version: string; info: Record<string, string> } {
  const info = parseRedisInfo(rawInfo);
  if (info.valkey_version || (info.server_name && info.server_name.toLowerCase().includes("valkey"))) {
    return {
      engine: "Valkey",
      version: info.valkey_version || info.redis_version || "unknown",
      info,
    };
  }
  if (info.redis_version) {
    return {
      engine: "Redis",
      version: info.redis_version,
      info,
    };
  }
  return { engine: fallbackHint, version: "unknown", info };
}

function parseZSetPairs(rawZ: any[]): { member: string; score: number }[] {
  const pairs: { member: string; score: number }[] = [];
  if (!Array.isArray(rawZ)) return pairs;
  if (rawZ.length > 0 && Array.isArray(rawZ[0])) {
    for (const tuple of rawZ) pairs.push({ member: String(tuple[0]), score: Number(tuple[1]) });
  } else {
    for (let i = 0; i < rawZ.length; i += 2) pairs.push({ member: String(rawZ[i]), score: Number(rawZ[i + 1]) });
  }
  return pairs;
}

async function isGeoZSet(redis: RedisClient, key: string, pairs: { member: string; score: number }[]): Promise<boolean> {
  if (pairs.length === 0) return false;
  if (!pairs.every((p) => Number.isInteger(p.score) && p.score >= 1e13)) return false;
  try {
    const pos = (await redis.send("GEOPOS", [key, pairs[0].member])) as any[];
    return Array.isArray(pos) && Array.isArray(pos[0]) && pos[0].length === 2;
  } catch {
    return false;
  }
}

function createPinnedRedisClient(
  pinnedBaseUrl: string,
  db: number,
  isTls: boolean,
  tlsServerName: string
): RedisClient {
  const url = new URL(normalizeBunClientUrl(pinnedBaseUrl));
  url.pathname = `/${db}`;
  if (isTls) {
    return new RedisClient(url.toString(), { tls: { serverName: tlsServerName } });
  }
  return new RedisClient(url.toString());
}

async function detectTotalDatabases(
  pinnedBaseUrl: string,
  isTls: boolean,
  tlsServerName: string
): Promise<number> {
  const probe = createPinnedRedisClient(pinnedBaseUrl, 0, isTls, tlsServerName);
  try {
    await probe.connect();
    try {
      const cfg = await probe.send("CONFIG", ["GET", "databases"]);
      let val = 0;
      if (Array.isArray(cfg)) val = Number(cfg[1]);
      else if (cfg && typeof cfg === "object") val = Number((cfg as any).databases);
      if (val > 0) return val;
    } catch {
      // CONFIG may be disabled on managed Redis (e.g. Aiven); binary-search SELECT instead
    }

    const canSelect = async (idx: number) => {
      try {
        await probe.send("SELECT", [String(idx)]);
        return true;
      } catch {
        return false;
      }
    };

    let low = 0;
    let high = 1;
    while (high <= 256 && (await canSelect(high))) {
      low = high;
      high *= 2;
    }
    while (low + 1 < high) {
      const mid = Math.floor((low + high) / 2);
      if (await canSelect(mid)) low = mid;
      else high = mid;
    }
    return low + 1;
  } finally {
    try { probe.close(); } catch { /* ignore */ }
  }
}

async function getRawBuffer(redis: RedisClient, key: string): Promise<Uint8Array> {
  let buf: Uint8Array | null = null;
  if (typeof (redis as any).getBuffer === "function") {
    buf = (await (redis as any).getBuffer(key)) as Uint8Array | null;
  } else {
    buf = (await redis.get(key, { buffer: true })) as Uint8Array | null;
  }
  return buf ? new Uint8Array(buf) : new Uint8Array(0);
}

/**
 * Lightweight classification during SCAN sidebar listing: reads only 4 bytes (GETRANGE 0 3)
 * and STRLEN so large multi-megabyte values are never pulled during list pagination.
 */
async function classifyStringSummary(redis: RedisClient, key: string): Promise<{ type: string; size: number }> {
  const len = Number(await redis.send("STRLEN", [key]).catch(() => 0));
  const size = len + 48;
  if (len === 0) return { type: "string", size };

  const prefixRaw = await redis.send("GETRANGE", [key, "0", "3"]).catch(() => "");
  const prefix = String(prefixRaw || "");
  if (prefix.startsWith("HYLL")) return { type: "hll", size };

  for (let i = 0; i < prefix.length; i++) {
    const code = prefix.charCodeAt(i);
    if ((code < 0x20 && code !== 0x09 && code !== 0x0a && code !== 0x0d) || code === 0x7f || code === 0xfffd) {
      return { type: "bitmap", size };
    }
  }

  const trimmed = prefix.trimStart();
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    if (len <= 8192) {
      try {
        const full = (await redis.get(key)) ?? "";
        JSON.parse(full);
        return { type: "json", size };
      } catch {
        // plain string
      }
    } else {
      return { type: "json", size };
    }
  }
  return { type: "string", size };
}

async function classifyStringFull(redis: RedisClient, key: string): Promise<{ type: string; str: string; buf: Uint8Array }> {
  const bytes = await getRawBuffer(redis, key);
  let str = "";
  let isValidUtf8 = true;
  try {
    str = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    isValidUtf8 = false;
    str = new TextDecoder().decode(bytes);
  }

  if (bytes.length >= 4 && bytes[0] === 0x48 && bytes[1] === 0x59 && bytes[2] === 0x4c && bytes[3] === 0x4c) {
    return { type: "hll", str, buf: bytes };
  }
  const hasBinaryControl = bytes.some((b) => (b < 0x20 && b !== 0x09 && b !== 0x0a && b !== 0x0d) || b === 0x7f);
  if (bytes.length > 0 && (!isValidUtf8 || hasBinaryControl)) {
    return { type: "bitmap", str, buf: bytes };
  }
  if (str.trim().startsWith("{") || str.trim().startsWith("[")) {
    try {
      JSON.parse(str);
      return { type: "json", str, buf: bytes };
    } catch {
      // plain string
    }
  }
  return { type: "string", str, buf: bytes };
}

async function readKeyFull(redis: RedisClient, key: string) {
  const typeRaw = String(await redis.send("TYPE", [key]));
  if (typeRaw === "none") return null;
  const ttl = Number(await redis.send("TTL", [key]));
  if (ttl === -2) return null;

  let type = typeRaw;
  let value: unknown = null;
  let truncated = false;
  let totalCount: number | undefined;

  if (typeRaw === "string") {
    const info = await classifyStringFull(redis, key);
    type = info.type;
    if (type === "hll") {
      const count = Number(await redis.send("PFCOUNT", [key]));
      value = { count };
    } else if (type === "bitmap") {
      const bitCount = Number(await redis.send("BITCOUNT", [key]));
      const bits: number[] = [];
      const maxBytes = Math.min(info.buf.length, 32);
      for (let i = 0; i < maxBytes; i++) {
        for (let b = 7; b >= 0; b--) {
          bits.push((info.buf[i] >> b) & 1);
        }
      }
      value = { bitCount, byteLength: info.buf.length, bits };
    } else {
      value = info.str;
    }
  } else if (typeRaw === "ReJSON-RL") {
    type = "rejson";
    const raw = await redis.send("JSON.GET", [key]);
    value = typeof raw === "string" ? raw : JSON.stringify(raw);
  } else if (typeRaw === "bloomfltr" || typeRaw === "MBbloom--") {
    type = "bloom";
    const rawInfo = (await redis.send("BF.INFO", [key])) as any[];
    const infoObj: Record<string, string | number> = {};
    if (Array.isArray(rawInfo)) {
      for (let i = 0; i < rawInfo.length; i += 2) {
        infoObj[String(rawInfo[i])] = rawInfo[i + 1];
      }
    }
    value = infoObj;
  } else if (typeRaw === "hash") {
    const hlen = Number(await redis.send("HLEN", [key]).catch(() => 0));
    totalCount = hlen;
    if (hlen <= COLLECTION_PREVIEW_LIMIT) {
      value = await redis.hgetall(key);
    } else {
      truncated = true;
      const obj: Record<string, string> = {};
      let cursor = "0";
      while (Object.keys(obj).length < COLLECTION_PREVIEW_LIMIT) {
        const res = (await redis.send("HSCAN", [key, cursor, "COUNT", "200"])) as [string, string[]];
        cursor = String(res[0]);
        const pairs = res[1] || [];
        for (let i = 0; i < pairs.length; i += 2) obj[pairs[i]] = pairs[i + 1];
        if (cursor === "0") break;
      }
      value = obj;
    }
  } else if (typeRaw === "list") {
    const llen = Number(await redis.send("LLEN", [key]).catch(() => 0));
    totalCount = llen;
    truncated = llen > COLLECTION_PREVIEW_LIMIT;
    value = await redis.send("LRANGE", [key, "0", String(COLLECTION_PREVIEW_LIMIT - 1)]);
  } else if (typeRaw === "set") {
    const scard = Number(await redis.send("SCARD", [key]).catch(() => 0));
    totalCount = scard;
    if (scard <= COLLECTION_PREVIEW_LIMIT) {
      value = await redis.smembers(key);
    } else {
      truncated = true;
      const setItems: string[] = [];
      let cursor = "0";
      while (setItems.length < COLLECTION_PREVIEW_LIMIT) {
        const res = (await redis.send("SSCAN", [key, cursor, "COUNT", "200"])) as [string, string[]];
        cursor = String(res[0]);
        setItems.push(...(res[1] || []));
        if (cursor === "0") break;
      }
      value = setItems.slice(0, COLLECTION_PREVIEW_LIMIT);
    }
  } else if (typeRaw === "zset") {
    const zcard = Number(await redis.send("ZCARD", [key]).catch(() => 0));
    totalCount = zcard;
    truncated = zcard > COLLECTION_PREVIEW_LIMIT;
    const rawZ = (await redis.send("ZRANGE", [key, "0", String(COLLECTION_PREVIEW_LIMIT - 1), "WITHSCORES"])) as any[];
    const pairs = parseZSetPairs(rawZ);
    if (await isGeoZSet(redis, key, pairs)) {
      type = "geo";
      const members = pairs.map((p) => p.member);
      const coords = members.length ? ((await redis.send("GEOPOS", [key, ...members])) as any[]) : [];
      value = members.map((member, idx) => ({
        member,
        lng: Number(coords?.[idx]?.[0] ?? 0),
        lat: Number(coords?.[idx]?.[1] ?? 0),
      }));
    } else {
      value = pairs;
    }
  } else if (typeRaw === "stream") {
    const xlen = Number(await redis.send("XLEN", [key]).catch(() => 0));
    totalCount = xlen;
    const streamLimit = 200;
    truncated = xlen > streamLimit;
    const entries = (await redis.send("XRANGE", [key, "-", "+", "COUNT", String(streamLimit)])) as any[];
    value = (entries || []).map(([id, kvs]: [string, string[]]) => {
      const fields: Record<string, string> = {};
      for (let i = 0; i < kvs.length; i += 2) fields[kvs[i]] = kvs[i + 1];
      return { id, fields };
    });
  }

  let size = Buffer.byteLength(typeof value === "string" ? value : JSON.stringify(value ?? "")) + 48;
  try {
    const mem = await redis.send("MEMORY", ["USAGE", key]);
    if (typeof mem === "number" && mem > 0) size = mem;
  } catch {
    // fallback
  }

  return { key, type, value, ttl, size, encoding: typeRaw, truncated, totalCount };
}

async function writeKeyValue(redis: RedisClient, key: string, type: string, value: any, ttl?: number | null) {
  if (type === "string" || type === "json") {
    const serialized = typeof value === "string" ? value : JSON.stringify(value, null, 2);
    await redis.set(key, serialized);
  } else if (type === "rejson") {
    const serialized = typeof value === "string" ? value : JSON.stringify(value);
    JSON.parse(serialized);
    await redis.send("JSON.SET", [key, "$", serialized]);
  } else {
    await redis.del(key);
    if (type === "hash") {
      for (const [f, v] of Object.entries(value || {})) {
        await redis.hset(key, f, String(v));
      }
    } else if (type === "list") {
      if (Array.isArray(value) && value.length > 0) {
        await redis.send("RPUSH", [key, ...value.map(String)]);
      }
    } else if (type === "set") {
      if (Array.isArray(value) && value.length > 0) {
        await redis.sadd(key, ...value.map(String));
      }
    } else if (type === "zset") {
      for (const row of value || []) {
        await redis.send("ZADD", [key, String(row.score), String(row.member)]);
      }
    } else if (type === "geo") {
      for (const row of value || []) {
        await redis.send("GEOADD", [key, String(row.lng), String(row.lat), String(row.member)]);
      }
    } else if (type === "hll") {
      const items = Array.isArray(value) ? value.map(String) : Array.isArray(value?.items) ? value.items.map(String) : [];
      if (items.length > 0) await redis.send("PFADD", [key, ...items]);
      else await redis.send("PFADD", [key, "init"]);
    } else if (type === "bitmap") {
      if (Array.isArray(value?.bits)) {
        for (let i = 0; i < value.bits.length; i++) {
          if (Number(value.bits[i])) await redis.send("SETBIT", [key, String(i), "1"]);
        }
        if (value.bits.every((b: number) => !b)) await redis.send("SETBIT", [key, "0", "0"]);
      } else if (Array.isArray(value)) {
        for (const item of value) {
          if (typeof item === "number") await redis.send("SETBIT", [key, String(item), "1"]);
          else if (item && typeof item === "object") await redis.send("SETBIT", [key, String(item.offset), String(item.bit ? 1 : 0)]);
        }
      }
    } else if (type === "bloom") {
      const items = Array.isArray(value) ? value.map(String) : [];
      for (const it of items) {
        await redis.send("BF.ADD", [key, it]);
      }
    } else if (type === "stream") {
      for (const entry of value || []) {
        const pairs = Object.entries(entry.fields || {}).flatMap(([k, v]) => [k, String(v)]);
        if (pairs.length >= 2) {
          await redis.send("XADD", [key, "*", ...pairs]);
        }
      }
    }
  }
  if (ttl && ttl > 0) {
    await redis.send("EXPIRE", [key, String(Math.round(ttl))]);
  }
}

async function scanKeysBatch(
  redis: RedisClient,
  cursorStart: string,
  pattern: string,
  targetCount: number
): Promise<{ rawKeys: string[]; nextCursor: string; hasMore: boolean }> {
  const seen = new Set<string>();
  let cursor = cursorStart || "0";
  let iterations = 0;
  const maxIterations = 20;

  do {
    const res = (await redis.send("SCAN", [cursor, "MATCH", pattern || "*", "COUNT", "200"])) as [string, string[]];
    cursor = String(res[0] ?? "0");
    for (const k of res[1] || []) seen.add(String(k));
    iterations++;
  } while (cursor !== "0" && seen.size < targetCount && iterations < maxIterations);

  return {
    rawKeys: [...seen].sort(),
    nextCursor: cursor,
    hasMore: cursor !== "0",
  };
}

export function createRedisViewerServer(
  envOverride?: Record<string, string | undefined>,
  lookupFnOverride?: DnsLookupFn
) {
  const cfg: AppConfig = loadConfig(envOverride ?? process.env);
  const vault = new SessionVault();
  const apiLimiter = new SlidingWindowLimiter();
  const authLimiter = new SlidingWindowLimiter();
  const sseTickets = new Map<string, SseTicket>();

  function cleanupSessionResources(s: SessionRecord) {
    for (const c of s.clients.values()) {
      try { c.close(); } catch { /* ignore */ }
    }
    s.clients.clear();
    if (s.pubsubHub) {
      try { s.pubsubHub.subscriber?.close(); } catch { /* ignore */ }
      s.pubsubHub.listeners.clear();
      s.pubsubHub = null;
    }
  }

  const sweeper = setInterval(() => {
    const swept = vault.sweepIdle(cfg.sessionIdleMs, cleanupSessionResources);
    if (swept > 0) auditLog({ event: "session.swept", count: swept });
    const now = Date.now();
    for (const [t, info] of sseTickets.entries()) {
      if (info.expiresAt < now) sseTickets.delete(t);
    }
  }, 30_000);

  function isTrustedProxySocket(req: Request, serverRef: any): boolean {
    if (cfg.trustProxy) return true;
    const sockIp = serverRef?.requestIP?.(req)?.address || "";
    return sockIp === "127.0.0.1" || sockIp === "::1" || sockIp === "::ffff:127.0.0.1";
  }

  function getClientIp(req: Request, serverRef: any): string {
    const sockIp = serverRef?.requestIP?.(req)?.address || "local";
    if (isTrustedProxySocket(req, serverRef)) {
      const xff = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
      if (xff) return xff;
    }
    return sockIp;
  }

  function isHttpsRequest(req: Request): boolean {
    if (new URL(req.url).protocol === "https:") return true;
    return isTrustedProxySocket(req, server) && req.headers.get("x-forwarded-proto") === "https";
  }

  function json(data: unknown, status = 200, req?: Request, extraHeaders?: Record<string, string>) {
    const headers: Record<string, string> = {
      ...securityHeaders(req ? isHttpsRequest(req) : false),
      ...(extraHeaders || {}),
    };
    return Response.json(data, { status, headers });
  }

  function getSessionRedisClient(session: SessionRecord, dbOverride?: number): RedisClient {
    const db = dbOverride ?? session.activeDb;
    let client = session.clients.get(db);
    if (!client) {
      const pinnedUrl = vault.decryptUrl(session);
      client = createPinnedRedisClient(pinnedUrl, db, session.isTls, session.tlsServerName);
      session.clients.set(db, client);
    }
    return client;
  }

  async function getSessionPubSubHub(session: SessionRecord): Promise<PubSubHub> {
    if (!session.pubsubHub) {
      session.pubsubHub = {
        subscriber: null,
        channels: new Set<string>(),
        messages: [],
        nextId: 1,
        listeners: new Set(),
      } satisfies PubSubHub;
    }
    const hub: PubSubHub = session.pubsubHub;
    if (!hub.subscriber) {
      const baseClient = getSessionRedisClient(session, 0);
      await baseClient.connect();
      hub.subscriber = await baseClient.duplicate();
      hub.subscriber.onclose = () => {
        hub.subscriber = null;
      };
    }
    return hub;
  }

  function requireSession(req: Request, requireCsrf: boolean): { session?: SessionRecord; error?: Response } {
    if (!isTrustedOrigin(req, cfg)) {
      return { error: json({ error: "Untrusted request origin" }, 403, req) };
    }
    const cookies = parseCookies(req.headers.get("cookie"));
    const sid = cookies.rv_sid || null;
    const tabSecret = req.headers.get("x-session-token");
    const csrf = req.headers.get("x-csrf-token");

    const session = vault.verify(sid, tabSecret, csrf, requireCsrf);
    if (!session) {
      return { error: json({ error: "Session expired or unauthorized. Please reconnect." }, 401, req) };
    }
    if (!apiLimiter.allow(`api:${session.id}`, 240, 60_000)) {
      return { error: json({ error: "Rate limit exceeded. Slow down." }, 429, req) };
    }
    const dbHeader = req.headers.get("x-redis-db");
    if (dbHeader !== null && /^\d+$/.test(dbHeader)) {
      session.activeDb = Number(dbHeader);
    }
    return { session };
  }

  function requireWritable(session: SessionRecord, req: Request): Response | null {
    if (session.readOnly || cfg.forceReadOnly) {
      return json({ error: "Action blocked: session is in Read-Only mode" }, 403, req);
    }
    return null;
  }

  const server = serve({
    hostname: cfg.host,
    port: cfg.port,
    development: false,
    idleTimeout: 120,
    routes: {
      "/": homepage,
      "/api/meta": {
        GET(req) {
          return json(
            {
              appMode: cfg.appMode,
              requiresPasscode: requiresPasscode(cfg),
              forceReadOnly: cfg.forceReadOnly,
              ephemeralSandbox: cfg.ephemeralSandbox,
              profiles: cfg.redisProfiles.map((p) => ({
                id: p.id,
                label: p.label,
                readOnly: Boolean(p.readOnly || cfg.forceReadOnly),
              })),
            },
            200,
            req
          );
        },
      },
      "/api/session/connect": {
        async POST(req) {
          if (!isTrustedOrigin(req, cfg)) {
            return json({ error: "Untrusted origin" }, 403, req);
          }
          const ip = getClientIp(req, server);
          if (!authLimiter.allow(`conn:${ip}`, 15, 60_000)) {
            return json({ error: "Too many connection attempts. Try again shortly." }, 429, req);
          }

          try {
            const body = await readJsonBody(req, cfg.maxBodyBytes);
            if (requiresPasscode(cfg)) {
              const { verifyPasscode } = await import("./security.ts");
              const ok = await verifyPasscode(String(body.passcode || ""), cfg);
              if (!ok) {
                if (!authLimiter.allow(`fail:${ip}`, 5, 15 * 60_000)) {
                  auditLog({ event: "auth.lockout", ip });
                  return json({ error: "Too many failed passcodes. Locked for 15 minutes." }, 429, req);
                }
                auditLog({ event: "auth.failed", ip });
                return json({ error: "Invalid passcode" }, 401, req);
              }
            }

            let rawUrl = String(body.redisUrl || body.valkeyUrl || body.url || "").trim();
            let forcedReadOnly = Boolean(body.readOnly || cfg.forceReadOnly);
            let displayLabel: string | null = null;

            if (body.profileId) {
              const profile = cfg.redisProfiles.find((p) => p.id === body.profileId);
              if (!profile) return json({ error: "Unknown connection profile" }, 400, req);
              rawUrl = profile.url;
              displayLabel = profile.label;
              if (profile.readOnly) forcedReadOnly = true;
            } else if (!rawUrl) {
              return json({ error: "Redis / Valkey URL or profile is required" }, 400, req);
            }

            const target = await resolveSafeRedisTarget(rawUrl, cfg, lookupFnOverride);
            let engine: "Redis" | "Valkey" = target.schemeEngineHint;
            let engineVersion = "unknown";
            const testClient = createPinnedRedisClient(target.pinnedUrl, 0, target.isTls, target.hostname);
            try {
              await Promise.race([
                testClient.send("PING", []),
                new Promise((_, reject) => setTimeout(() => reject(new Error("Server connection timeout")), 4000)),
              ]);
              try {
                const rawServerInfo = String(await testClient.send("INFO", ["server"]));
                const detected = detectServerEngine(rawServerInfo, target.schemeEngineHint);
                engine = detected.engine;
                engineVersion = detected.version;
              } catch {
                // INFO may be restricted by ACL; keep scheme hint
              }
            } finally {
              try { testClient.close(); } catch { /* ignore */ }
            }

            const totalDatabases = await detectTotalDatabases(target.pinnedUrl, target.isTls, target.hostname);
            const { session, tabSecret } = vault.create({
              pinnedUrl: target.pinnedUrl,
              tlsServerName: target.hostname,
              isTls: target.isTls,
              label: displayLabel || target.label,
              engine,
              engineVersion,
              readOnly: forcedReadOnly,
            });

            const secureAttr = isHttpsRequest(req) ? "; Secure" : "";
            const setCookie = `rv_sid=${encodeURIComponent(session.id)}; HttpOnly; SameSite=Strict; Path=/${secureAttr}`;

            auditLog({
              event: "session.connected",
              sid: session.id.slice(0, 8),
              engine,
              mode: cfg.appMode,
              readOnly: session.readOnly,
            });

            return json(
              {
                ok: true,
                tabSecret,
                csrfToken: session.csrfToken,
                label: session.label,
                engine,
                engineVersion,
                readOnly: session.readOnly,
                totalDatabases,
              },
              200,
              req,
              { "Set-Cookie": setCookie }
            );
          } catch (err: any) {
            return json({ error: err?.message || String(err) }, err?.status || 400, req);
          }
        },
      },
      "/api/session/disconnect": {
        async POST(req) {
          if (!isTrustedOrigin(req, cfg)) {
            return json({ error: "Untrusted origin" }, 403, req);
          }
          const cookies = parseCookies(req.headers.get("cookie"));
          const sid = cookies.rv_sid || null;
          let tabSecret = req.headers.get("x-session-token");
          let csrf = req.headers.get("x-csrf-token");

          if (!tabSecret || !csrf) {
            try {
              const body = await readJsonBody(req, 8192);
              tabSecret = tabSecret || body.tabSecret || null;
              csrf = csrf || body.csrfToken || null;
            } catch {
              // ignore malformed beacon
            }
          }

          const session = vault.verify(sid, tabSecret, csrf, true);
          if (session) {
            vault.destroy(session.id, cleanupSessionResources);
            auditLog({ event: "session.disconnected", sid: session.id.slice(0, 8) });
          }

          const secureAttr = isHttpsRequest(req) ? "; Secure" : "";
          return json(
            { ok: true },
            200,
            req,
            { "Set-Cookie": `rv_sid=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${secureAttr}` }
          );
        },
      },
      "/api/databases": {
        async GET(req) {
          const auth = requireSession(req, false);
          if (auth.error) return auth.error;
          const session = auth.session!;
          try {
            const redis = getSessionRedisClient(session);
            const [totalDatabases, rawKs] = await Promise.all([
              detectTotalDatabases(vault.decryptUrl(session), session.isTls, session.tlsServerName),
              redis.send("INFO", ["keyspace"]).then(String).catch(() => ""),
            ]);
            const keyCounts: Record<string, number> = {};
            for (const line of rawKs.split(/\r?\n/)) {
              const m = line.match(/^db(\d+):keys=(\d+)/);
              if (m) keyCounts[m[1]] = Number(m[2]);
            }
            return json({ totalDatabases, keyCounts }, 200, req);
          } catch (err: any) {
            return json({ error: err?.message || String(err) }, 500, req);
          }
        },
      },
      "/api/keys": {
        async GET(req) {
          const auth = requireSession(req, false);
          if (auth.error) return auth.error;
          const session = auth.session!;
          try {
            const redis = getSessionRedisClient(session);
            const sp = new URL(req.url).searchParams;
            const cursor = sp.get("cursor") || "0";
            const pattern = sp.get("pattern") || "*";
            const count = Math.min(500, Math.max(20, Number(sp.get("count") || 200)));

            const scan = await scanKeysBatch(redis, cursor, pattern, count);
            const keys: any[] = [];

            // Batch in groups of 25 to keep Redis responsive
            for (let i = 0; i < scan.rawKeys.length; i += 25) {
              const batch = scan.rawKeys.slice(i, i + 25);
              const items = await Promise.all(
                batch.map(async (key) => {
                  const typeRaw = String(await redis.send("TYPE", [key]));
                  if (typeRaw === "none") return null;
                  const ttl = Number(await redis.send("TTL", [key]));
                  if (ttl === -2) return null;

                  let type = typeRaw;
                  let size = 48;
                  if (typeRaw === "string") {
                    const summary = await classifyStringSummary(redis, key);
                    type = summary.type;
                    size = summary.size;
                  } else if (typeRaw === "ReJSON-RL") {
                    type = "rejson";
                  } else if (typeRaw === "bloomfltr" || typeRaw === "MBbloom--") {
                    type = "bloom";
                  } else if (typeRaw === "zset") {
                    const rawFirst = (await redis.send("ZRANGE", [key, "0", "0", "WITHSCORES"])) as any[];
                    const pairs = parseZSetPairs(rawFirst);
                    if (await isGeoZSet(redis, key, pairs)) type = "geo";
                  }
                  try {
                    const mem = await redis.send("MEMORY", ["USAGE", key]);
                    if (typeof mem === "number" && mem > 0) size = mem;
                  } catch {
                    // fallback
                  }
                  return { key, type, ttl, size };
                })
              );
              for (const item of items) {
                if (item) keys.push(item);
              }
            }

            return json({ keys, nextCursor: scan.nextCursor, hasMore: scan.hasMore }, 200, req);
          } catch (err: any) {
            return json({ error: err?.message || String(err) }, 500, req);
          }
        },
      },
      "/api/keys/delete": {
        async POST(req) {
          const auth = requireSession(req, true);
          if (auth.error) return auth.error;
          const session = auth.session!;
          const roErr = requireWritable(session, req);
          if (roErr) return roErr;

          try {
            const redis = getSessionRedisClient(session);
            const { keys } = await readJsonBody(req, cfg.maxBodyBytes);
            const list = Array.isArray(keys) ? keys.map(String).filter(Boolean) : [];
            if (list.length === 0) return json({ ok: true, deleted: 0 }, 200, req);
            let deleted = 0;
            for (let i = 0; i < list.length; i += 500) {
              deleted += Number(await redis.send("DEL", list.slice(i, i + 500)));
            }
            auditLog({ event: "keys.bulk_delete", sid: session.id.slice(0, 8), db: session.activeDb, count: deleted });
            return json({ ok: true, deleted }, 200, req);
          } catch (err: any) {
            return json({ error: err?.message || String(err) }, err?.status || 500, req);
          }
        },
      },
      "/api/key": {
        async GET(req) {
          const auth = requireSession(req, false);
          if (auth.error) return auth.error;
          try {
            const redis = getSessionRedisClient(auth.session!);
            const key = new URL(req.url).searchParams.get("name");
            if (!key) return json({ error: "Missing key name" }, 400, req);
            const item = await readKeyFull(redis, key);
            return json({ item }, 200, req);
          } catch (err: any) {
            return json({ error: err?.message || String(err) }, 500, req);
          }
        },
        async POST(req) {
          const auth = requireSession(req, true);
          if (auth.error) return auth.error;
          const session = auth.session!;
          const roErr = requireWritable(session, req);
          if (roErr) return roErr;

          try {
            const redis = getSessionRedisClient(session);
            const { key, type, value, ttl } = await readJsonBody(req, cfg.maxBodyBytes);
            await writeKeyValue(redis, String(key), String(type), value, ttl);
            auditLog({ event: "key.create", sid: session.id.slice(0, 8), db: session.activeDb, type });
            return json({ ok: true }, 200, req);
          } catch (err: any) {
            return json({ error: err?.message || String(err) }, err?.status || 500, req);
          }
        },
        async PUT(req) {
          const auth = requireSession(req, true);
          if (auth.error) return auth.error;
          const session = auth.session!;
          const roErr = requireWritable(session, req);
          if (roErr) return roErr;

          try {
            const redis = getSessionRedisClient(session);
            const { key, value, type: clientType } = await readJsonBody(req, cfg.maxBodyBytes);
            const typeRaw = String(await redis.send("TYPE", [key]));
            if (typeRaw === "none") return json({ error: "Key expired or does not exist" }, 404, req);
            const ttl = Number(await redis.send("TTL", [key]));
            let targetType = typeRaw;
            if (typeRaw === "ReJSON-RL") targetType = "rejson";
            else if (typeRaw === "bloomfltr" || typeRaw === "MBbloom--") targetType = "bloom";
            else if (clientType === "geo" || clientType === "hll" || clientType === "bitmap") targetType = clientType;
            await writeKeyValue(redis, String(key), targetType, value, ttl > 0 ? ttl : null);
            auditLog({ event: "key.update", sid: session.id.slice(0, 8), db: session.activeDb, type: targetType });
            return json({ ok: true }, 200, req);
          } catch (err: any) {
            return json({ error: err?.message || String(err) }, err?.status || 500, req);
          }
        },
        async DELETE(req) {
          const auth = requireSession(req, true);
          if (auth.error) return auth.error;
          const session = auth.session!;
          const roErr = requireWritable(session, req);
          if (roErr) return roErr;

          try {
            const redis = getSessionRedisClient(session);
            const key = new URL(req.url).searchParams.get("name");
            if (!key) return json({ error: "Missing key name" }, 400, req);
            await redis.del(key);
            auditLog({ event: "key.delete", sid: session.id.slice(0, 8), db: session.activeDb });
            return json({ ok: true }, 200, req);
          } catch (err: any) {
            return json({ error: err?.message || String(err) }, 500, req);
          }
        },
      },
      "/api/ttl": {
        async POST(req) {
          const auth = requireSession(req, true);
          if (auth.error) return auth.error;
          const session = auth.session!;
          const roErr = requireWritable(session, req);
          if (roErr) return roErr;

          try {
            const redis = getSessionRedisClient(session);
            const { key, ttl } = await readJsonBody(req, cfg.maxBodyBytes);
            if (ttl < 0) await redis.send("PERSIST", [key]);
            else await redis.send("EXPIRE", [key, String(ttl)]);
            return json({ ok: true }, 200, req);
          } catch (err: any) {
            return json({ error: err?.message || String(err) }, err?.status || 500, req);
          }
        },
      },
      "/api/rename": {
        async POST(req) {
          const auth = requireSession(req, true);
          if (auth.error) return auth.error;
          const session = auth.session!;
          const roErr = requireWritable(session, req);
          if (roErr) return roErr;

          try {
            const redis = getSessionRedisClient(session);
            const { oldKey, newKey } = await readJsonBody(req, cfg.maxBodyBytes);
            await redis.send("RENAME", [oldKey, newKey]);
            auditLog({ event: "key.rename", sid: session.id.slice(0, 8), db: session.activeDb });
            return json({ ok: true }, 200, req);
          } catch (err: any) {
            return json({ error: err?.message || String(err) }, err?.status || 500, req);
          }
        },
      },
      "/api/type-action": {
        async POST(req) {
          const auth = requireSession(req, true);
          if (auth.error) return auth.error;
          const session = auth.session!;

          try {
            const redis = getSessionRedisClient(session);
            const { action, key, args } = await readJsonBody(req, cfg.maxBodyBytes);
            if (action === "bfexists") {
              const exists = Number(await redis.send("BF.EXISTS", [key, String(args.item)]));
              return json({ ok: true, exists: exists === 1 }, 200, req);
            }
            const roErr = requireWritable(session, req);
            if (roErr) return roErr;

            if (action === "pfadd") {
              const added = Number(await redis.send("PFADD", [key, ...(args || []).map(String)]));
              const count = Number(await redis.send("PFCOUNT", [key]));
              return json({ ok: true, added, count }, 200, req);
            }
            if (action === "setbit") {
              const prev = Number(await redis.send("SETBIT", [key, String(args.offset), String(args.bit ? 1 : 0)]));
              return json({ ok: true, prev }, 200, req);
            }
            if (action === "bfadd") {
              const added = Number(await redis.send("BF.ADD", [key, String(args.item)]));
              return json({ ok: true, added }, 200, req);
            }
            return json({ error: "Unknown action" }, 400, req);
          } catch (err: any) {
            return json({ error: err?.message || String(err) }, err?.status || 500, req);
          }
        },
      },
      "/api/cli": {
        async POST(req) {
          const auth = requireSession(req, true);
          if (auth.error) return auth.error;
          const session = auth.session!;

          try {
            const redis = getSessionRedisClient(session);
            const { command } = await readJsonBody(req, cfg.maxBodyBytes);
            const tokens = parseTokens(String(command || "").trim());
            if (tokens.length === 0) return json({ ok: true, output: "" }, 200, req);
            const [rawCmd, ...args] = tokens;
            const cmd = rawCmd.toUpperCase();

            const check = checkCliCommandAllowed(cmd, args, session.readOnly || cfg.forceReadOnly);
            if (!check.allowed) {
              return json({ ok: false, output: check.reason }, 200, req);
            }

            const res = await redis.send(cmd, args);
            const formatted =
              res === null || res === undefined
                ? "(nil)"
                : typeof res === "object"
                  ? JSON.stringify(res, null, 2)
                  : String(res);
            auditLog({ event: "cli.exec", sid: session.id.slice(0, 8), db: session.activeDb, cmd });
            return json({ ok: true, output: formatted }, 200, req);
          } catch (err: any) {
            return json({ ok: false, output: err?.message || String(err) }, 200, req);
          }
        },
      },
      "/api/telemetry": {
        async GET(req) {
          const auth = requireSession(req, false);
          if (auth.error) return auth.error;
          try {
            const redis = getSessionRedisClient(auth.session!);
            const t0 = performance.now();
            const rawInfo = String(await redis.send("INFO", []));
            const rttMs = +(performance.now() - t0).toFixed(2);
            const detected = detectServerEngine(rawInfo, auth.session!.engine || "Redis");
            const info = detected.info;

            const hits = Number(info.keyspace_hits || 0);
            const misses = Number(info.keyspace_misses || 0);
            const totalLookups = hits + misses;
            const hitRatio = totalLookups > 0 ? +((hits / totalLookups) * 100).toFixed(1) : 100;

            return json(
              {
                ops: Number(info.instantaneous_ops_per_sec || 0),
                totalCommands: Number(info.total_commands_processed || 0),
                hits,
                misses,
                hitRatio,
                usedMemory: Number(info.used_memory || 0),
                usedMemoryHuman: info.used_memory_human || "0B",
                usedMemoryDataset: Number(info.used_memory_dataset || 0),
                connectedClients: Number(info.connected_clients || 1),
                uptimeSeconds: Number(info.uptime_in_seconds || 0),
                engine: detected.engine,
                engineVersion: detected.version,
                redisVersion: detected.version,
                rttMs,
              },
              200,
              req
            );
          } catch (err: any) {
            return json({ error: err?.message || String(err) }, 500, req);
          }
        },
      },
      "/api/export": {
        async GET(req) {
          const auth = requireSession(req, false);
          if (auth.error) return auth.error;
          try {
            const redis = getSessionRedisClient(auth.session!);
            const scan = await scanKeysBatch(redis, "0", "*", MAX_EXPORT_KEYS);
            const items = (
              await Promise.all(scan.rawKeys.map((k) => readKeyFull(redis, k)))
            ).filter(Boolean);
            return json(
              { exportedAt: new Date().toISOString(), count: items.length, truncated: scan.hasMore, items },
              200,
              req
            );
          } catch (err: any) {
            return json({ error: err?.message || String(err) }, 500, req);
          }
        },
      },
      "/api/import": {
        async POST(req) {
          const auth = requireSession(req, true);
          if (auth.error) return auth.error;
          const session = auth.session!;
          const roErr = requireWritable(session, req);
          if (roErr) return roErr;

          try {
            const redis = getSessionRedisClient(session);
            const body = await readJsonBody(req, cfg.maxBodyBytes);
            const items = Array.isArray(body?.items) ? body.items : [];
            let imported = 0;
            for (const item of items) {
              if (!item?.key || !item?.type) continue;
              await writeKeyValue(redis, String(item.key), String(item.type), item.value, item.ttl);
              imported++;
            }
            auditLog({ event: "keys.import", sid: session.id.slice(0, 8), db: session.activeDb, count: imported });
            return json({ ok: true, imported }, 200, req);
          } catch (err: any) {
            return json({ error: err?.message || String(err) }, err?.status || 500, req);
          }
        },
      },
      "/api/pubsub/subscribe": {
        async POST(req) {
          const auth = requireSession(req, true);
          if (auth.error) return auth.error;
          try {
            const { channel } = await readJsonBody(req, cfg.maxBodyBytes);
            const ch = String(channel || "").trim();
            if (!ch) return json({ error: "Channel required" }, 400, req);
            const hub = await getSessionPubSubHub(auth.session!);
            if (!hub.channels.has(ch) && hub.subscriber) {
              await hub.subscriber.subscribe(ch, (message: string, channelName: string) => {
                const msg: PubSubMessage = {
                  id: hub.nextId++,
                  channel: channelName,
                  payload: message,
                  time: new Date().toTimeString().slice(0, 8),
                };
                hub.messages.unshift(msg);
                if (hub.messages.length > 100) hub.messages.pop();
                for (const fn of hub.listeners) fn(msg);
              });
              hub.channels.add(ch);
            }
            return json({ ok: true, channels: [...hub.channels] }, 200, req);
          } catch (err: any) {
            return json({ error: err?.message || String(err) }, err?.status || 500, req);
          }
        },
      },
      "/api/pubsub/unsubscribe": {
        async POST(req) {
          const auth = requireSession(req, true);
          if (auth.error) return auth.error;
          try {
            const { channel } = await readJsonBody(req, cfg.maxBodyBytes);
            const ch = String(channel || "").trim();
            const hub = await getSessionPubSubHub(auth.session!);
            if (hub.channels.has(ch) && hub.subscriber) {
              await hub.subscriber.unsubscribe(ch);
              hub.channels.delete(ch);
            }
            return json({ ok: true, channels: [...hub.channels] }, 200, req);
          } catch (err: any) {
            return json({ error: err?.message || String(err) }, err?.status || 500, req);
          }
        },
      },
      "/api/pubsub/publish": {
        async POST(req) {
          const auth = requireSession(req, true);
          if (auth.error) return auth.error;
          const session = auth.session!;
          const roErr = requireWritable(session, req);
          if (roErr) return roErr;

          try {
            const redis = getSessionRedisClient(session);
            const { channel, payload } = await readJsonBody(req, cfg.maxBodyBytes);
            const receivers = Number(await redis.send("PUBLISH", [String(channel), String(payload)]));
            return json({ ok: true, receivers }, 200, req);
          } catch (err: any) {
            return json({ error: err?.message || String(err) }, err?.status || 500, req);
          }
        },
      },
      "/api/pubsub/ticket": {
        async POST(req) {
          const auth = requireSession(req, true);
          if (auth.error) return auth.error;
          const ticket = crypto.randomBytes(20).toString("hex");
          sseTickets.set(ticket, { sessionId: auth.session!.id, expiresAt: Date.now() + 10_000 });
          return json({ ticket }, 200, req);
        },
      },
      "/api/pubsub/stream": {
        async GET(req) {
          const ticket = new URL(req.url).searchParams.get("ticket") || "";
          const info = sseTickets.get(ticket);
          sseTickets.delete(ticket); // single-use
          if (!info || info.expiresAt < Date.now()) {
            return json({ error: "Invalid or expired SSE ticket" }, 401, req);
          }

          const cookies = parseCookies(req.headers.get("cookie"));
          if (!cookies.rv_sid || cookies.rv_sid !== info.sessionId) {
            return json({ error: "Unauthorized SSE stream" }, 401, req);
          }
          const session = vault.getById(info.sessionId);
          if (!session) return json({ error: "Session not found" }, 401, req);

          const hub = await getSessionPubSubHub(session);
          const encoder = new TextEncoder();
          let listener: ((msg: PubSubMessage) => void) | null = null;
          let keepAlive: ReturnType<typeof setInterval> | null = null;

          const stream = new ReadableStream({
            start(controller) {
              controller.enqueue(encoder.encode(`event: ready\ndata: {"ok":true}\n\n`));
              listener = (msg: PubSubMessage) => {
                try {
                  controller.enqueue(encoder.encode(`event: message\ndata: ${JSON.stringify(msg)}\n\n`));
                } catch {
                  // stream closed
                }
              };
              hub.listeners.add(listener);
              keepAlive = setInterval(() => {
                try {
                  controller.enqueue(encoder.encode(`: ping\n\n`));
                } catch {
                  if (keepAlive) clearInterval(keepAlive);
                }
              }, 5_000);
            },
            cancel() {
              if (keepAlive) clearInterval(keepAlive);
              if (listener) hub.listeners.delete(listener);
            },
          });

          return new Response(stream, {
            headers: {
              ...securityHeaders(isHttpsRequest(req)),
              "Content-Type": "text/event-stream",
              "Connection": "keep-alive",
            },
          });
        },
      },
      "/api/pubsub/poll": {
        async GET(req) {
          const auth = requireSession(req, false);
          if (auth.error) return auth.error;
          try {
            const hub = await getSessionPubSubHub(auth.session!);
            const since = Number(new URL(req.url).searchParams.get("since") || 0);
            const messages = hub.messages.filter((m) => m.id > since);
            return json({ channels: [...hub.channels], messages, latestId: hub.nextId - 1 }, 200, req);
          } catch (err: any) {
            return json({ error: err?.message || String(err) }, 500, req);
          }
        },
      },
    },
  });

  const stop = () => {
    clearInterval(sweeper);
    server.stop(true);
  };

  return { server, cfg, vault, stop };
}

if (import.meta.main) {
  const { server, cfg } = createRedisViewerServer();
  console.log(`Redis & Valkey Viewer (${cfg.appMode}) running at ${server.url}`);
  if (cfg.generatedPasscode) {
    console.log(`[SECURITY] Generated one-time boot passcode: ${cfg.generatedPasscode}`);
    console.log("[SECURITY] Pass APP_PASSCODE_HASH or APP_PASSCODE (or APP_MODE=local) to override.");
  }
}
