import { describe, expect, test } from "bun:test";
import {
  SessionVault,
  checkCliCommandAllowed,
  isPrivateOrReservedIp,
  loadConfig,
  normalizeBunClientUrl,
  resolveSafeRedisTarget,
  stripPrototypePollution,
} from "../security.ts";
import { createRedisViewerServer, detectServerEngine } from "../server.ts";

describe("Security Config & SSRF Guards (Redis & Valkey)", () => {
  test("APP_MODE=production fails closed without auth or profiles, unless AUTO_PASSCODE=true", () => {
    expect(() => loadConfig({ APP_MODE: "production" })).toThrow();

    const autoCfg = loadConfig({ APP_MODE: "production", AUTO_PASSCODE: "true" });
    expect(autoCfg.appMode).toBe("production");
    expect(typeof autoCfg.generatedPasscode).toBe("string");
    expect(autoCfg.appPasscode).toBe(autoCfg.generatedPasscode!);
  });

  test("APP_MODE=production boots when APP_PASSCODE or VALKEY_PROFILES is configured", () => {
    const cfg = loadConfig({ APP_MODE: "production", APP_PASSCODE: "secret-123" });
    expect(cfg.appMode).toBe("production");
    expect(cfg.host).toBe("0.0.0.0");

    const valkeyCfg = loadConfig({
      APP_MODE: "production",
      VALKEY_PROFILES: JSON.stringify([{ id: "vk1", label: "Valkey RO", url: "valkeys://default:pw@vk.example.com:6379", readOnly: true }]),
      ALLOWED_VALKEY_HOSTS: "vk.internal",
      ALLOW_INSECURE_VALKEY: "true",
    });
    expect(valkeyCfg.redisProfiles.length).toBe(1);
    expect(valkeyCfg.allowedRedisHosts.has("vk.internal")).toBe(true);
    expect(valkeyCfg.allowInsecureRedis).toBe(true);
  });

  test("detects private, loopback, metadata, and IPv4-mapped IPv6 addresses", () => {
    expect(isPrivateOrReservedIp("127.0.0.1")).toBe(true);
    expect(isPrivateOrReservedIp("10.20.30.40")).toBe(true);
    expect(isPrivateOrReservedIp("172.16.5.4")).toBe(true);
    expect(isPrivateOrReservedIp("192.168.1.10")).toBe(true);
    expect(isPrivateOrReservedIp("169.254.169.254")).toBe(true);
    expect(isPrivateOrReservedIp("::1")).toBe(true);
    expect(isPrivateOrReservedIp("::ffff:127.0.0.1")).toBe(true);
    expect(isPrivateOrReservedIp("::ffff:7f00:0001")).toBe(true);
    expect(isPrivateOrReservedIp("fe80::1")).toBe(true);
    expect(isPrivateOrReservedIp("142.93.208.72")).toBe(false);
    expect(isPrivateOrReservedIp("8.8.8.8")).toBe(false);
  });

  test("blocks SSRF private/loopback DNS targets and enforces TLS for Redis and Valkey", async () => {
    const prodCfg = loadConfig({ APP_MODE: "production", APP_PASSCODE: "s3cr3t" });

    await expect(
      resolveSafeRedisTarget("redis://142.93.208.72:6379", prodCfg)
    ).rejects.toThrow("TLS");

    await expect(
      resolveSafeRedisTarget("valkey://142.93.208.72:6379", prodCfg)
    ).rejects.toThrow("TLS");

    await expect(
      resolveSafeRedisTarget("redis+unix:///var/run/redis.sock", prodCfg)
    ).rejects.toThrow("Unsupported protocol");

    await expect(
      resolveSafeRedisTarget("valkeys://evil.example.com:6379", prodCfg, async () => [
        { address: "169.254.169.254", family: 4 },
      ])
    ).rejects.toThrow("restricted");

    const safeRedis = await resolveSafeRedisTarget("rediss://user:pass@redis.example.com:6379", prodCfg, async () => [
      { address: "142.93.208.72", family: 4 },
    ]);
    expect(safeRedis.pinnedUrl).toContain("142.93.208.72");
    expect(safeRedis.hostname).toBe("redis.example.com");
    expect(safeRedis.isTls).toBe(true);
    expect(safeRedis.schemeEngineHint).toBe("Redis");

    const safeValkey = await resolveSafeRedisTarget("valkeys://user:pass@valkey.example.com:6379", prodCfg, async () => [
      { address: "142.93.208.72", family: 4 },
    ]);
    expect(safeValkey.pinnedUrl).toContain("valkeys://");
    expect(safeValkey.pinnedUrl).toContain("142.93.208.72");
    expect(safeValkey.hostname).toBe("valkey.example.com");
    expect(safeValkey.isTls).toBe(true);
    expect(safeValkey.schemeEngineHint).toBe("Valkey");
    expect(normalizeBunClientUrl(safeValkey.pinnedUrl)).toStartWith("rediss://");
    expect(normalizeBunClientUrl("valkey://127.0.0.1:6379/0")).toBe("redis://127.0.0.1:6379/0");
  });

  test("detects Valkey vs Redis from server INFO response", () => {
    const vk = detectServerEngine("# Server\nvalkey_version:8.1.2\nredis_version:7.2.4\nserver_name:valkey\n", "Redis");
    expect(vk.engine).toBe("Valkey");
    expect(vk.version).toBe("8.1.2");

    const rd = detectServerEngine("# Server\nredis_version:7.4.0\n", "Valkey");
    expect(rd.engine).toBe("Redis");
    expect(rd.version).toBe("7.4.0");
  });
});

describe("CLI, Read-Only & Prototype Pollution Guards", () => {
  test("blocks dangerous and non-Redis shell commands", () => {
    expect(checkCliCommandAllowed("POWERSHELL", ["Get-Process"], false).allowed).toBe(true); // forwarded to Redis -> ERR unknown command
    expect(checkCliCommandAllowed("SHUTDOWN", [], false).allowed).toBe(false);
    expect(checkCliCommandAllowed("MODULE", ["LOAD", "/tmp/x.so"], false).allowed).toBe(false);
    expect(checkCliCommandAllowed("MODULE", ["LIST"], false).allowed).toBe(true);
    expect(checkCliCommandAllowed("CONFIG", ["SET", "dir", "/tmp"], false).allowed).toBe(false);
    expect(checkCliCommandAllowed("CONFIG", ["GET", "databases"], false).allowed).toBe(true);
    expect(checkCliCommandAllowed("EVAL", ["return 1", "0"], false).allowed).toBe(false);
  });

  test("blocks write commands in Read-Only mode while permitting Redis & Valkey reads", () => {
    expect(checkCliCommandAllowed("GET", ["foo"], true).allowed).toBe(true);
    expect(checkCliCommandAllowed("SCAN", ["0"], true).allowed).toBe(true);
    expect(checkCliCommandAllowed("LCS", ["a", "b"], true).allowed).toBe(true);
    expect(checkCliCommandAllowed("HTTL", ["h", "FIELDS", "1", "f"], true).allowed).toBe(true);
    expect(checkCliCommandAllowed("SLOWLOG", ["GET", "5"], true).allowed).toBe(true);
    expect(checkCliCommandAllowed("SLOWLOG", ["RESET"], true).allowed).toBe(false);
    expect(checkCliCommandAllowed("SET", ["foo", "bar"], true).allowed).toBe(false);
    expect(checkCliCommandAllowed("DEL", ["foo"], true).allowed).toBe(false);
    expect(checkCliCommandAllowed("FLUSHDB", [], true).allowed).toBe(false);
  });

  test("strips __proto__, constructor, prototype from imported JSON", () => {
    const dirty = JSON.parse('{"__proto__":{"polluted":true},"constructor":{"x":1},"safe":"ok"}');
    const clean = stripPrototypePollution(dirty);
    expect(clean.safe).toBe("ok");
    expect(Object.prototype.hasOwnProperty.call(clean, "__proto__")).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(clean, "constructor")).toBe(false);
  });
});

describe("Encrypted SessionVault", () => {
  test("encrypts URL, enforces tabSecret & CSRF, and destroys cleanly", () => {
    const vault = new SessionVault();
    const { session, tabSecret } = vault.create({
      pinnedUrl: "rediss://default:secret@142.93.208.72:28100",
      tlsServerName: "test.example.com",
      isTls: true,
      label: "rediss://test.example.com:28100",
      readOnly: false,
    });

    expect(vault.decryptUrl(session)).toBe("rediss://default:secret@142.93.208.72:28100");
    // Missing tabSecret fails
    expect(vault.verify(session.id, "wrong-secret", session.csrfToken, true)).toBeNull();
    // Missing CSRF fails on mutating call
    expect(vault.verify(session.id, tabSecret, "wrong-csrf", true)).toBeNull();
    // Valid two-factor auth succeeds
    expect(vault.verify(session.id, tabSecret, session.csrfToken, true)).not.toBeNull();

    // Destroy wipes session
    vault.destroy(session.id, () => {});
    expect(vault.verify(session.id, tabSecret, null, false)).toBeNull();
  });
});

function startMockValkeyServer() {
  const decoder = new TextDecoder();
  const encodeBulk = (s: string) => `$${Buffer.byteLength(s)}\r\n${s}\r\n`;
  const encodeArr = (items: string[]) => `*${items.length}\r\n${items.map(encodeBulk).join("")}`;

  const listener = Bun.listen<{ buf: string }>({
    hostname: "127.0.0.1",
    port: 0,
    socket: {
      open(socket) {
        socket.data = { buf: "" };
      },
      data(socket, chunk) {
        socket.data.buf += decoder.decode(chunk);
        while (socket.data.buf.length > 0) {
          const buf = socket.data.buf;
          if (!buf.startsWith("*")) {
            const nl = buf.indexOf("\r\n");
            if (nl === -1) break;
            const line = buf.slice(0, nl).trim();
            socket.data.buf = buf.slice(nl + 2);
            if (line.toUpperCase() === "PING") socket.write("+PONG\r\n");
            else socket.write("+OK\r\n");
            continue;
          }

          // Parse RESP2 array frame
          let pos = 1;
          const cr = buf.indexOf("\r\n", pos);
          if (cr === -1) break;
          const count = Number(buf.slice(pos, cr));
          pos = cr + 2;
          const args: string[] = [];
          let complete = true;
          for (let i = 0; i < count; i++) {
            if (pos >= buf.length || buf[pos] !== "$") {
              complete = false;
              break;
            }
            const lenEnd = buf.indexOf("\r\n", pos + 1);
            if (lenEnd === -1) {
              complete = false;
              break;
            }
            const byteLen = Number(buf.slice(pos + 1, lenEnd));
            const valStart = lenEnd + 2;
            const valEnd = valStart + byteLen;
            if (buf.length < valEnd + 2) {
              complete = false;
              break;
            }
            args.push(buf.slice(valStart, valEnd));
            pos = valEnd + 2;
          }
          if (!complete) break;
          socket.data.buf = buf.slice(pos);

          const cmd = (args[0] || "").toUpperCase();
          if (cmd === "HELLO") {
            socket.write(`%3\r\n${encodeBulk("server")}${encodeBulk("valkey")}${encodeBulk("version")}${encodeBulk("8.1.2")}${encodeBulk("proto")}:3\r\n`);
          } else if (cmd === "PING") {
            socket.write("+PONG\r\n");
          } else if (cmd === "AUTH" || cmd === "SELECT" || cmd === "CLIENT" || cmd === "QUIT") {
            socket.write("+OK\r\n");
          } else if (cmd === "INFO") {
            const infoBody = "# Server\r\nserver_name:valkey\r\nvalkey_version:8.1.2\r\nredis_version:7.2.4\r\n";
            socket.write(encodeBulk(infoBody));
          } else if (cmd === "CONFIG" && args[1]?.toUpperCase() === "GET") {
            socket.write(encodeArr(["databases", "16"]));
          } else if (cmd === "SCAN") {
            socket.write(`*2\r\n${encodeBulk("0")}${encodeArr(["note:1"])}`);
          } else if (cmd === "TYPE") {
            socket.write("+string\r\n");
          } else if (cmd === "TTL") {
            socket.write(":-1\r\n");
          } else if (cmd === "STRLEN") {
            socket.write(":12\r\n");
          } else if (cmd === "GETRANGE") {
            socket.write(encodeBulk('{"ok'));
          } else if (cmd === "MEMORY") {
            socket.write(":64\r\n");
          } else {
            socket.write("+OK\r\n");
          }
        }
      },
    },
  });

  return {
    port: listener.port,
    stop: () => listener.stop(true),
  };
}

describe("HTTP Server Integration (Auth, Ephemeral Cookie, CSRF, Read-Only, SCAN)", () => {
  test("enforces passcode, two-factor session cookie, Read-Only, and disconnect wipe", async () => {
    const mockServer = startMockValkeyServer();
    const targetUrl = process.env.TEST_REDIS_URL || `valkey://127.0.0.1:${mockServer.port}`;
    const app = createRedisViewerServer({
      APP_MODE: "production",
      HOST: "127.0.0.1",
      PORT: "0",
      APP_PASSCODE: "topsecret",
      ALLOW_INSECURE_VALKEY: "true",
      ALLOWED_VALKEY_HOSTS: "127.0.0.1",
    });

    try {
      const base = app.server.url.toString().replace(/\/$/, "");

      // 1. Unauthenticated /api/keys returns 401
      const unauth = await fetch(`${base}/api/keys`);
      expect(unauth.status).toBe(401);

      // 2. Wrong passcode returns 401
      const badPass = await fetch(`${base}/api/session/connect`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          passcode: "wrong",
          redisUrl: targetUrl,
        }),
      });
      expect(badPass.status).toBe(401);

      // 3. Valid connect with Read-Only returns session-only HttpOnly cookie + tokens
      const connRes = await fetch(`${base}/api/session/connect`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          passcode: "topsecret",
          readOnly: true,
          redisUrl: targetUrl,
        }),
      });
      expect(connRes.status).toBe(200);
      const setCookie = connRes.headers.get("set-cookie") || "";
      expect(setCookie).toContain("HttpOnly");
      expect(setCookie).toContain("SameSite=Strict");
      expect(setCookie).not.toContain("Max-Age");
      expect(setCookie).not.toContain("Expires");
      const cookiePair = setCookie.split(";")[0];
      const connData = await connRes.json();
      expect(["Redis", "Valkey"]).toContain(connData.engine);
      expect(typeof connData.engineVersion).toBe("string");

      // 4. Cookie alone WITHOUT X-Session-Token (simulating a second tab) is rejected!
      const secondTab = await fetch(`${base}/api/keys`, {
        headers: { Cookie: cookiePair },
      });
      expect(secondTab.status).toBe(401);

      // 5. Cookie + X-Session-Token succeeds via SCAN
      const keysRes = await fetch(`${base}/api/keys?cursor=0&count=200`, {
        headers: {
          Cookie: cookiePair,
          "x-session-token": connData.tabSecret,
        },
      });
      expect(keysRes.status).toBe(200);
      const keysJson = await keysRes.json();
      expect(Array.isArray(keysJson.keys)).toBe(true);
      expect(keysJson.keys.some((k: any) => k.key === "note:1")).toBe(true);

      // 6. Missing CSRF fails with 401/403
      const noCsrf = await fetch(`${base}/api/cli`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookiePair,
          "x-session-token": connData.tabSecret,
        },
        body: JSON.stringify({ command: "PING" }),
      });
      expect(noCsrf.status).toBe(401);

      // 7. Read-Only blocks POST /api/key with 403
      const roWrite = await fetch(`${base}/api/key`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookiePair,
          "x-session-token": connData.tabSecret,
          "x-csrf-token": connData.csrfToken,
        },
        body: JSON.stringify({ key: "ro:test", type: "string", value: "nope" }),
      });
      expect(roWrite.status).toBe(403);

      // 8. Disconnect immediately wipes session
      const disc = await fetch(`${base}/api/session/disconnect`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookiePair,
          "x-session-token": connData.tabSecret,
          "x-csrf-token": connData.csrfToken,
        },
        body: "{}",
      });
      expect(disc.status).toBe(200);

      const afterDisc = await fetch(`${base}/api/keys`, {
        headers: {
          Cookie: cookiePair,
          "x-session-token": connData.tabSecret,
        },
      });
      expect(afterDisc.status).toBe(401);
    } finally {
      app.stop();
      mockServer.stop();
    }
  });
});
