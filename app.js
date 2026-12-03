/* ==========================================================================
   Redis & Valkey Viewer — Frontend Application & Ephemeral Session Client
   ========================================================================== */
(() => {
  "use strict";

  const I18N = {
  en: {
    quickJump: "Jump to key or command",
    newKey: "New key",
    navBrowser: "Browser",
    navCli: "CLI",
    navTelemetry: "Telemetry",
    navPubsub: "Pub/Sub",
    toggleSidebar: "Sidebar",
    keysHeading: "Keyspace",
    resetDemo: "Reset sample data",
    emptyTitle: "Select a key to inspect",
    emptyDesc: "Browse namespaced keys on the left, inspect structured JSON, hashes, sorted sets, and streams, or open the CLI console.",
    openCli: "Open CLI",
    sizeLabel: "Size",
    encodingLabel: "Encoding",
    rename: "Rename",
    reload: "Reload",
    delete: "Delete",
    setTtlSeconds: "Set TTL (seconds, -1 to persist)",
    apply: "Apply",
    persist: "Persist",
    cliTitle: "Redis & Valkey CLI Console",
    cliSub: "Execute Redis or Valkey commands directly against the active database. Type HELP to list supported commands.",
    clear: "Clear",
    run: "Run",
    telemetryTitle: "Telemetry & Memory",
    telemetrySub: "Live throughput, cache hit ratio, and memory distribution across data structures.",
    pauseStream: "Pause sampling",
    resumeStream: "Resume sampling",
    statOps: "Commands / sec",
    statHit: "Cache hit ratio",
    statMem: "Dataset memory",
    statClients: "Connected clients",
    throughputChart: "Throughput & latency (last 40 samples)",
    memoryByType: "Memory by data type",
    largestKeys: "Largest keys in current database",
    colKey: "Key",
    colType: "Type",
    colTtl: "TTL",
    colSize: "Size",
    pubsubTitle: "Pub/Sub Monitor",
    pubsubSub: "Subscribe to channels, inspect incoming payloads, and publish test events.",
    clearFeed: "Clear feed",
    channels: "Channels",
    subscribe: "Subscribe",
    publishMessage: "Publish message",
    channel: "Channel",
    payload: "Payload",
    publish: "Publish",
    liveStream: "Message stream",
    createNewKey: "Create Redis / Valkey key",
    keyName: "Key name",
    dataType: "Type",
    ttlOptional: "TTL (seconds, optional)",
    initialValue: "Initial value",
    cancel: "Cancel",
    createKey: "Create key",
    connectionSettings: "Connection settings",
    sandboxMode: "Browser Sandbox",
    sandboxDesc: "Runs entirely in HTML/CSS/JS with an in-memory Redis / Valkey engine.",
    liveBunMode: "Live Bun Bridge",
    liveBunDesc: "Connects to a real Redis or Valkey server via the included Bun server.ts proxy.",
    bridgeEndpoint: "Bun bridge URL",
    redisUri: "Redis / Valkey URI (kept in server memory only)",
    runBunHint: "Start the local Bun bridge in this folder:",
    close: "Close",
    connect: "Connect",
    filterPlaceholder: "Filter pattern (e.g. user:*)",
    noExpiry: "No expiry",
    saveChanges: "Save changes",
    formatJson: "Format JSON",
    rawMode: "Raw",
    prettyMode: "Pretty",
    importExport: "Import / Export",
    importExportTitle: "Import / Export JSON",
    loadExport: "Generate export JSON",
    downloadJson: "Download .json",
    uploadFile: "Upload .json",
    jsonPayloadLabel: "Dataset JSON (array of { key, type, value, ttl } or key-value object)",
    importBtn: "Import into DB",
    logicalDbs: "Databases",
    addDb: "Add database",
    listBuilder: "List builder",
    textEditor: "Text / JSON",
    addItem: "Add item",
    tableView: "Table / List",
    selectAll: "Select all",
    deleteSelected: "Delete",
    confirmDelete: "Confirm",
    lockSession: "Lock",
    loadMoreKeys: "Load more keys (SCAN)",
    passcodeLabel: "Server passcode",
    profileLabel: "Server profile",
    readOnlyOption: "Read-Only mode (block all edits & deletes)",
    ephemeralNote: "Credentials clear automatically when this tab or browser closes.",
  }
};

/* ==========================================================================
   Sample Seed Dataset for Standalone Browser Sandbox
   ========================================================================== */
function createSeedDatabases() {
  const now = Date.now();
  return {
    0: {
      "app:config:feature_flags": {
        type: "json",
        value: JSON.stringify({
          checkoutV2: true,
          realtimeSearch: true,
          maxUploadMb: 25,
          rateLimits: { publicRpm: 120, authRpm: 1200 },
          regions: ["ap-southeast-1", "eu-central-1"]
        }, null, 2),
        expiresAt: null
      },
      "app:version": {
        type: "string",
        value: "v2.14.0-build.842",
        expiresAt: null
      },
      "user:1001:profile": {
        type: "hash",
        value: {
          id: "1001",
          name: "Tariq Mahmud",
          email: "tariq@example.dev",
          role: "admin",
          plan: "team",
          country: "BD",
          lastLogin: "2026-12-03T11:20:00Z"
        },
        expiresAt: null
      },
      "user:1002:profile": {
        type: "hash",
        value: {
          id: "1002",
          name: "Nadia Rahman",
          email: "nadia@example.dev",
          role: "engineer",
          plan: "pro",
          country: "BD",
          lastLogin: "2026-12-03T10:04:11Z"
        },
        expiresAt: null
      },
      "session:tok_8f91a2c": {
        type: "json",
        value: JSON.stringify({
          userId: 1001,
          ip: "103.84.12.44",
          userAgent: "Mozilla/5.0",
          scopes: ["read:keys", "write:keys", "admin:flush"]
        }, null, 2),
        expiresAt: now + 1800 * 1000
      },
      "session:tok_3c44b19": {
        type: "string",
        value: "uid:1002|verified:true",
        expiresAt: now + 420 * 1000
      },
      "queue:emails:outbound": {
        type: "list",
        value: [
          '{"to":"arif@acme.io","template":"welcome","retry":0}',
          '{"to":"maya@acme.io","template":"invoice_paid","retry":0}',
          '{"to":"ops@acme.io","template":"digest_daily","retry":1}',
          '{"to":"sadia@acme.io","template":"password_reset","retry":0}'
        ],
        expiresAt: null
      },
      "cache:tags:trending": {
        type: "set",
        value: ["redis", "valkey", "bun", "typescript", "caching", "streams", "pub-sub"],
        expiresAt: now + 3600 * 1000
      },
      "leaderboard:season_4": {
        type: "zset",
        value: [
          { member: "player:kazi_99", score: 4820 },
          { member: "player:farhan_x", score: 4610 },
          { member: "player:anika_dev", score: 4395 },
          { member: "player:rafi_bd", score: 3980 },
          { member: "player:zoya_k", score: 3740 }
        ],
        expiresAt: null
      },
      "stream:orders:events": {
        type: "stream",
        value: [
          { id: "1764761820104-0", fields: { event: "order.created", orderId: "ORD-9840", total: "84.00", currency: "USD" } },
          { id: "1764761895211-0", fields: { event: "payment.captured", orderId: "ORD-9840", gateway: "stripe", latencyMs: "142" } },
          { id: "1764761944009-0", fields: { event: "order.dispatched", orderId: "ORD-9840", carrier: "pathao", warehouse: "DAC-02" } }
        ],
        expiresAt: null
      },
      "metrics:ratelimit:103.84.12.44": {
        type: "string",
        value: "47",
        expiresAt: now + 58 * 1000
      }
    },
    1: {
      "cache:cms:homepage": {
        type: "json",
        value: JSON.stringify({ heroTitle: "Low-latency Edge Store", cachedAt: "2026-12-03T11:30:00Z" }, null, 2),
        expiresAt: now + 900 * 1000
      },
      "locks:cron:billing": {
        type: "string",
        value: "worker-node-03",
        expiresAt: now + 120 * 1000
      }
    },
    2: {},
    3: {}
  };
}

/* ==========================================================================
   Utilities
   ========================================================================== */
function sanitizeJsonObject(val) {
  if (Array.isArray(val)) return val.map(sanitizeJsonObject);
  if (val && typeof val === "object") {
    const clean = {};
    for (const [k, v] of Object.entries(val)) {
      if (k === "__proto__" || k === "constructor" || k === "prototype") continue;
      clean[k] = sanitizeJsonObject(v);
    }
    return clean;
  }
  return val;
}

function estimateBytes(entry) {
  if (!entry) return 0;
  let raw = "";
  if (entry.type === "string" || entry.type === "json") raw = String(entry.value ?? "");
  else raw = JSON.stringify(entry.value ?? "");
  return new Blob([raw]).size + 48; // +48B Redis object overhead estimate
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatTtl(seconds, noExpiryText = "No expiry") {
  if (seconds === null || seconds === undefined || seconds < 0) return noExpiryText;
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return `${h}h ${m}m`;
}

function globToRegex(pattern) {
  if (!pattern || pattern === "*") return null;
  const hasWildcard = /[*?]/.test(pattern);
  if (!hasWildcard) {
    const escaped = pattern.replace(/[.+^${}()|[\]\\]/g, "\\$&");
    return new RegExp(escaped, "i");
  }
  const escaped = pattern.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".");
  return new RegExp(`^${escaped}$`, "i");
}

function inferEncoding(entry) {
  if (!entry) return "raw";
  switch (entry.type) {
    case "string":
      if (/^-?\d+$/.test(String(entry.value))) return "int";
      return String(entry.value).length <= 44 ? "embstr" : "raw";
    case "json": return "embstr (json)";
    case "hash": return Object.keys(entry.value).length < 128 ? "listpack" : "hashtable";
    case "list": return "quicklist";
    case "set": return "listpack";
    case "zset": return "skiplist";
    case "stream": return "rax";
    default: return "raw";
  }
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function highlightJson(text) {
  const src = String(text);
  const tokenRe = /("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g;
  let out = "";
  let last = 0;
  for (const m of src.matchAll(tokenRe)) {
    const idx = m.index ?? 0;
    if (idx > last) out += escapeHtml(src.slice(last, idx));
    const match = m[0];
    let cls = "j-num";
    if (/^"/.test(match)) {
      cls = /:$/.test(match) ? "j-key" : "j-str";
    } else if (/true|false/.test(match)) {
      cls = "j-bool";
    } else if (/null/.test(match)) {
      cls = "j-null";
    }
    out += `<span class="${cls}">${escapeHtml(match)}</span>`;
    last = idx + match.length;
  }
  if (last < src.length) out += escapeHtml(src.slice(last));
  return out;
}

function parseCliTokens(input) {
  const tokens = [];
  let current = "";
  let quote = null;
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (quote) {
      if (ch === "\\" && i + 1 < input.length) {
        current += input[++i];
      } else if (ch === quote) {
        quote = null;
      } else {
        current += ch;
      }
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (/\s/.test(ch)) {
      if (current.length > 0) {
        tokens.push(current);
        current = "";
      }
    } else {
      current += ch;
    }
  }
  if (current.length > 0) tokens.push(current);
  return tokens;
}

/* ==========================================================================
   Sandbox In-Memory Redis & Valkey Engine
   ========================================================================== */
class SandboxClient {
  constructor() {
    this.dbs = createSeedDatabases();
    this.activeDb = 0;
  }

  save() {
    // Ephemeral in-memory only: zero disk/localStorage persistence
  }

  reset() {
    this.dbs = createSeedDatabases();
  }

  db() {
    if (!this.dbs[this.activeDb]) this.dbs[this.activeDb] = {};
    this.purgeExpired();
    return this.dbs[this.activeDb];
  }

  purgeExpired() {
    const map = this.dbs[this.activeDb];
    if (!map) return false;
    const now = Date.now();
    let changed = false;
    for (const [k, v] of Object.entries(map)) {
      if (v.expiresAt !== null && v.expiresAt <= now) {
        delete map[k];
        changed = true;
      }
    }
    if (changed) this.save();
    return changed;
  }

  ttlSeconds(entry) {
    if (!entry || entry.expiresAt === null || entry.expiresAt === undefined) return -1;
    return Math.max(0, Math.ceil((entry.expiresAt - Date.now()) / 1000));
  }

  async selectDb(dbIndex) {
    this.activeDb = Number(dbIndex) || 0;
  }

  async listKeys() {
    const map = this.db();
    const keys = Object.entries(map)
      .map(([key, entry]) => ({
        key,
        type: entry.type,
        ttl: this.ttlSeconds(entry),
        size: estimateBytes(entry)
      }))
      .sort((a, b) => a.key.localeCompare(b.key));
    return { keys, nextCursor: "0", hasMore: false };
  }

  async getKey(key) {
    const entry = this.db()[key];
    if (!entry) return null;
    return {
      key,
      type: entry.type,
      value: structuredClone(entry.value),
      ttl: this.ttlSeconds(entry),
      size: estimateBytes(entry),
      encoding: inferEncoding(entry)
    };
  }

  async createKey({ key, type, value, ttl }) {
    const map = this.db();
    let storedValue = value;
    if (type === "hll") {
      const items = Array.isArray(value) ? [...new Set(value.map(String))] : [];
      storedValue = { count: items.length, items };
    } else if (type === "bitmap") {
      const bits = Array(64).fill(0);
      if (Array.isArray(value)) {
        for (const it of value) {
          if (typeof it === "number" && it >= 0 && it < 256) {
            while (bits.length <= it) bits.push(0);
            bits[it] = 1;
          } else if (it && typeof it === "object" && it.offset >= 0 && it.offset < 256) {
            while (bits.length <= it.offset) bits.push(0);
            bits[it.offset] = it.bit ? 1 : 0;
          }
        }
      }
      storedValue = {
        bits,
        bitCount: bits.filter(Boolean).length,
        byteLength: Math.ceil(bits.length / 8),
      };
    } else if (type === "bloom") {
      const items = Array.isArray(value) ? [...new Set(value.map(String))] : [];
      storedValue = {
        Capacity: 100,
        Size: 384,
        "Number of items inserted": items.length,
        "Error rate": 0.01,
        _items: items,
      };
    }
    map[key] = {
      type,
      value: storedValue,
      expiresAt: ttl && ttl > 0 ? Date.now() + ttl * 1000 : null
    };
    this.save();
  }

  async typeAction(action, key, args) {
    const entry = this.db()[key];
    if (!entry) throw new Error(`Key "${key}" does not exist`);
    if (action === "pfadd") {
      const set = new Set(entry.value.items || []);
      const prev = set.size;
      (args || []).forEach((a) => set.add(String(a)));
      entry.value = { count: set.size, items: [...set] };
      this.save();
      return { ok: true, added: set.size > prev ? 1 : 0, count: set.size };
    }
    if (action === "setbit") {
      const bits = entry.value.bits || Array(64).fill(0);
      while (bits.length <= args.offset) bits.push(0);
      const prev = bits[args.offset] || 0;
      bits[args.offset] = args.bit ? 1 : 0;
      entry.value = {
        bits,
        bitCount: bits.filter(Boolean).length,
        byteLength: Math.ceil(bits.length / 8),
      };
      this.save();
      return { ok: true, prev };
    }
    if (action === "bfadd") {
      const items = new Set(entry.value._items || []);
      const prev = items.size;
      items.add(String(args.item));
      entry.value._items = [...items];
      entry.value["Number of items inserted"] = items.size;
      this.save();
      return { ok: true, added: items.size > prev ? 1 : 0 };
    }
    if (action === "bfexists") {
      const items = entry.value._items || [];
      return { ok: true, exists: items.includes(String(args.item)) };
    }
    throw new Error("Unknown action");
  }

  async updateKey(key, value) {
    const entry = this.db()[key];
    if (!entry) throw new Error(`Key "${key}" does not exist`);
    entry.value = value;
    this.save();
  }

  async setTtl(key, ttlSeconds) {
    const entry = this.db()[key];
    if (!entry) return 0;
    if (ttlSeconds < 0) {
      entry.expiresAt = null;
    } else {
      entry.expiresAt = Date.now() + ttlSeconds * 1000;
    }
    this.save();
    return 1;
  }

  async renameKey(oldKey, newKey) {
    const map = this.db();
    if (!map[oldKey]) throw new Error("ERR no such key");
    map[newKey] = map[oldKey];
    if (oldKey !== newKey) delete map[oldKey];
    this.save();
  }

  async deleteKey(key) {
    const map = this.db();
    const existed = key in map ? 1 : 0;
    delete map[key];
    this.save();
    return existed;
  }

  async deleteKeys(keys) {
    const map = this.db();
    let deleted = 0;
    for (const k of keys) {
      if (k in map) {
        delete map[k];
        deleted++;
      }
    }
    this.save();
    return { ok: true, deleted };
  }

  async runCommand(rawCmd, onPublish) {
    const tokens = parseCliTokens(rawCmd.trim());
    if (tokens.length === 0) return { ok: true, output: "" };
    const cmd = tokens[0].toUpperCase();
    const args = tokens.slice(1);
    const map = this.db();

    switch (cmd) {
      case "HELP":
        return {
          ok: true,
          output: [
            "Supported Sandbox Commands:",
            "  PING [msg]               ECHO <msg>               DBSIZE",
            "  KEYS <pattern>           TYPE <key>               EXISTS <key>",
            "  GET <key>                SET <key> <val> [EX s]   DEL <key> [...]",
            "  INCR <key>               DECR <key>               RENAME <old> <new>",
            "  TTL <key>                EXPIRE <key> <sec>       PERSIST <key>",
            "  HGETALL <key>            HSET <key> <f> <v>       HDEL <key> <f>",
            "  LRANGE <key> <s> <e>     LPUSH/RPUSH <key> <v>    LPOP/RPOP <key>",
            "  SMEMBERS <key>           SADD <key> <m>           SREM <key> <m>",
            "  ZRANGE <key> <s> <e>     ZADD <key> <score> <m>   ZINCRBY <key> <inc> <m>",
            "  XADD <key> * <f> <v>     XRANGE <key> - +         PUBLISH <ch> <msg>",
            "  INFO                     FLUSHDB"
          ].join("\n")
        };
      case "PING":
        return { ok: true, output: args[0] ? `"${args[0]}"` : "PONG" };
      case "ECHO":
        return { ok: true, output: args[0] ? `"${args[0]}"` : '""' };
      case "DBSIZE":
        return { ok: true, output: `(integer) ${Object.keys(map).length}` };
      case "KEYS": {
        const re = globToRegex(args[0] || "*");
        const keys = Object.keys(map).filter((k) => !re || re.test(k)).sort();
        if (keys.length === 0) return { ok: true, output: "(empty array)" };
        return { ok: true, output: keys.map((k, i) => `${i + 1}) "${k}"`).join("\n") };
      }
      case "EXISTS":
        return { ok: true, output: `(integer) ${args.filter((k) => k in map).length}` };
      case "TYPE":
        return { ok: true, output: map[args[0]] ? map[args[0]].type : "none" };
      case "TTL": {
        if (!map[args[0]]) return { ok: true, output: "(integer) -2" };
        return { ok: true, output: `(integer) ${this.ttlSeconds(map[args[0]])}` };
      }
      case "EXPIRE": {
        const sec = Number(args[1]);
        if (!map[args[0]] || Number.isNaN(sec)) return { ok: true, output: "(integer) 0" };
        await this.setTtl(args[0], sec);
        return { ok: true, output: "(integer) 1" };
      }
      case "PERSIST": {
        if (!map[args[0]]) return { ok: true, output: "(integer) 0" };
        await this.setTtl(args[0], -1);
        return { ok: true, output: "(integer) 1" };
      }
      case "GET": {
        const e = map[args[0]];
        if (!e) return { ok: true, output: "(nil)" };
        if (e.type !== "string" && e.type !== "json") return { ok: false, output: "WRONGTYPE Operation against a key holding the wrong kind of value" };
        return { ok: true, output: `"${e.value}"` };
      }
      case "SET": {
        if (args.length < 2) return { ok: false, output: "ERR wrong number of arguments for 'set' command" };
        const [key, val] = args;
        let ttl = null;
        if (args[2]?.toUpperCase() === "EX" && args[3]) ttl = Number(args[3]);
        let type = "string";
        if ((val.startsWith("{") && val.endsWith("}")) || (val.startsWith("[") && val.endsWith("]"))) {
          try { JSON.parse(val); type = "json"; } catch { /* plain string */ }
        }
        await this.createKey({ key, type, value: val, ttl });
        return { ok: true, output: "OK" };
      }
      case "INCR":
      case "DECR": {
        const key = args[0];
        if (!key) return { ok: false, output: `ERR wrong number of arguments for '${cmd.toLowerCase()}' command` };
        if (!map[key]) map[key] = { type: "string", value: "0", expiresAt: null };
        const n = Number(map[key].value);
        if (Number.isNaN(n)) return { ok: false, output: "ERR value is not an integer or out of range" };
        const next = cmd === "INCR" ? n + 1 : n - 1;
        map[key].value = String(next);
        this.save();
        return { ok: true, output: `(integer) ${next}` };
      }
      case "DEL": {
        let count = 0;
        for (const k of args) count += await this.deleteKey(k);
        return { ok: true, output: `(integer) ${count}` };
      }
      case "RENAME": {
        if (args.length < 2) return { ok: false, output: "ERR wrong number of arguments for 'rename' command" };
        try {
          await this.renameKey(args[0], args[1]);
          return { ok: true, output: "OK" };
        } catch (err) {
          return { ok: false, output: err.message };
        }
      }
      case "HGETALL": {
        const e = map[args[0]];
        if (!e) return { ok: true, output: "(empty array)" };
        if (e.type !== "hash") return { ok: false, output: "WRONGTYPE" };
        const lines = [];
        let i = 1;
        for (const [fk, fv] of Object.entries(e.value)) {
          lines.push(`${i++}) "${fk}"`, `${i++}) "${fv}"`);
        }
        return { ok: true, output: lines.join("\n") || "(empty array)" };
      }
      case "HSET": {
        if (args.length < 3) return { ok: false, output: "ERR wrong number of arguments for 'hset' command" };
        const [k, f, v] = args;
        if (!map[k]) map[k] = { type: "hash", value: {}, expiresAt: null };
        if (map[k].type !== "hash") return { ok: false, output: "WRONGTYPE" };
        const isNew = !(f in map[k].value) ? 1 : 0;
        map[k].value[f] = v;
        this.save();
        return { ok: true, output: `(integer) ${isNew}` };
      }
      case "HDEL": {
        const [k, f] = args;
        if (!map[k] || map[k].type !== "hash") return { ok: true, output: "(integer) 0" };
        const had = f in map[k].value ? 1 : 0;
        delete map[k].value[f];
        this.save();
        return { ok: true, output: `(integer) ${had}` };
      }
      case "LRANGE": {
        const e = map[args[0]];
        if (!e) return { ok: true, output: "(empty array)" };
        if (e.type !== "list") return { ok: false, output: "WRONGTYPE" };
        const start = Number(args[1] ?? 0);
        const stopRaw = Number(args[2] ?? -1);
        const stop = stopRaw < 0 ? e.value.length + stopRaw : stopRaw;
        const slice = e.value.slice(start, stop + 1);
        return { ok: true, output: slice.map((item, idx) => `${idx + 1}) "${item}"`).join("\n") || "(empty array)" };
      }
      case "LPUSH":
      case "RPUSH": {
        const [k, ...vals] = args;
        if (!k || vals.length === 0) return { ok: false, output: "ERR wrong number of arguments" };
        if (!map[k]) map[k] = { type: "list", value: [], expiresAt: null };
        if (map[k].type !== "list") return { ok: false, output: "WRONGTYPE" };
        if (cmd === "LPUSH") vals.forEach((v) => map[k].value.unshift(v));
        else map[k].value.push(...vals);
        this.save();
        return { ok: true, output: `(integer) ${map[k].value.length}` };
      }
      case "SMEMBERS": {
        const e = map[args[0]];
        if (!e) return { ok: true, output: "(empty array)" };
        if (e.type !== "set") return { ok: false, output: "WRONGTYPE" };
        return { ok: true, output: e.value.map((m, i) => `${i + 1}) "${m}"`).join("\n") || "(empty array)" };
      }
      case "SADD": {
        const [k, ...members] = args;
        if (!map[k]) map[k] = { type: "set", value: [], expiresAt: null };
        if (map[k].type !== "set") return { ok: false, output: "WRONGTYPE" };
        let added = 0;
        for (const m of members) {
          if (!map[k].value.includes(m)) {
            map[k].value.push(m);
            added++;
          }
        }
        this.save();
        return { ok: true, output: `(integer) ${added}` };
      }
      case "ZRANGE": {
        const e = map[args[0]];
        if (!e) return { ok: true, output: "(empty array)" };
        if (e.type !== "zset") return { ok: false, output: "WRONGTYPE" };
        const sorted = [...e.value].sort((a, b) => a.score - b.score);
        return { ok: true, output: sorted.map((it, i) => `${i + 1}) "${it.member}" (${it.score})`).join("\n") };
      }
      case "ZADD": {
        const [k, scoreStr, member] = args;
        const score = Number(scoreStr);
        if (!k || Number.isNaN(score) || !member) return { ok: false, output: "ERR syntax error" };
        if (!map[k]) map[k] = { type: "zset", value: [], expiresAt: null };
        if (map[k].type !== "zset") return { ok: false, output: "WRONGTYPE" };
        const existing = map[k].value.find((x) => x.member === member);
        if (existing) {
          existing.score = score;
          this.save();
          return { ok: true, output: "(integer) 0" };
        }
        map[k].value.push({ member, score });
        this.save();
        return { ok: true, output: "(integer) 1" };
      }
      case "XADD": {
        const [k, idArg, ...pairs] = args;
        if (!k || pairs.length < 2) return { ok: false, output: "ERR syntax error" };
        if (!map[k]) map[k] = { type: "stream", value: [], expiresAt: null };
        if (map[k].type !== "stream") return { ok: false, output: "WRONGTYPE" };
        const id = idArg === "*" ? `${Date.now()}-0` : idArg;
        const fields = {};
        for (let i = 0; i < pairs.length; i += 2) {
          fields[pairs[i]] = pairs[i + 1] ?? "";
        }
        map[k].value.push({ id, fields });
        this.save();
        return { ok: true, output: `"${id}"` };
      }
      case "PUBLISH": {
        const [ch, ...rest] = args;
        const msg = rest.join(" ");
        if (onPublish && ch) onPublish(ch, msg);
        return { ok: true, output: "(integer) 1" };
      }
      case "FLUSHDB":
        this.dbs[this.activeDb] = {};
        this.save();
        return { ok: true, output: "OK" };
      case "INFO": {
        const keys = Object.keys(map).length;
        const totalMem = Object.values(map).reduce((acc, e) => acc + estimateBytes(e), 0);
        return {
          ok: true,
          output: [
            "# Server",
            "server_name:redis-valkey-sandbox",
            "redis_version:7.4.0-sandbox",
            "valkey_version:8.1.0-sandbox",
            "mode:browser_in_memory",
            "# Clients",
            "connected_clients:4",
            "# Memory",
            `used_memory:${totalMem}`,
            `used_memory_human:${formatBytes(totalMem)}`,
            "# Keyspace",
            `db${this.activeDb}:keys=${keys}`
          ].join("\n")
        };
      }
      default:
        return { ok: false, output: `ERR unknown command '${cmd}', type HELP for supported commands` };
    }
  }

  async exportDb() {
    const map = this.db();
    const items = Object.entries(map)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, entry]) => ({
        key,
        type: entry.type,
        ttl: this.ttlSeconds(entry),
        value: structuredClone(entry.value),
      }));
    return { exportedAt: new Date().toISOString(), count: items.length, items };
  }

  async importDb(items) {
    let imported = 0;
    for (const item of items) {
      if (!item?.key || !item?.type) continue;
      await this.createKey({
        key: String(item.key),
        type: String(item.type),
        value: item.value,
        ttl: item.ttl > 0 ? item.ttl : null,
      });
      imported++;
    }
    return { ok: true, imported };
  }
}

/* ==========================================================================
   Live Bun Bridge Client (connects to server.ts)
   ========================================================================== */
class BunBridgeClient {
  constructor(bridgeUrl) {
    this.bridgeUrl = bridgeUrl.replace(/\/$/, "");
    this.activeDb = 0;
    // Secrets held strictly in private instance closure (never localStorage/sessionStorage/window)
    let _tabSecret = "";
    let _csrfToken = "";
    this._setTokens = (t, c) => {
      _tabSecret = t || "";
      _csrfToken = c || "";
    };
    this._getTokens = () => ({ tabSecret: _tabSecret, csrfToken: _csrfToken });
    this._es = null;
  }

  async req(path, options = {}) {
    const { tabSecret, csrfToken } = this._getTokens();
    const res = await fetch(`${this.bridgeUrl}${path}`, {
      ...options,
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        "x-redis-db": String(this.activeDb),
        ...(tabSecret ? { "x-session-token": tabSecret } : {}),
        ...(csrfToken ? { "x-csrf-token": csrfToken } : {}),
        ...(options.headers || {})
      }
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
  }

  async meta() {
    const res = await fetch(`${this.bridgeUrl}/api/meta`, { credentials: "same-origin" });
    return res.json();
  }

  async connect({ redisUrl, profileId, passcode, readOnly }) {
    const res = await fetch(`${this.bridgeUrl}/api/session/connect`, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ redisUrl, profileId, passcode, readOnly })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    this._setTokens(data.tabSecret, data.csrfToken);
    return data;
  }

  async disconnect() {
    this.closePubSubStream();
    try {
      await this.req("/api/session/disconnect", { method: "POST", body: "{}" });
    } catch {
      // ignore if already expired
    }
    this._setTokens("", "");
  }

  disconnectBeacon() {
    this.closePubSubStream();
    const { tabSecret, csrfToken } = this._getTokens();
    if (!tabSecret) return;
    try {
      const blob = new Blob([JSON.stringify({ tabSecret, csrfToken })], { type: "application/json" });
      navigator.sendBeacon(`${this.bridgeUrl}/api/session/disconnect`, blob);
    } catch {
      // ignore
    }
    this._setTokens("", "");
  }

  async openPubSubStream(onMessage) {
    this.closePubSubStream();
    const connectStream = async () => {
      const { ticket } = await this.req("/api/pubsub/ticket", { method: "POST", body: "{}" });
      const es = new EventSource(`${this.bridgeUrl}/api/pubsub/stream?ticket=${encodeURIComponent(ticket)}`, {
        withCredentials: true
      });
      es.addEventListener("message", (ev) => {
        try {
          onMessage(JSON.parse(ev.data));
        } catch {
          // ignore parse errors
        }
      });
      es.onerror = () => {
        // Single-use ticket cannot be reused on native EventSource retry; fetch a fresh ticket if still active
        if (this._es !== es) return;
        es.close();
        this._es = null;
        if (this._getTokens().tabSecret) {
          setTimeout(() => {
            if (this._getTokens().tabSecret && !this._es) {
              connectStream().catch(() => {});
            }
          }, 1000);
        }
      };
      this._es = es;
    };
    await connectStream();
  }

  closePubSubStream() {
    if (this._es) {
      this._es.close();
      this._es = null;
    }
  }

  async databases() { return this.req("/api/databases"); }
  async selectDb(dbIndex) { this.activeDb = Number(dbIndex) || 0; }
  async listKeys(cursor = "0", pattern = "*", count = 200) {
    const q = new URLSearchParams({ cursor, pattern: pattern || "*", count: String(count) });
    return this.req(`/api/keys?${q.toString()}`);
  }
  async getKey(key) { return (await this.req(`/api/key?name=${encodeURIComponent(key)}`)).item; }
  async createKey(payload) { return this.req("/api/key", { method: "POST", body: JSON.stringify(payload) }); }
  async updateKey(key, value, type) { return this.req("/api/key", { method: "PUT", body: JSON.stringify({ key, value, type }) }); }
  async typeAction(action, key, args) { return this.req("/api/type-action", { method: "POST", body: JSON.stringify({ action, key, args }) }); }
  async setTtl(key, ttl) { return this.req("/api/ttl", { method: "POST", body: JSON.stringify({ key, ttl }) }); }
  async renameKey(oldKey, newKey) { return this.req("/api/rename", { method: "POST", body: JSON.stringify({ oldKey, newKey }) }); }
  async deleteKey(key) { return this.req(`/api/key?name=${encodeURIComponent(key)}`, { method: "DELETE" }); }
  async deleteKeys(keys) { return this.req("/api/keys/delete", { method: "POST", body: JSON.stringify({ keys }) }); }
  async runCommand(command) { return this.req("/api/cli", { method: "POST", body: JSON.stringify({ command }) }); }
  async telemetry() { return this.req("/api/telemetry"); }
  async exportDb() { return this.req("/api/export"); }
  async importDb(items) { return this.req("/api/import", { method: "POST", body: JSON.stringify({ items }) }); }
  async subscribe(channel) { return this.req("/api/pubsub/subscribe", { method: "POST", body: JSON.stringify({ channel }) }); }
  async unsubscribe(channel) { return this.req("/api/pubsub/unsubscribe", { method: "POST", body: JSON.stringify({ channel }) }); }
  async publish(channel, payload) { return this.req("/api/pubsub/publish", { method: "POST", body: JSON.stringify({ channel, payload }) }); }
}

/* ==========================================================================
   Application State & DOM References
   ========================================================================== */
const state = {
  lang: "en",
  theme: "dark",
  mode: "sandbox", // 'sandbox' | 'bun'
  engine: "Sandbox", // 'Sandbox' | 'Redis' | 'Valkey'
  engineVersion: "",
  bridgeUrl: window.location.protocol.startsWith("http") ? window.location.origin : "http://localhost:3456",
  connLabel: "sandbox://localhost:6379",
  readOnly: false,
  serverMeta: null,
  sandbox: new SandboxClient(),
  bun: null,
  sandboxDbCount: 4,
  serverDbCount: null,
  dbKeyCounts: {},
  keys: [],
  nextCursor: "0",
  hasMoreKeys: false,
  checkedKeys: new Set(),
  selectedKey: null,
  selectedEntry: null,
  filterPattern: "",
  filterType: "all",
  treeMode: true,
  expandedFolders: new Set(["app", "user", "session", "queue", "cache", "leaderboard", "stream", "metrics"]),
  jsonPretty: true,
  collectionViewMode: "table",
  zsetSortAsc: false,
  cliHistory: [],
  cliHistoryIdx: -1,
  telemetryPaused: false,
  telemetrySeries: Array.from({ length: 40 }, () => ({ ops: 0, p95: 0 })),
  lastPubSubId: 0,
  subscribedChannels: new Set(["events:orders", "cache:invalidations"]),
  pubsubMessages: [
    {
      channel: "events:orders",
      payload: '{"event":"order.created","orderId":"ORD-9840","total":84.00}',
      time: "17:34:12"
    },
    {
      channel: "cache:invalidations",
      payload: '{"pattern":"user:1001:*","reason":"profile_updated"}',
      time: "17:35:40"
    }
  ]
};

function formatConnLabel(urlStr) {
  try {
    const u = new URL(urlStr);
    return `${u.protocol}//${u.host}`;
  } catch {
    return urlStr;
  }
}

function getAvailableDbCount() {
  if (state.mode === "bun" && typeof state.serverDbCount === "number" && state.serverDbCount > 0) {
    return state.serverDbCount;
  }
  return state.sandboxDbCount;
}

function renderDbPicker() {
  const activeDb = client().activeDb;
  const total = getAvailableDbCount();
  $("db-current-label").textContent = String(activeDb);
  $("db-count-meta").textContent = state.mode === "bun" ? `${total} DBs` : `0–${total - 1}`;
  $("db-pop-foot").classList.toggle("hidden", state.mode === "bun");

  const grid = $("db-grid");
  if (!grid) return;
  grid.innerHTML = "";

  for (let i = 0; i < total; i++) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `db-tile ${i === activeDb ? "active" : ""}`;
    btn.dataset.db = String(i);

    let keyCount = 0;
    if (state.mode === "bun") {
      keyCount = state.dbKeyCounts[String(i)] || 0;
    } else {
      keyCount = Object.keys(state.sandbox.dbs[i] || {}).length;
    }

    btn.innerHTML = `
      <span class="db-tile-num mono">${i}</span>
      <span class="db-tile-keys mono">${keyCount > 0 ? `${keyCount}k` : "—"}</span>
    `;
    btn.onclick = () => selectDatabase(i);
    grid.appendChild(btn);
  }
}

async function loadDatabaseList() {
  if (state.mode === "bun" && state.bun) {
    try {
      const res = await state.bun.databases();
      state.serverDbCount = res.totalDatabases || 16;
      state.dbKeyCounts = res.keyCounts || {};
    } catch {
      state.serverDbCount = 16;
    }
  } else {
    state.serverDbCount = null;
  }
  renderDbPicker();
}

async function selectDatabase(dbIndex) {
  await client().selectDb(dbIndex);
  $("db-popover").classList.add("hidden");
  $("db-trigger-btn").setAttribute("aria-expanded", "false");
  updateCliPromptEl();
  state.checkedKeys.clear();
  state.selectedKey = null;
  state.selectedEntry = null;
  await refreshKeys(false);
  renderInspector();
  renderDbPicker();
}

function getCliPrompt() {
  const db = client().activeDb;
  if (state.mode === "bun") {
    try {
      const u = new URL(state.connLabel);
      return `${u.host}[${db}]>`;
    } catch {
      const prefix = (state.engine || "redis").toLowerCase();
      return `${prefix}[${db}]>`;
    }
  }
  return `sandbox:6379[${db}]>`;
}

function applyReadOnlyUi() {
  const ro = state.mode === "bun" && state.readOnly;
  $("read-only-pill")?.classList.toggle("hidden", !ro);
  $("disconnect-lock-btn")?.classList.toggle("hidden", state.mode !== "bun");
  $("new-key-btn")?.classList.toggle("hidden", ro);
  $("empty-new-key-btn")?.classList.toggle("hidden", ro);
  $("import-apply-btn")?.toggleAttribute("disabled", ro);
  $("bulk-delete-btn")?.toggleAttribute("disabled", ro);
  if (state.selectedEntry) renderInspector();
}

function updateCliPromptEl() {
  const el = $("cli-prompt");
  if (el) el.textContent = getCliPrompt();
}

function client() {
  return state.mode === "bun" && state.bun ? state.bun : state.sandbox;
}

const $ = (id) => document.getElementById(id);

function showToast(message, kind = "ok") {
  const stack = $("toast-stack");
  const el = document.createElement("div");
  el.className = `toast ${kind}`;
  el.textContent = message;
  stack.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

/* ==========================================================================
   i18n & Theme
   ========================================================================== */
function applyLanguage() {
  const dict = I18N[state.lang];
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const k = el.getAttribute("data-i18n");
    if (dict[k]) el.textContent = dict[k];
  });
  $("key-filter-input").placeholder = dict.filterPlaceholder;
  $("telemetry-pause-btn").textContent = state.telemetryPaused ? dict.resumeStream : dict.pauseStream;
  if (state.selectedEntry) renderInspector();
}

function toggleTheme() {
  state.theme = state.theme === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", state.theme);
  $("theme-icon-sun").classList.toggle("hidden", state.theme === "light");
  $("theme-icon-moon").classList.toggle("hidden", state.theme === "dark");
  drawTelemetryChart();
}

/* ==========================================================================
   Key Explorer & Tree Builder
   ========================================================================== */
async function refreshKeys(preserveSelection = true) {
  try {
    const pattern = state.mode === "bun" && state.filterPattern.trim() ? state.filterPattern.trim() : "*";
    const res = await client().listKeys("0", pattern, 200);
    state.keys = res.keys || [];
    state.nextCursor = res.nextCursor || "0";
    state.hasMoreKeys = Boolean(res.hasMore);
    $("load-more-bar")?.classList.toggle("hidden", !state.hasMoreKeys);

    const existingSet = new Set(state.keys.map((k) => k.key));
    for (const ck of [...state.checkedKeys]) {
      if (!existingSet.has(ck)) state.checkedKeys.delete(ck);
    }
    state.dbKeyCounts[String(client().activeDb)] = state.keys.length;
    renderDbPicker();
    renderKeyList();
    updateTelemetryStats();
    if (preserveSelection && state.selectedKey) {
      const stillExists = state.keys.some((k) => k.key === state.selectedKey);
      if (stillExists) {
        await selectKey(state.selectedKey, false);
      } else {
        state.selectedKey = null;
        state.selectedEntry = null;
        renderInspector();
      }
    }
  } catch (err) {
    showToast(err.message, "err");
  }
}

async function loadMoreKeys() {
  if (!state.hasMoreKeys || state.mode !== "bun" || !state.bun) return;
  try {
    const pattern = state.filterPattern.trim() || "*";
    const res = await state.bun.listKeys(state.nextCursor, pattern, 200);
    const seen = new Set(state.keys.map((k) => k.key));
    for (const k of res.keys || []) {
      if (!seen.has(k.key)) state.keys.push(k);
    }
    state.nextCursor = res.nextCursor || "0";
    state.hasMoreKeys = Boolean(res.hasMore);
    $("load-more-bar")?.classList.toggle("hidden", !state.hasMoreKeys);
    renderKeyList();
    updateTelemetryStats();
  } catch (err) {
    showToast(err.message, "err");
  }
}

function filteredKeys() {
  const re = globToRegex(state.filterPattern.trim());
  return state.keys.filter((item) => {
    if (state.filterType !== "all" && item.type !== state.filterType) return false;
    if (re && !re.test(item.key)) return false;
    return true;
  });
}

function updateBulkBar() {
  const visible = filteredKeys();
  const checkedVisibleCount = visible.filter((k) => state.checkedKeys.has(k.key)).length;
  const totalChecked = state.checkedKeys.size;

  const bulkBar = $("bulk-bar");
  const sidebar = $("key-sidebar");
  const allBox = $("bulk-select-all");
  const countEl = $("bulk-selected-count");
  const delBtn = $("bulk-delete-btn");
  const confirmGroup = $("bulk-confirm-group");

  if (sidebar) {
    sidebar.classList.toggle("has-selection", totalChecked > 0);
  }
  if (bulkBar) {
    bulkBar.classList.toggle("hidden", totalChecked === 0);
  }

  if (allBox) {
    allBox.disabled = visible.length === 0;
    allBox.checked = visible.length > 0 && checkedVisibleCount === visible.length;
    allBox.indeterminate = checkedVisibleCount > 0 && checkedVisibleCount < visible.length;
  }
  if (countEl) {
    countEl.classList.toggle("hidden", totalChecked === 0);
    countEl.textContent = `${totalChecked} selected`;
  }
  if (delBtn && confirmGroup) {
    if (totalChecked === 0) {
      delBtn.classList.add("hidden");
      confirmGroup.classList.add("hidden");
    } else if (confirmGroup.classList.contains("hidden")) {
      delBtn.classList.remove("hidden");
      delBtn.textContent = `${I18N[state.lang].deleteSelected} (${totalChecked})`;
    }
  }
}

function renderKeyList() {
  const container = $("key-tree-container");
  const list = filteredKeys();
  const totalBytes = state.keys.reduce((acc, k) => acc + k.size, 0);

  $("key-count-badge").textContent = `${list.length} ${list.length === 1 ? "key" : "keys"}`;
  $("sidebar-mem-summary").textContent = `${formatBytes(totalBytes)} used`;

  container.innerHTML = "";
  if (list.length === 0) {
    const empty = document.createElement("div");
    empty.style.padding = "20px 12px";
    empty.style.textAlign = "center";
    empty.style.color = "var(--text-muted)";
    empty.textContent = "No matching keys";
    container.appendChild(empty);
    updateBulkBar();
    return;
  }

  if (!state.treeMode) {
    list.forEach((item) => container.appendChild(createKeyRowElement(item, item.key)));
    updateBulkBar();
    return;
  }

  // Build namespace tree separated by ':'
  const root = { folders: {}, keys: [] };
  for (const item of list) {
    const parts = item.key.split(":");
    if (parts.length === 1) {
      root.keys.push({ item, label: item.key });
    } else {
      let node = root;
      for (let i = 0; i < parts.length - 1; i++) {
        const seg = parts[i];
        if (!node.folders[seg]) node.folders[seg] = { folders: {}, keys: [], path: parts.slice(0, i + 1).join(":") };
        node = node.folders[seg];
      }
      node.keys.push({ item, label: parts[parts.length - 1] });
    }
  }

  function collectNodeKeys(node, out = []) {
    for (const k of node.keys) out.push(k.item.key);
    for (const sub of Object.values(node.folders)) collectNodeKeys(sub, out);
    return out;
  }

  function renderNode(node, parentEl) {
    const folderNames = Object.keys(node.folders).sort();
    for (const name of folderNames) {
      const sub = node.folders[name];
      const subKeys = collectNodeKeys(sub);
      const checkedCount = subKeys.filter((k) => state.checkedKeys.has(k)).length;
      const folderEl = document.createElement("div");
      const isOpen = state.filterPattern.trim() !== "" || state.expandedFolders.has(sub.path);
      folderEl.className = `tree-folder ${isOpen ? "open" : ""}`;

      const row = document.createElement("div");
      row.className = "tree-folder-row";
      row.innerHTML = `
        <input class="key-check" type="checkbox" aria-label="Select folder ${escapeHtml(name)}" />
        <svg class="tree-chevron" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
        <span class="tree-folder-name mono">${escapeHtml(name)}</span>
        <span class="tree-folder-count mono">${subKeys.length}</span>
      `;
      const fCheck = row.querySelector(".key-check");
      fCheck.checked = subKeys.length > 0 && checkedCount === subKeys.length;
      fCheck.indeterminate = checkedCount > 0 && checkedCount < subKeys.length;
      fCheck.onclick = (e) => {
        e.stopPropagation();
        if (fCheck.checked) subKeys.forEach((k) => state.checkedKeys.add(k));
        else subKeys.forEach((k) => state.checkedKeys.delete(k));
        renderKeyList();
      };

      row.onclick = () => {
        if (state.expandedFolders.has(sub.path)) state.expandedFolders.delete(sub.path);
        else state.expandedFolders.add(sub.path);
        folderEl.classList.toggle("open");
      };

      const children = document.createElement("div");
      children.className = "tree-children";
      renderNode(sub, children);

      folderEl.appendChild(row);
      folderEl.appendChild(children);
      parentEl.appendChild(folderEl);
    }

    for (const { item, label } of node.keys) {
      parentEl.appendChild(createKeyRowElement(item, label));
    }
  }

  renderNode(root, container);
  updateBulkBar();
}

function createKeyRowElement(item, displayLabel) {
  const row = document.createElement("div");
  row.className = `key-row ${state.selectedKey === item.key ? "selected" : ""}`;
  row.setAttribute("role", "treeitem");
  row.dataset.keyName = item.key;
  row.title = item.key;

  const ttlText = item.ttl >= 0 ? formatTtl(item.ttl) : "";
  row.innerHTML = `
    <input class="key-check" type="checkbox" aria-label="Select ${escapeHtml(item.key)}" />
    <span class="type-tag t-${item.type}">${item.type}</span>
    <span class="key-row-name mono">${escapeHtml(displayLabel)}</span>
    <span class="key-row-ttl mono" data-key-ttl>${ttlText}</span>
  `;
  const check = row.querySelector(".key-check");
  check.checked = state.checkedKeys.has(item.key);
  check.onclick = (e) => {
    e.stopPropagation();
    if (check.checked) state.checkedKeys.add(item.key);
    else state.checkedKeys.delete(item.key);
    if (state.treeMode) renderKeyList();
    else updateBulkBar();
  };
  row.onclick = () => selectKey(item.key);
  return row;
}

/* ==========================================================================
   Key Inspector & Type-Specific Editors
   ========================================================================== */
async function selectKey(key, switchToBrowser = true) {
  if (switchToBrowser) switchView("browser");
  try {
    const entry = await client().getKey(key);
    if (!entry) {
      state.keys = state.keys.filter((k) => k.key !== key);
      if (state.selectedKey === key) {
        state.selectedKey = null;
        state.selectedEntry = null;
      }
      renderKeyList();
      renderInspector();
      updateTelemetryStats();
      showToast(`"${key}" expired or no longer exists`, "err");
      return;
    }
    state.selectedKey = key;
    state.selectedEntry = entry;
    renderKeyList();
    renderInspector();
  } catch (err) {
    showToast(err.message, "err");
  }
}

function renderInspector() {
  const dict = I18N[state.lang];
  const emptyEl = $("browser-empty-state");
  const inspEl = $("key-inspector");

  if (!state.selectedEntry) {
    emptyEl.classList.remove("hidden");
    inspEl.classList.add("hidden");
    return;
  }

  emptyEl.classList.add("hidden");
  inspEl.classList.remove("hidden");

  const entry = state.selectedEntry;
  const badge = $("insp-type-badge");
  badge.className = `type-badge t-${entry.type}`;
  badge.textContent = entry.type.toUpperCase();

  $("insp-key-name").textContent = entry.key;
  $("insp-ttl-btn").textContent = entry.ttl >= 0 ? formatTtl(entry.ttl) : dict.noExpiry;
  $("insp-size").textContent = formatBytes(entry.size);
  $("insp-encoding").textContent = entry.encoding;
  $("ttl-popover").classList.add("hidden");

  const body = $("inspector-body");
  body.innerHTML = "";

  if (entry.truncated) {
    const warn = document.createElement("div");
    warn.className = "truncated-banner mono";
    warn.textContent = `Showing preview of ${Array.isArray(entry.value) ? entry.value.length : Object.keys(entry.value || {}).length} items (total in ${state.engine || "server"}: ${entry.totalCount ?? "many"}).`;
    body.appendChild(warn);
  }

  if (entry.type === "string" || entry.type === "json" || entry.type === "rejson") {
    renderStringOrJsonEditor(entry, body, dict);
    $("cmd-preview-text").textContent = entry.type === "rejson" ? `JSON.GET "${entry.key}"` : `GET "${entry.key}"`;
  } else if (entry.type === "hash") {
    renderHashEditor(entry, body);
    $("cmd-preview-text").textContent = `HGETALL "${entry.key}"`;
  } else if (entry.type === "list") {
    renderListEditor(entry, body);
    $("cmd-preview-text").textContent = `LRANGE "${entry.key}" 0 -1`;
  } else if (entry.type === "set") {
    renderSetEditor(entry, body);
    $("cmd-preview-text").textContent = `SMEMBERS "${entry.key}"`;
  } else if (entry.type === "zset") {
    renderZSetEditor(entry, body);
    $("cmd-preview-text").textContent = `ZRANGE "${entry.key}" 0 -1 WITHSCORES`;
  } else if (entry.type === "stream") {
    renderStreamEditor(entry, body);
    $("cmd-preview-text").textContent = `XRANGE "${entry.key}" - +`;
  } else if (entry.type === "geo") {
    renderGeoEditor(entry, body);
    $("cmd-preview-text").textContent = `GEOPOS "${entry.key}" ...`;
  } else if (entry.type === "hll") {
    renderHllEditor(entry, body);
    $("cmd-preview-text").textContent = `PFCOUNT "${entry.key}"`;
  } else if (entry.type === "bitmap") {
    renderBitmapEditor(entry, body);
    $("cmd-preview-text").textContent = `BITCOUNT "${entry.key}"`;
  } else if (entry.type === "bloom") {
    renderBloomEditor(entry, body);
    $("cmd-preview-text").textContent = `BF.INFO "${entry.key}"`;
  }
}

function renderStringOrJsonEditor(entry, body, dict) {
  let currentVal = String(entry.value ?? "");
  let isValidJson = false;
  try {
    JSON.parse(currentVal);
    isValidJson = true;
  } catch {
    isValidJson = false;
  }

  const toolbar = document.createElement("div");
  toolbar.className = "editor-toolbar";

  const leftGroup = document.createElement("div");
  leftGroup.className = "toolbar-group";

  if (isValidJson || entry.type === "json" || entry.type === "rejson") {
    const modeBtn = document.createElement("button");
    modeBtn.className = "btn btn-secondary btn-sm";
    modeBtn.type = "button";
    modeBtn.textContent = state.jsonPretty ? dict.rawMode : dict.prettyMode;
    modeBtn.onclick = () => {
      state.jsonPretty = !state.jsonPretty;
      renderInspector();
    };
    leftGroup.appendChild(modeBtn);

    const fmtBtn = document.createElement("button");
    fmtBtn.className = "btn btn-secondary btn-sm";
    fmtBtn.type = "button";
    fmtBtn.textContent = dict.formatJson;
    fmtBtn.onclick = () => {
      try {
        const parsed = JSON.parse(textarea.value);
        textarea.value = JSON.stringify(parsed, null, 2);
        state.jsonPretty = false;
        showToast("JSON formatted");
      } catch {
        showToast("Invalid JSON syntax", "err");
      }
    };
    leftGroup.appendChild(fmtBtn);
  }

  const rightGroup = document.createElement("div");
  rightGroup.className = "toolbar-group";

  const saveBtn = document.createElement("button");
  saveBtn.className = "btn btn-primary btn-sm";
  saveBtn.type = "button";
  saveBtn.textContent = dict.saveChanges;

  rightGroup.appendChild(saveBtn);
  toolbar.append(leftGroup, rightGroup);

  const surface = document.createElement("div");
  surface.className = "code-surface";

  const textarea = document.createElement("textarea");
  textarea.className = "code-textarea";
  textarea.value = currentVal;

  if (isValidJson && state.jsonPretty) {
    const pre = document.createElement("pre");
    pre.className = "json-preview";
    pre.innerHTML = highlightJson(JSON.stringify(JSON.parse(currentVal), null, 2));
    surface.appendChild(pre);
    saveBtn.disabled = true;
    saveBtn.style.opacity = "0.5";
  } else {
    surface.appendChild(textarea);
  }

  saveBtn.onclick = async () => {
    try {
      if (entry.type === "json" || entry.type === "rejson") JSON.parse(textarea.value);
      await client().updateKey(entry.key, textarea.value, entry.type);
      showToast("Value updated");
      await refreshKeys(true);
    } catch (err) {
      showToast(err.message, "err");
    }
  };

  body.append(toolbar, surface);
}

function parseHashInput(raw) {
  const trimmed = raw.trim();
  if (!trimmed) return {};
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    const parsed = JSON.parse(trimmed);
    if (Array.isArray(parsed)) {
      const obj = {};
      for (const item of parsed) {
        if (Array.isArray(item) && item.length >= 2) obj[String(item[0])] = String(item[1]);
        else if (item && typeof item === "object" && "field" in item) obj[String(item.field)] = String(item.value ?? "");
      }
      return obj;
    }
    if (parsed && typeof parsed === "object") {
      const obj = {};
      for (const [k, v] of Object.entries(parsed)) obj[k] = typeof v === "string" ? v : JSON.stringify(v);
      return obj;
    }
    throw new Error("Hash must be a JSON object or key/value array");
  }
  const obj = {};
  for (const line of trimmed.split("\n")) {
    const idx = line.indexOf(":") !== -1 ? line.indexOf(":") : line.indexOf("=");
    if (idx > 0) obj[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
  }
  return obj;
}

function parseListOrSetInput(raw, unique = false) {
  const trimmed = raw.trim();
  if (!trimmed) return [];
  let arr;
  if (trimmed.startsWith("[")) {
    const parsed = JSON.parse(trimmed);
    if (!Array.isArray(parsed)) throw new Error("Expected a JSON array");
    arr = parsed.map((v) => (typeof v === "string" ? v : JSON.stringify(v)));
  } else {
    arr = trimmed.split("\n").map((s) => s.trim()).filter(Boolean);
  }
  return unique ? [...new Set(arr)] : arr;
}

function parseZSetInput(raw) {
  const trimmed = raw.trim();
  if (!trimmed) return [];
  if (trimmed.startsWith("[")) {
    const parsed = JSON.parse(trimmed);
    if (!Array.isArray(parsed)) throw new Error("Expected a JSON array of {member, score}");
    return parsed.map((item) => {
      if (Array.isArray(item) && item.length >= 2) {
        return { member: String(item[0]), score: Number(item[1]) || 0 };
      }
      if (item && typeof item === "object" && "member" in item) {
        return { member: String(item.member), score: Number(item.score ?? 0) };
      }
      throw new Error("Each item must have member and score");
    });
  }
  const rows = [];
  for (const line of trimmed.split("\n")) {
    const l = line.trim();
    if (!l) continue;
    const parts = l.includes(":") ? l.split(":") : l.split(/\s+/);
    if (parts.length >= 2) {
      const a = Number(parts[0]);
      const b = Number(parts[1]);
      if (!Number.isNaN(a)) rows.push({ score: a, member: parts.slice(1).join(" ").trim() });
      else if (!Number.isNaN(b)) rows.push({ member: parts[0].trim(), score: b });
    }
  }
  return rows;
}

function parseGeoInput(raw) {
  const trimmed = raw.trim();
  if (!trimmed) return [];
  const parsed = JSON.parse(trimmed);
  if (!Array.isArray(parsed)) throw new Error("Expected a JSON array of {member, lng, lat}");
  return parsed.map((r) => ({
    member: String(r.member),
    lng: Number(r.lng),
    lat: Number(r.lat),
  }));
}

function parseBitmapInput(raw) {
  const trimmed = raw.trim();
  if (!trimmed) return [];
  if (trimmed.startsWith("[")) {
    return JSON.parse(trimmed);
  }
  return trimmed
    .split(/[\s,]+/)
    .map((s) => Number(s))
    .filter((n) => !Number.isNaN(n) && n >= 0);
}
function renderCollectionToolbar(entry, body, onSaveText, extraRightNode = null) {
  const dict = I18N[state.lang];
  const toolbar = document.createElement("div");
  toolbar.className = "editor-toolbar";

  const tabs = document.createElement("div");
  tabs.className = "seg-tabs";
  tabs.innerHTML = `
    <button class="seg-tab ${state.collectionViewMode === "table" ? "active" : ""}" type="button" data-cmode="table">${escapeHtml(dict.tableView)}</button>
    <button class="seg-tab ${state.collectionViewMode === "text" ? "active" : ""}" type="button" data-cmode="text">${escapeHtml(dict.textEditor)}</button>
  `;
  tabs.querySelectorAll("[data-cmode]").forEach((btn) => {
    btn.onclick = () => {
      state.collectionViewMode = btn.dataset.cmode;
      renderInspector();
    };
  });
  toolbar.appendChild(tabs);

  if (state.collectionViewMode === "text") {
    const rightGroup = document.createElement("div");
    rightGroup.className = "toolbar-group";

    const fmtBtn = document.createElement("button");
    fmtBtn.className = "btn btn-secondary btn-sm";
    fmtBtn.type = "button";
    fmtBtn.textContent = dict.formatJson;

    const saveBtn = document.createElement("button");
    saveBtn.className = "btn btn-primary btn-sm";
    saveBtn.type = "button";
    saveBtn.textContent = dict.saveChanges;

    rightGroup.append(fmtBtn, saveBtn);
    toolbar.appendChild(rightGroup);
    body.appendChild(toolbar);

    const surface = document.createElement("div");
    surface.className = "code-surface";
    const textarea = document.createElement("textarea");
    textarea.className = "code-textarea";
    textarea.value = JSON.stringify(entry.value, null, 2);
    surface.appendChild(textarea);
    body.appendChild(surface);

    fmtBtn.onclick = () => {
      try {
        let parsed;
        if (entry.type === "hash") parsed = parseHashInput(textarea.value);
        else if (entry.type === "zset") parsed = parseZSetInput(textarea.value);
        else if (entry.type === "geo") parsed = parseGeoInput(textarea.value);
        else parsed = parseListOrSetInput(textarea.value, entry.type === "set");
        textarea.value = JSON.stringify(parsed, null, 2);
        showToast("Formatted");
      } catch (err) {
        showToast(err.message, "err");
      }
    };
    saveBtn.onclick = () => onSaveText(textarea.value);
    return true;
  }

  if (extraRightNode) toolbar.appendChild(extraRightNode);
  body.appendChild(toolbar);
  return false;
}

function renderHashEditor(entry, body) {
  const hashObj = entry.value || {};
  const handledAsText = renderCollectionToolbar(entry, body, async (raw) => {
    try {
      const next = parseHashInput(raw);
      await client().updateKey(entry.key, next);
      showToast("Hash updated");
      await refreshKeys(true);
    } catch (err) {
      showToast(`Invalid Hash: ${err.message}`, "err");
    }
  });
  if (handledAsText) return;

  const card = document.createElement("div");
  card.className = "data-card";

  const table = document.createElement("table");
  table.className = "data-table";
  table.innerHTML = `<thead><tr><th style="width:32%">Field</th><th>Value</th><th class="align-right" style="width:70px">Action</th></tr></thead>`;
  const tbody = document.createElement("tbody");

  for (const [field, val] of Object.entries(hashObj)) {
    const tr = document.createElement("tr");
    const tdField = document.createElement("td");
    tdField.className = "mono";
    tdField.textContent = field;

    const tdVal = document.createElement("td");
    const input = document.createElement("input");
    input.className = "cell-input";
    input.value = val;
    input.onchange = async () => {
      hashObj[field] = input.value;
      await client().updateKey(entry.key, hashObj);
      showToast(`Updated field "${field}"`);
      refreshKeys(true);
    };
    tdVal.appendChild(input);

    const tdAct = document.createElement("td");
    tdAct.className = "align-right";
    const delBtn = document.createElement("button");
    delBtn.className = "btn btn-danger-ghost btn-sm";
    delBtn.textContent = "Del";
    delBtn.onclick = async () => {
      delete hashObj[field];
      await client().updateKey(entry.key, hashObj);
      showToast(`Removed "${field}"`);
      refreshKeys(true);
    };
    tdAct.appendChild(delBtn);

    tr.append(tdField, tdVal, tdAct);
    tbody.appendChild(tr);
  }

  table.appendChild(tbody);

  const addBar = document.createElement("form");
  addBar.className = "inline-add-bar";
  addBar.innerHTML = `
    <input class="input mono" name="field" placeholder="New field" required style="flex:0.8" />
    <input class="input mono" name="value" placeholder="Value" required style="flex:1.4" />
    <button class="btn btn-primary btn-sm" type="submit">HSET</button>
  `;
  addBar.onsubmit = async (e) => {
    e.preventDefault();
    const f = addBar.field.value.trim();
    const v = addBar.value.value;
    if (!f) return;
    hashObj[f] = v;
    await client().updateKey(entry.key, hashObj);
    showToast(`Set "${f}"`);
    refreshKeys(true);
  };

  card.append(table, addBar);
  body.appendChild(card);
}

function renderListEditor(entry, body) {
  const arr = Array.isArray(entry.value) ? [...entry.value] : [];
  const handledAsText = renderCollectionToolbar(entry, body, async (raw) => {
    try {
      const next = parseListOrSetInput(raw, false);
      await client().updateKey(entry.key, next);
      showToast("List updated");
      await refreshKeys(true);
    } catch (err) {
      showToast(`Invalid List: ${err.message}`, "err");
    }
  });
  if (handledAsText) return;

  const card = document.createElement("div");
  card.className = "data-card";

  const table = document.createElement("table");
  table.className = "data-table";
  table.innerHTML = `<thead><tr><th style="width:72px">Index</th><th>Element</th><th class="align-right" style="width:70px">Action</th></tr></thead>`;
  const tbody = document.createElement("tbody");

  arr.forEach((item, idx) => {
    const tr = document.createElement("tr");
    const tdIdx = document.createElement("td");
    tdIdx.className = "mono";
    tdIdx.style.color = "var(--text-muted)";
    tdIdx.textContent = `#${idx}`;

    const tdVal = document.createElement("td");
    const input = document.createElement("input");
    input.className = "cell-input";
    input.value = item;
    input.onchange = async () => {
      arr[idx] = input.value;
      await client().updateKey(entry.key, arr);
      showToast(`Updated index #${idx}`);
      refreshKeys(true);
    };
    tdVal.appendChild(input);

    const tdAct = document.createElement("td");
    tdAct.className = "align-right";
    const delBtn = document.createElement("button");
    delBtn.className = "btn btn-danger-ghost btn-sm";
    delBtn.textContent = "Del";
    delBtn.onclick = async () => {
      arr.splice(idx, 1);
      await client().updateKey(entry.key, arr);
      showToast(`Removed element #${idx}`);
      refreshKeys(true);
    };
    tdAct.appendChild(delBtn);

    tr.append(tdIdx, tdVal, tdAct);
    tbody.appendChild(tr);
  });

  table.appendChild(tbody);

  const addBar = document.createElement("form");
  addBar.className = "inline-add-bar";
  addBar.innerHTML = `
    <input class="input mono" name="item" placeholder="New list item" required style="flex:1" />
    <button class="btn btn-secondary btn-sm" type="button" data-push="head">LPUSH</button>
    <button class="btn btn-primary btn-sm" type="submit">RPUSH</button>
  `;
  const pushHeadBtn = addBar.querySelector('[data-push="head"]');
  pushHeadBtn.onclick = async () => {
    const val = addBar.item.value.trim();
    if (!val) return;
    arr.unshift(val);
    await client().updateKey(entry.key, arr);
    showToast("Pushed to head");
    refreshKeys(true);
  };
  addBar.onsubmit = async (e) => {
    e.preventDefault();
    const val = addBar.item.value.trim();
    if (!val) return;
    arr.push(val);
    await client().updateKey(entry.key, arr);
    showToast("Pushed to tail");
    refreshKeys(true);
  };

  card.append(table, addBar);
  body.appendChild(card);
}

function renderSetEditor(entry, body) {
  const members = Array.isArray(entry.value) ? [...entry.value] : [];
  const handledAsText = renderCollectionToolbar(entry, body, async (raw) => {
    try {
      const next = parseListOrSetInput(raw, true);
      await client().updateKey(entry.key, next);
      showToast("Set updated");
      await refreshKeys(true);
    } catch (err) {
      showToast(`Invalid Set: ${err.message}`, "err");
    }
  });
  if (handledAsText) return;

  const card = document.createElement("div");
  card.className = "data-card";

  const table = document.createElement("table");
  table.className = "data-table";
  table.innerHTML = `<thead><tr><th>Member (${members.length})</th><th class="align-right" style="width:70px">Action</th></tr></thead>`;
  const tbody = document.createElement("tbody");

  members.forEach((member, idx) => {
    const tr = document.createElement("tr");
    const tdMem = document.createElement("td");
    tdMem.className = "mono";
    tdMem.textContent = member;

    const tdAct = document.createElement("td");
    tdAct.className = "align-right";
    const delBtn = document.createElement("button");
    delBtn.className = "btn btn-danger-ghost btn-sm";
    delBtn.textContent = "Del";
    delBtn.onclick = async () => {
      members.splice(idx, 1);
      await client().updateKey(entry.key, members);
      showToast(`Removed "${member}"`);
      refreshKeys(true);
    };
    tdAct.appendChild(delBtn);

    tr.append(tdMem, tdAct);
    tbody.appendChild(tr);
  });

  table.appendChild(tbody);

  const addBar = document.createElement("form");
  addBar.className = "inline-add-bar";
  addBar.innerHTML = `
    <input class="input mono" name="member" placeholder="New unique member" required style="flex:1" />
    <button class="btn btn-primary btn-sm" type="submit">SADD</button>
  `;
  addBar.onsubmit = async (e) => {
    e.preventDefault();
    const m = addBar.member.value.trim();
    if (!m) return;
    if (!members.includes(m)) {
      members.push(m);
      await client().updateKey(entry.key, members);
      showToast(`Added "${m}"`);
      refreshKeys(true);
    } else {
      showToast("Member already exists in Set", "err");
    }
  };

  card.append(table, addBar);
  body.appendChild(card);
}

function renderZSetEditor(entry, body) {
  const rows = Array.isArray(entry.value) ? entry.value.map((r) => ({ ...r })) : [];
  rows.sort((a, b) => (state.zsetSortAsc ? a.score - b.score : b.score - a.score));

  const sortBtn = document.createElement("button");
  sortBtn.className = "btn btn-secondary btn-sm";
  sortBtn.type = "button";
  sortBtn.textContent = `Sort by score: ${state.zsetSortAsc ? "Ascending" : "Descending"}`;
  sortBtn.onclick = () => {
    state.zsetSortAsc = !state.zsetSortAsc;
    renderInspector();
  };

  const handledAsText = renderCollectionToolbar(
    entry,
    body,
    async (raw) => {
      try {
        const next = parseZSetInput(raw);
        await client().updateKey(entry.key, next);
        showToast("Sorted Set updated");
        await refreshKeys(true);
      } catch (err) {
        showToast(`Invalid Sorted Set: ${err.message}`, "err");
      }
    },
    sortBtn
  );
  if (handledAsText) return;

  const card = document.createElement("div");
  card.className = "data-card";

  const table = document.createElement("table");
  table.className = "data-table";
  table.innerHTML = `<thead><tr><th style="width:60px">Rank</th><th>Member</th><th style="width:130px">Score</th><th class="align-right" style="width:70px">Action</th></tr></thead>`;
  const tbody = document.createElement("tbody");

  rows.forEach((item, idx) => {
    const tr = document.createElement("tr");
    const tdRank = document.createElement("td");
    tdRank.className = "mono";
    tdRank.style.color = "var(--text-muted)";
    tdRank.textContent = `#${idx + 1}`;

    const tdMem = document.createElement("td");
    tdMem.className = "mono";
    tdMem.textContent = item.member;

    const tdScore = document.createElement("td");
    const scoreInput = document.createElement("input");
    scoreInput.type = "number";
    scoreInput.step = "any";
    scoreInput.className = "cell-input";
    scoreInput.value = item.score;
    scoreInput.onchange = async () => {
      const nextScore = Number(scoreInput.value);
      if (Number.isNaN(nextScore)) return;
      item.score = nextScore;
      await client().updateKey(entry.key, rows);
      showToast(`Updated score for "${item.member}"`);
      refreshKeys(true);
    };
    tdScore.appendChild(scoreInput);

    const tdAct = document.createElement("td");
    tdAct.className = "align-right";
    const delBtn = document.createElement("button");
    delBtn.className = "btn btn-danger-ghost btn-sm";
    delBtn.textContent = "Del";
    delBtn.onclick = async () => {
      const next = rows.filter((r) => r.member !== item.member);
      await client().updateKey(entry.key, next);
      showToast(`Removed "${item.member}"`);
      refreshKeys(true);
    };
    tdAct.appendChild(delBtn);

    tr.append(tdRank, tdMem, tdScore, tdAct);
    tbody.appendChild(tr);
  });

  table.appendChild(tbody);

  const addBar = document.createElement("form");
  addBar.className = "inline-add-bar";
  addBar.innerHTML = `
    <input class="input mono" name="score" type="number" step="any" placeholder="Score" required style="width:110px" />
    <input class="input mono" name="member" placeholder="Member" required style="flex:1" />
    <button class="btn btn-primary btn-sm" type="submit">ZADD</button>
  `;
  addBar.onsubmit = async (e) => {
    e.preventDefault();
    const score = Number(addBar.score.value);
    const member = addBar.member.value.trim();
    if (Number.isNaN(score) || !member) return;
    const existing = rows.find((r) => r.member === member);
    if (existing) existing.score = score;
    else rows.push({ member, score });
    await client().updateKey(entry.key, rows);
    showToast(`Added "${member}" (${score})`);
    refreshKeys(true);
  };

  card.append(table, addBar);
  body.appendChild(card);
}

function renderGeoEditor(entry, body) {
  const rows = Array.isArray(entry.value) ? entry.value.map((r) => ({ ...r })) : [];
  const handledAsText = renderCollectionToolbar(entry, body, async (raw) => {
    try {
      const next = parseGeoInput(raw);
      await client().updateKey(entry.key, next, "geo");
      showToast("Geospatial locations updated");
      await refreshKeys(true);
    } catch (err) {
      showToast(`Invalid Geo JSON: ${err.message}`, "err");
    }
  });
  if (handledAsText) return;

  const card = document.createElement("div");
  card.className = "data-card";
  const table = document.createElement("table");
  table.className = "data-table";
  table.innerHTML = `<thead><tr><th>Member</th><th>Longitude</th><th>Latitude</th><th class="align-right" style="width:70px">Action</th></tr></thead>`;
  const tbody = document.createElement("tbody");

  rows.forEach((item, idx) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td class="mono">${escapeHtml(item.member)}</td>
      <td class="mono">${Number(item.lng).toFixed(6)}</td>
      <td class="mono">${Number(item.lat).toFixed(6)}</td>
    `;
    const tdAct = document.createElement("td");
    tdAct.className = "align-right";
    const delBtn = document.createElement("button");
    delBtn.className = "btn btn-danger-ghost btn-sm";
    delBtn.textContent = "Del";
    delBtn.onclick = async () => {
      rows.splice(idx, 1);
      await client().updateKey(entry.key, rows, "geo");
      showToast(`Removed "${item.member}"`);
      refreshKeys(true);
    };
    tdAct.appendChild(delBtn);
    tr.appendChild(tdAct);
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);

  const addBar = document.createElement("form");
  addBar.className = "inline-add-bar";
  addBar.innerHTML = `
    <input class="input mono" name="lng" type="number" step="any" placeholder="Lng (90.4125)" required style="width:120px" />
    <input class="input mono" name="lat" type="number" step="any" placeholder="Lat (23.8103)" required style="width:120px" />
    <input class="input mono" name="member" placeholder="Location name" required style="flex:1" />
    <button class="btn btn-primary btn-sm" type="submit">GEOADD</button>
  `;
  addBar.onsubmit = async (e) => {
    e.preventDefault();
    const lng = Number(addBar.lng.value);
    const lat = Number(addBar.lat.value);
    const member = addBar.member.value.trim();
    if (Number.isNaN(lng) || Number.isNaN(lat) || !member) return;
    const idx = rows.findIndex((r) => r.member === member);
    if (idx >= 0) rows[idx] = { member, lng, lat };
    else rows.push({ member, lng, lat });
    await client().updateKey(entry.key, rows, "geo");
    showToast(`Added "${member}"`);
    refreshKeys(true);
  };

  card.append(table, addBar);
  body.appendChild(card);
}

function renderHllEditor(entry, body) {
  const count = Number(entry.value?.count ?? 0);
  const banner = document.createElement("div");
  banner.className = "metric-banner";
  banner.innerHTML = `
    <div>
      <div class="field-label">Estimated unique elements (PFCOUNT)</div>
      <div class="metric-banner-num mono">${count.toLocaleString()}</div>
    </div>
    <span class="meta-text mono">HyperLogLog (~12 KB max)</span>
  `;

  const card = document.createElement("div");
  card.className = "data-card";
  const addBar = document.createElement("form");
  addBar.className = "inline-add-bar";
  addBar.innerHTML = `
    <input class="input mono" name="items" placeholder="Elements separated by comma (e.g. user:10, user:11)" required style="flex:1" />
    <button class="btn btn-primary btn-sm" type="submit">PFADD</button>
  `;
  addBar.onsubmit = async (e) => {
    e.preventDefault();
    const items = addBar.items.value.split(",").map((s) => s.trim()).filter(Boolean);
    if (!items.length) return;
    const res = await client().typeAction("pfadd", entry.key, items);
    showToast(`PFCOUNT is now ${res.count}`);
    refreshKeys(true);
  };
  card.appendChild(addBar);
  body.append(banner, card);
}

function renderBitmapEditor(entry, body) {
  const bits = Array.isArray(entry.value?.bits) ? entry.value.bits : Array(64).fill(0);
  const bitCount = Number(entry.value?.bitCount ?? bits.filter(Boolean).length);

  const banner = document.createElement("div");
  banner.className = "metric-banner";
  banner.innerHTML = `
    <div>
      <div class="field-label">Active bits (BITCOUNT)</div>
      <div class="metric-banner-num mono">${bitCount}</div>
    </div>
    <span class="meta-text mono">${entry.value?.byteLength ?? Math.ceil(bits.length / 8)} bytes (${bits.length} bits shown)</span>
  `;

  const card = document.createElement("div");
  card.className = "data-card";
  const grid = document.createElement("div");
  grid.className = "bitmap-grid";
  bits.forEach((b, offset) => {
    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = `bit-cell ${b ? "on" : ""}`;
    cell.title = `Offset ${offset} (click to toggle)`;
    cell.textContent = String(b ? 1 : 0);
    cell.onclick = async () => {
      const nextBit = b ? 0 : 1;
      await client().typeAction("setbit", entry.key, { offset, bit: nextBit });
      showToast(`SETBIT ${offset} ${nextBit}`);
      refreshKeys(true);
    };
    grid.appendChild(cell);
  });

  const addBar = document.createElement("form");
  addBar.className = "inline-add-bar";
  addBar.innerHTML = `
    <input class="input mono" name="offset" type="number" min="0" placeholder="Bit offset" required style="width:120px" />
    <select class="input mono" name="bit" style="width:90px">
      <option value="1">1</option>
      <option value="0">0</option>
    </select>
    <button class="btn btn-primary btn-sm" type="submit">SETBIT</button>
  `;
  addBar.onsubmit = async (e) => {
    e.preventDefault();
    const offset = Number(addBar.offset.value);
    const bit = Number(addBar.bit.value);
    await client().typeAction("setbit", entry.key, { offset, bit });
    showToast(`SETBIT ${offset} ${bit}`);
    refreshKeys(true);
  };

  card.append(grid, addBar);
  body.append(banner, card);
}

function renderBloomEditor(entry, body) {
  const info = entry.value || {};
  const card = document.createElement("div");
  card.className = "data-card";

  const table = document.createElement("table");
  table.className = "data-table";
  table.innerHTML = `<thead><tr><th>Property</th><th>Value</th></tr></thead>`;
  const tbody = document.createElement("tbody");
  for (const [k, v] of Object.entries(info)) {
    if (k.startsWith("_")) continue;
    const tr = document.createElement("tr");
    tr.innerHTML = `<td class="mono">${escapeHtml(k)}</td><td class="mono">${escapeHtml(v)}</td>`;
    tbody.appendChild(tr);
  }
  table.appendChild(tbody);

  const actionBar = document.createElement("form");
  actionBar.className = "inline-add-bar";
  actionBar.innerHTML = `
    <input class="input mono" name="item" placeholder="Item to add or check (BF.ADD / BF.EXISTS)" required style="flex:1" />
    <button class="btn btn-secondary btn-sm" type="button" data-bf="exists">BF.EXISTS</button>
    <button class="btn btn-primary btn-sm" type="submit">BF.ADD</button>
  `;
  actionBar.querySelector('[data-bf="exists"]').onclick = async () => {
    const item = actionBar.item.value.trim();
    if (!item) return;
    const res = await client().typeAction("bfexists", entry.key, { item });
    showToast(res.exists ? `"${item}" may exist (1)` : `"${item}" definitely not in filter (0)`, res.exists ? "ok" : "err");
  };
  actionBar.onsubmit = async (e) => {
    e.preventDefault();
    const item = actionBar.item.value.trim();
    if (!item) return;
    await client().typeAction("bfadd", entry.key, { item });
    showToast(`BF.ADD "${item}"`);
    refreshKeys(true);
  };

  card.append(table, actionBar);
  body.appendChild(card);
}

function renderStreamEditor(entry, body) {
  const entries = Array.isArray(entry.value) ? [...entry.value] : [];
  const listEl = document.createElement("div");
  listEl.className = "stream-list";

  [...entries].reverse().forEach((item) => {
    const card = document.createElement("div");
    card.className = "stream-entry";
    const fieldsHtml = Object.entries(item.fields || {})
      .map(
        ([k, v]) => `
        <div class="stream-field-box">
          <span class="stream-field-k mono">${escapeHtml(k)}</span>
          <span class="stream-field-v mono">${escapeHtml(v)}</span>
        </div>`
      )
      .join("");

    card.innerHTML = `
      <div class="stream-entry-head">
        <span class="stream-id mono">${escapeHtml(item.id)}</span>
        <span class="meta-text mono">${Object.keys(item.fields || {}).length} fields</span>
      </div>
      <div class="stream-fields">${fieldsHtml}</div>
    `;
    listEl.appendChild(card);
  });

  const addCard = document.createElement("div");
  addCard.className = "data-card";
  const addBar = document.createElement("form");
  addBar.className = "inline-add-bar";
  addBar.innerHTML = `
    <input class="input mono" name="json" placeholder='{"event":"order.shipped","orderId":"ORD-9841"}' required style="flex:1" />
    <button class="btn btn-primary btn-sm" type="submit">XADD *</button>
  `;
  addBar.onsubmit = async (e) => {
    e.preventDefault();
    try {
      const fields = JSON.parse(addBar.json.value);
      entries.push({ id: `${Date.now()}-0`, fields });
      await client().updateKey(entry.key, entries);
      showToast("Appended stream entry");
      refreshKeys(true);
    } catch {
      showToast("Provide a valid JSON object of fields", "err");
    }
  };
  addCard.appendChild(addBar);

  body.append(addCard, listEl);
}

/* ==========================================================================
   CLI Console (Inline Terminal Style)
   ========================================================================== */
function appendCliOutput(command, resultText, statusClass = "") {
  const terminal = $("cli-output");
  const history = $("cli-history");
  const entry = document.createElement("div");
  entry.className = "cli-entry";
  const promptText = getCliPrompt();
  entry.innerHTML = `
    <div class="cli-cmd-line"><span class="cli-cmd-prompt">${escapeHtml(promptText)}</span>${escapeHtml(command)}</div>
    ${resultText !== "" ? `<pre class="cli-res ${statusClass}">${escapeHtml(resultText)}</pre>` : ""}
  `;
  history.appendChild(entry);
  terminal.scrollTop = terminal.scrollHeight;
}

async function executeCliCommand(cmdText) {
  const trimmed = cmdText.trim();
  if (!trimmed) return;
  state.cliHistory.unshift(trimmed);
  state.cliHistoryIdx = -1;

  const upper = trimmed.toUpperCase();
  if (upper === "CLEAR" || upper === "CLS") {
    $("cli-history").innerHTML = "";
    return;
  }

  try {
    const res = await client().runCommand(trimmed, (ch, msg) => pushPubSubMessage(ch, msg));
    appendCliOutput(trimmed, res.output, res.ok ? (res.output === "OK" || res.output === "PONG" ? "ok" : "") : "err");
    await refreshKeys(true);
  } catch (err) {
    appendCliOutput(trimmed, err.message, "err");
  }
}

/* ==========================================================================
   Telemetry & Memory Chart
   ========================================================================== */
function updateTelemetryStats() {
  const totalBytes = state.keys.reduce((acc, k) => acc + k.size, 0);
  $("stat-mem").textContent = formatBytes(totalBytes);
  $("stat-keys-total").textContent = `${state.keys.length} keys in db${client().activeDb}`;

  // Type breakdown
  const byType = {};
  for (const k of state.keys) {
    byType[k.type] = (byType[k.type] || 0) + k.size;
  }

  const colors = {
    string: "var(--info)",
    json: "var(--purple)",
    rejson: "var(--purple)",
    hash: "var(--ok)",
    list: "var(--warn)",
    set: "var(--teal)",
    geo: "var(--teal)",
    zset: "var(--accent)",
    bloom: "var(--accent)",
    stream: "var(--text-secondary)",
    hll: "var(--text-muted)",
    bitmap: "var(--info)"
  };

  const stackedBar = $("type-stacked-bar");
  const listEl = $("type-breakdown-list");
  stackedBar.innerHTML = "";
  listEl.innerHTML = "";

  const sortedTypes = Object.entries(byType).sort((a, b) => b[1] - a[1]);
  for (const [type, bytes] of sortedTypes) {
    const pct = totalBytes > 0 ? ((bytes / totalBytes) * 100).toFixed(1) : 0;
    const seg = document.createElement("div");
    seg.className = "stacked-seg";
    seg.style.width = `${pct}%`;
    seg.style.background = colors[type] || "var(--text-muted)";
    seg.title = `${type}: ${formatBytes(bytes)} (${pct}%)`;
    stackedBar.appendChild(seg);

    const row = document.createElement("div");
    row.className = "breakdown-row";
    row.innerHTML = `
      <span class="breakdown-left">
        <span class="breakdown-dot" style="background:${colors[type] || "var(--text-muted)"}"></span>
        <span class="mono">${type.toUpperCase()}</span>
      </span>
      <span class="mono" style="color:var(--text-secondary)">${formatBytes(bytes)} (${pct}%)</span>
    `;
    listEl.appendChild(row);
  }

  // Largest keys table
  const tbody = $("top-keys-tbody");
  tbody.innerHTML = "";
  [...state.keys]
    .sort((a, b) => b.size - a.size)
    .slice(0, 6)
    .forEach((k) => {
      const tr = document.createElement("tr");
      tr.style.cursor = "pointer";
      tr.innerHTML = `
        <td class="mono">${escapeHtml(k.key)}</td>
        <td><span class="type-tag t-${k.type}">${k.type}</span></td>
        <td class="mono">${k.ttl >= 0 ? formatTtl(k.ttl) : "—"}</td>
        <td class="align-right mono">${formatBytes(k.size)}</td>
      `;
      tr.onclick = () => selectKey(k.key, true);
      tbody.appendChild(tr);
    });
}

function formatUptime(sec) {
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

function drawTelemetryChart() {
  const canvas = $("ops-chart");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(300, rect.width || 640);
  const h = 220;

  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.scale(dpr, dpr);

  const styles = getComputedStyle(document.documentElement);
  const gridColor = styles.getPropertyValue("--border").trim();
  const mutedColor = styles.getPropertyValue("--text-muted").trim();
  const accentColor = styles.getPropertyValue("--accent").trim();
  const infoColor = styles.getPropertyValue("--info").trim();

  ctx.clearRect(0, 0, w, h);

  const pad = { top: 14, right: 16, bottom: 26, left: 46 };
  const cw = w - pad.left - pad.right;
  const ch = h - pad.top - pad.bottom;

  const pts = state.telemetrySeries;
  const peakOps = Math.max(10, ...pts.map((p) => p.ops));
  const maxOps = Math.ceil((peakOps * 1.25) / 10) * 10;
  const peakRtt = Math.max(5, ...pts.map((p) => p.p95));
  const maxRtt = Math.ceil(peakRtt * 1.25);

  // Grid lines
  ctx.strokeStyle = gridColor;
  ctx.lineWidth = 1;
  ctx.fillStyle = mutedColor;
  ctx.font = "11px JetBrains Mono, monospace";

  for (let i = 0; i <= 4; i++) {
    const y = pad.top + (ch / 4) * i;
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(w - pad.right, y);
    ctx.stroke();

    const label = Math.round(maxOps - (maxOps / 4) * i);
    ctx.fillText(String(label), 6, y + 4);
  }

  const stepX = cw / Math.max(1, pts.length - 1);

  // Ops line
  ctx.beginPath();
  pts.forEach((p, idx) => {
    const x = pad.left + idx * stepX;
    const y = pad.top + ch - Math.min(1, p.ops / maxOps) * ch;
    if (idx === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Subtle fill under ops line
  ctx.lineTo(pad.left + (pts.length - 1) * stepX, pad.top + ch);
  ctx.lineTo(pad.left, pad.top + ch);
  ctx.closePath();
  ctx.fillStyle = "rgba(224, 64, 55, 0.10)";
  ctx.fill();

  // p95 latency line
  ctx.beginPath();
  pts.forEach((p, idx) => {
    const x = pad.left + idx * stepX;
    const y = pad.top + ch - Math.min(1, p.p95 / maxRtt) * ch;
    if (idx === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.strokeStyle = infoColor;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

/* ==========================================================================
   Pub/Sub Monitor
   ========================================================================== */
function renderPubSub() {
  const chList = $("channel-list");
  chList.innerHTML = "";
  state.subscribedChannels.forEach((ch) => {
    const pill = document.createElement("div");
    pill.className = "channel-pill";
    pill.innerHTML = `<span class="mono">${escapeHtml(ch)}</span>`;
    const unsub = document.createElement("button");
    unsub.className = "btn-link mono";
    unsub.textContent = "Unsub";
    unsub.onclick = async () => {
      if (state.mode === "bun" && state.bun) {
        try {
          await state.bun.unsubscribe(ch);
        } catch (err) {
          showToast(err.message, "err");
        }
      }
      state.subscribedChannels.delete(ch);
      renderPubSub();
    };
    pill.appendChild(unsub);
    chList.appendChild(pill);
  });

  const feed = $("pubsub-feed");
  feed.innerHTML = "";
  $("pubsub-msg-count").textContent = `${state.pubsubMessages.length} messages`;
  state.pubsubMessages.forEach((m) => {
    const item = document.createElement("div");
    item.className = "pubsub-msg";
    item.innerHTML = `
      <div class="pubsub-msg-head">
        <span class="pubsub-msg-ch mono">${escapeHtml(m.channel)}</span>
        <span class="pubsub-msg-time mono">${escapeHtml(m.time)}</span>
      </div>
      <pre class="pubsub-msg-body">${escapeHtml(m.payload)}</pre>
    `;
    feed.appendChild(item);
  });
}

function pushPubSubMessage(channel, payload, timeOverride) {
  if (!state.subscribedChannels.has(channel)) return;
  const time = timeOverride || new Date().toTimeString().slice(0, 8);
  state.pubsubMessages.unshift({ channel, payload, time });
  if (state.pubsubMessages.length > 80) state.pubsubMessages.pop();
  renderPubSub();
}

async function syncBunSubscriptions() {
  if (state.mode !== "bun" || !state.bun) return;
  for (const ch of state.subscribedChannels) {
    try {
      await state.bun.subscribe(ch);
    } catch {
      // ignore if disconnected
    }
  }
}

/* ==========================================================================
   View Switching, Modals & Command Palette
   ========================================================================== */
function switchView(viewName) {
  document.querySelectorAll(".rail-btn[data-view]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.view === viewName);
  });
  document.querySelectorAll(".view").forEach((v) => {
    v.classList.toggle("active", v.id === `view-${viewName}`);
  });
  if (viewName === "telemetry") {
    updateTelemetryStats();
    requestAnimationFrame(drawTelemetryChart);
  } else if (viewName === "cli") {
    $("cli-input").focus();
  } else if (viewName === "pubsub") {
    renderPubSub();
  }
}

function openModal(id) {
  $(id).classList.remove("hidden");
}
function closeModal(id) {
  $(id).classList.add("hidden");
}

function renderPaletteResults(query = "") {
  const q = query.trim().toLowerCase();
  const resultsEl = $("palette-results");
  resultsEl.innerHTML = "";

  const actions = [
    { label: "Action: Open CLI Console", meta: "view", run: () => switchView("cli") },
    { label: "Action: Open Telemetry & Memory", meta: "view", run: () => switchView("telemetry") },
    { label: "Action: Open Pub/Sub Monitor", meta: "view", run: () => switchView("pubsub") },
    { label: "Action: Create New Key", meta: "create", run: () => openModal("modal-new-key") },
    { label: "Action: Toggle Light / Dark Theme", meta: "theme", run: () => toggleTheme() }
  ];

  const keyItems = state.keys
    .filter((k) => !q || k.key.toLowerCase().includes(q))
    .slice(0, 12)
    .map((k) => ({
      label: k.key,
      meta: k.type.toUpperCase(),
      run: () => selectKey(k.key, true)
    }));

  const matchedActions = actions.filter((a) => !q || a.label.toLowerCase().includes(q));
  const combined = [...keyItems, ...matchedActions];

  combined.forEach((item, idx) => {
    const row = document.createElement("div");
    row.className = `palette-item ${idx === 0 ? "active" : ""}`;
    row.innerHTML = `<span class="mono">${escapeHtml(item.label)}</span><span class="meta-text mono">${item.meta}</span>`;
    row.onclick = () => {
      closeModal("modal-palette");
      item.run();
    };
    resultsEl.appendChild(row);
  });
}

/* ==========================================================================
   Event Wiring & Initialization
   ========================================================================== */
function initEvents() {
  // Navigation rail
  document.querySelectorAll(".rail-btn[data-view]").forEach((btn) => {
    btn.onclick = () => switchView(btn.dataset.view);
  });

  $("toggle-sidebar-btn").onclick = () => {
    $("key-sidebar").classList.toggle("collapsed");
  };

  // Resizable sidebar
  const resizer = $("sidebar-resizer");
  const sidebar = $("key-sidebar");
  let dragging = false;
  resizer.addEventListener("mousedown", () => {
    dragging = true;
    resizer.classList.add("dragging");
    document.body.style.cursor = "col-resize";
  });
  window.addEventListener("mousemove", (e) => {
    if (!dragging) return;
    const width = Math.min(520, Math.max(220, e.clientX - 48));
    sidebar.style.width = `${width}px`;
  });
  window.addEventListener("mouseup", () => {
    if (!dragging) return;
    dragging = false;
    resizer.classList.remove("dragging");
    document.body.style.cursor = "";
  });

  // Top bar controls
  $("theme-toggle-btn").onclick = toggleTheme;
  $("db-trigger-btn").onclick = (e) => {
    e.stopPropagation();
    const pop = $("db-popover");
    const isHidden = pop.classList.toggle("hidden");
    $("db-trigger-btn").setAttribute("aria-expanded", String(!isHidden));
    if (!isHidden) loadDatabaseList();
  };
  $("db-add-btn").onclick = () => {
    state.sandboxDbCount = Math.min(32, state.sandboxDbCount + 1);
    const nextIdx = state.sandboxDbCount - 1;
    selectDatabase(nextIdx);
    showToast(`Added DB ${nextIdx}`);
  };
  document.addEventListener("click", (e) => {
    if (!$("db-picker").contains(e.target)) {
      $("db-popover").classList.add("hidden");
      $("db-trigger-btn").setAttribute("aria-expanded", "false");
    }
  });

  // Sidebar filter & mode
  const filterInput = $("key-filter-input");
  filterInput.oninput = () => {
    state.filterPattern = filterInput.value;
    $("clear-filter-btn").classList.toggle("hidden", !filterInput.value);
    renderKeyList();
  };
  filterInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && state.mode === "bun") {
      e.preventDefault();
      refreshKeys(true);
    }
  });
  $("clear-filter-btn").onclick = () => {
    filterInput.value = "";
    state.filterPattern = "";
    $("clear-filter-btn").classList.add("hidden");
    if (state.mode === "bun") refreshKeys(true);
    else renderKeyList();
  };

  document.querySelectorAll("#type-filter-chips .chip").forEach((chip) => {
    chip.onclick = () => {
      document.querySelectorAll("#type-filter-chips .chip").forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      state.filterType = chip.dataset.type;
      renderKeyList();
    };
  });

  $("view-mode-btn").onclick = () => {
    state.treeMode = !state.treeMode;
    renderKeyList();
  };

  // Bulk select & delete
  $("bulk-select-all").onchange = (e) => {
    const visible = filteredKeys();
    if (e.target.checked) {
      visible.forEach((k) => state.checkedKeys.add(k.key));
    } else {
      visible.forEach((k) => state.checkedKeys.delete(k.key));
    }
    $("bulk-confirm-group").classList.add("hidden");
    renderKeyList();
  };
  $("bulk-delete-btn").onclick = () => {
    if (state.checkedKeys.size === 0) return;
    $("bulk-delete-btn").classList.add("hidden");
    $("bulk-confirm-group").classList.remove("hidden");
    $("bulk-confirm-btn").textContent = `${I18N[state.lang].confirmDelete} (${state.checkedKeys.size})`;
  };
  $("bulk-cancel-btn").onclick = () => {
    $("bulk-confirm-group").classList.add("hidden");
    updateBulkBar();
  };
  $("bulk-confirm-btn").onclick = async () => {
    const toDelete = [...state.checkedKeys];
    if (toDelete.length === 0) return;
    try {
      const res = await client().deleteKeys(toDelete);
      state.checkedKeys.clear();
      $("bulk-confirm-group").classList.add("hidden");
      if (state.selectedKey && toDelete.includes(state.selectedKey)) {
        state.selectedKey = null;
        state.selectedEntry = null;
        renderInspector();
      }
      await refreshKeys(false);
      showToast(`Deleted ${res.deleted ?? toDelete.length} keys`);
    } catch (err) {
      showToast(err.message, "err");
    }
  };
  $("refresh-keys-btn").onclick = () => refreshKeys(true);
  $("reset-demo-btn").onclick = () => {
    if (state.mode !== "sandbox") {
      showToast("Reset sample data is only available in Sandbox mode", "err");
      return;
    }
    state.sandbox.reset();
    state.selectedKey = null;
    state.selectedEntry = null;
    refreshKeys(false);
    renderInspector();
    showToast("Sample dataset restored");
  };

  // Inspector actions
  $("empty-open-cli-btn").onclick = () => switchView("cli");
  $("copy-key-btn").onclick = async () => {
    if (!state.selectedKey) return;
    await navigator.clipboard?.writeText(state.selectedKey);
    showToast("Key name copied");
  };
  $("copy-cmd-btn").onclick = async () => {
    await navigator.clipboard?.writeText($("cmd-preview-text").textContent);
    showToast("CLI command copied");
  };
  $("refresh-key-btn").onclick = () => state.selectedKey && selectKey(state.selectedKey, false);

  $("delete-key-btn").onclick = async () => {
    if (!state.selectedKey) return;
    const key = state.selectedKey;
    await client().deleteKey(key);
    state.selectedKey = null;
    state.selectedEntry = null;
    showToast(`Deleted "${key}"`);
    await refreshKeys(false);
    renderInspector();
  };

  $("rename-key-btn").onclick = async () => {
    if (!state.selectedKey) return;
    const next = prompt("Enter new key name:", state.selectedKey);
    if (!next || next === state.selectedKey) return;
    try {
      await client().renameKey(state.selectedKey, next.trim());
      state.selectedKey = next.trim();
      showToast(`Renamed to "${state.selectedKey}"`);
      await refreshKeys(true);
    } catch (err) {
      showToast(err.message, "err");
    }
  };

  // TTL popover
  $("insp-ttl-btn").onclick = () => {
    if (!state.selectedEntry) return;
    $("ttl-input").value = state.selectedEntry.ttl >= 0 ? state.selectedEntry.ttl : "";
    $("ttl-popover").classList.toggle("hidden");
  };
  $("ttl-cancel-btn").onclick = () => $("ttl-popover").classList.add("hidden");
  $("ttl-save-btn").onclick = async () => {
    const sec = Number($("ttl-input").value);
    if (Number.isNaN(sec)) return;
    await client().setTtl(state.selectedKey, sec);
    $("ttl-popover").classList.add("hidden");
    showToast(sec < 0 ? "Key persisted (TTL removed)" : `TTL set to ${sec}s`);
    await refreshKeys(true);
  };
  $("ttl-persist-btn").onclick = async () => {
    await client().setTtl(state.selectedKey, -1);
    $("ttl-popover").classList.add("hidden");
    showToast("Key persisted");
    await refreshKeys(true);
  };

  // New key modal (custom theme-matched dropdown + visual list/hash/zset/geo/hll/bitmap/bloom builder)
  const BUILDER_TYPES = new Set(["hash", "list", "set", "zset", "geo", "hll", "bitmap", "bloom"]);
  let nkInputMode = "builder"; // 'builder' | 'text'
  let nkHashRows = [
    { field: "name", value: "Alice" },
    { field: "role", value: "admin" }
  ];
  let nkListItems = ["task-1", "task-2", "task-3"];
  let nkZSetRows = [
    { score: "100", member: "node-a" },
    { score: "250", member: "node-b" }
  ];
  let nkGeoRows = [
    { lng: "90.4125", lat: "23.8103", member: "dhaka" },
    { lng: "91.7832", lat: "22.3569", member: "chattogram" }
  ];
  let nkBitmapOffsets = ["0", "3", "7"];

  function setNkType(type, label) {
    $("nk-type").value = type;
    const tag = $("nk-type-tag");
    tag.className = `type-tag t-${type}`;
    tag.textContent = type;
    $("nk-type-label").textContent = label;
    document.querySelectorAll("#nk-type-menu .custom-select-opt").forEach((opt) => {
      opt.classList.toggle("active", opt.dataset.value === type);
    });
    updateNewKeyHint();
  }

  $("nk-type-btn").onclick = (e) => {
    e.stopPropagation();
    const menu = $("nk-type-menu");
    const isHidden = menu.classList.toggle("hidden");
    $("nk-type-btn").setAttribute("aria-expanded", String(!isHidden));
  };
  document.querySelectorAll("#nk-type-menu .custom-select-opt").forEach((opt) => {
    opt.onclick = () => {
      setNkType(opt.dataset.value, opt.dataset.label);
      $("nk-type-menu").classList.add("hidden");
      $("nk-type-btn").setAttribute("aria-expanded", "false");
    };
  });
  document.addEventListener("click", (e) => {
    if (!$("nk-type-picker").contains(e.target)) {
      $("nk-type-menu").classList.add("hidden");
      $("nk-type-btn").setAttribute("aria-expanded", "false");
    }
  });

  function syncBuilderToTextarea(type) {
    if (type === "hash") {
      const obj = {};
      for (const r of nkHashRows) {
        if (r.field.trim()) obj[r.field.trim()] = r.value;
      }
      $("nk-value").value = JSON.stringify(obj, null, 2);
    } else if (type === "zset") {
      const arr = nkZSetRows
        .filter((r) => r.member.trim())
        .map((r) => ({ member: r.member.trim(), score: Number(r.score) || 0 }));
      $("nk-value").value = JSON.stringify(arr, null, 2);
    } else if (type === "geo") {
      const arr = nkGeoRows
        .filter((r) => r.member.trim())
        .map((r) => ({ member: r.member.trim(), lng: Number(r.lng) || 0, lat: Number(r.lat) || 0 }));
      $("nk-value").value = JSON.stringify(arr, null, 2);
    } else if (type === "bitmap") {
      const offsets = nkBitmapOffsets
        .map((s) => Number(s))
        .filter((n) => !Number.isNaN(n) && n >= 0);
      $("nk-value").value = JSON.stringify([...new Set(offsets)]);
    } else if (type === "list" || type === "set" || type === "hll" || type === "bloom") {
      const items = nkListItems.map((s) => s.trim()).filter(Boolean);
      const unique = type === "set" || type === "hll" || type === "bloom";
      $("nk-value").value = JSON.stringify(unique ? [...new Set(items)] : items);
    }
  }

  function syncTextareaToBuilder(type) {
    try {
      if (type === "hash") {
        const obj = parseHashInput($("nk-value").value);
        const entries = Object.entries(obj).map(([field, value]) => ({ field, value }));
        nkHashRows = entries.length > 0 ? entries : [{ field: "", value: "" }];
      } else if (type === "zset") {
        const arr = parseZSetInput($("nk-value").value).map((r) => ({ score: String(r.score), member: r.member }));
        nkZSetRows = arr.length > 0 ? arr : [{ score: "0", member: "" }];
      } else if (type === "geo") {
        const arr = parseGeoInput($("nk-value").value).map((r) => ({ lng: String(r.lng), lat: String(r.lat), member: r.member }));
        nkGeoRows = arr.length > 0 ? arr : [{ lng: "0", lat: "0", member: "" }];
      } else if (type === "bitmap") {
        const arr = parseBitmapInput($("nk-value").value).map(String);
        nkBitmapOffsets = arr.length > 0 ? arr : ["0"];
      } else if (type === "list" || type === "set" || type === "hll" || type === "bloom") {
        const unique = type === "set" || type === "hll" || type === "bloom";
        const arr = parseListOrSetInput($("nk-value").value, unique);
        nkListItems = arr.length > 0 ? arr : [""];
      }
    } catch {
      // keep existing builder rows if text is mid-edit
    }
  }

  function makeDelBtn(onClick) {
    const delBtn = document.createElement("button");
    delBtn.className = "btn-icon-sm";
    delBtn.type = "button";
    delBtn.title = "Remove";
    delBtn.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>`;
    delBtn.onclick = onClick;
    return delBtn;
  }

  function renderNkBuilder() {
    const type = $("nk-type").value;
    const rowsEl = $("nk-builder-rows");
    rowsEl.innerHTML = "";

    if (type === "hash") {
      nkHashRows.forEach((row, idx) => {
        const line = document.createElement("div");
        line.className = "builder-row";

        const fIn = document.createElement("input");
        fIn.className = "input mono";
        fIn.placeholder = "Field";
        fIn.value = row.field;
        fIn.style.flex = "0.85";
        fIn.oninput = () => { nkHashRows[idx].field = fIn.value; };

        const vIn = document.createElement("input");
        vIn.className = "input mono";
        vIn.placeholder = "Value";
        vIn.value = row.value;
        vIn.style.flex = "1.15";
        vIn.oninput = () => { nkHashRows[idx].value = vIn.value; };

        line.append(
          fIn,
          vIn,
          makeDelBtn(() => {
            if (nkHashRows.length > 1) nkHashRows.splice(idx, 1);
            else nkHashRows[0] = { field: "", value: "" };
            renderNkBuilder();
          })
        );
        rowsEl.appendChild(line);
      });
    } else if (type === "zset") {
      nkZSetRows.forEach((row, idx) => {
        const line = document.createElement("div");
        line.className = "builder-row";

        const sIn = document.createElement("input");
        sIn.className = "input mono";
        sIn.type = "number";
        sIn.step = "any";
        sIn.placeholder = "Score";
        sIn.value = row.score;
        sIn.style.width = "100px";
        sIn.oninput = () => { nkZSetRows[idx].score = sIn.value; };

        const mIn = document.createElement("input");
        mIn.className = "input mono";
        mIn.placeholder = "Member";
        mIn.value = row.member;
        mIn.style.flex = "1";
        mIn.oninput = () => { nkZSetRows[idx].member = mIn.value; };
        mIn.addEventListener("keydown", (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            nkZSetRows.push({ score: "0", member: "" });
            renderNkBuilder();
            rowsEl.lastElementChild?.querySelector("input")?.focus();
          }
        });

        line.append(
          sIn,
          mIn,
          makeDelBtn(() => {
            if (nkZSetRows.length > 1) nkZSetRows.splice(idx, 1);
            else nkZSetRows[0] = { score: "0", member: "" };
            renderNkBuilder();
          })
        );
        rowsEl.appendChild(line);
      });
    } else if (type === "geo") {
      nkGeoRows.forEach((row, idx) => {
        const line = document.createElement("div");
        line.className = "builder-row";

        const lngIn = document.createElement("input");
        lngIn.className = "input mono";
        lngIn.type = "number";
        lngIn.step = "any";
        lngIn.placeholder = "Lng";
        lngIn.value = row.lng;
        lngIn.style.width = "95px";
        lngIn.oninput = () => { nkGeoRows[idx].lng = lngIn.value; };

        const latIn = document.createElement("input");
        latIn.className = "input mono";
        latIn.type = "number";
        latIn.step = "any";
        latIn.placeholder = "Lat";
        latIn.value = row.lat;
        latIn.style.width = "95px";
        latIn.oninput = () => { nkGeoRows[idx].lat = latIn.value; };

        const mIn = document.createElement("input");
        mIn.className = "input mono";
        mIn.placeholder = "Location";
        mIn.value = row.member;
        mIn.style.flex = "1";
        mIn.oninput = () => { nkGeoRows[idx].member = mIn.value; };

        line.append(
          lngIn,
          latIn,
          mIn,
          makeDelBtn(() => {
            if (nkGeoRows.length > 1) nkGeoRows.splice(idx, 1);
            else nkGeoRows[0] = { lng: "", lat: "", member: "" };
            renderNkBuilder();
          })
        );
        rowsEl.appendChild(line);
      });
    } else if (type === "bitmap") {
      nkBitmapOffsets.forEach((offset, idx) => {
        const line = document.createElement("div");
        line.className = "builder-row";

        const idxEl = document.createElement("span");
        idxEl.className = "builder-idx mono";
        idxEl.textContent = "bit";

        const oIn = document.createElement("input");
        oIn.className = "input mono";
        oIn.type = "number";
        oIn.min = "0";
        oIn.placeholder = "Offset to set to 1 (e.g. 7)";
        oIn.value = offset;
        oIn.style.flex = "1";
        oIn.oninput = () => { nkBitmapOffsets[idx] = oIn.value; };

        line.append(
          idxEl,
          oIn,
          makeDelBtn(() => {
            if (nkBitmapOffsets.length > 1) nkBitmapOffsets.splice(idx, 1);
            else nkBitmapOffsets[0] = "0";
            renderNkBuilder();
          })
        );
        rowsEl.appendChild(line);
      });
    } else {
      nkListItems.forEach((val, idx) => {
        const line = document.createElement("div");
        line.className = "builder-row";

        const idxEl = document.createElement("span");
        idxEl.className = "builder-idx mono";
        idxEl.textContent = type === "list" ? `#${idx}` : "•";

        const vIn = document.createElement("input");
        vIn.className = "input mono";
        vIn.placeholder = type === "list" ? `Item #${idx}` : "Element";
        vIn.value = val;
        vIn.style.flex = "1";
        vIn.oninput = () => { nkListItems[idx] = vIn.value; };
        vIn.addEventListener("keydown", (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            nkListItems.push("");
            renderNkBuilder();
            rowsEl.lastElementChild?.querySelector("input")?.focus();
          }
        });

        line.append(
          idxEl,
          vIn,
          makeDelBtn(() => {
            if (nkListItems.length > 1) nkListItems.splice(idx, 1);
            else nkListItems[0] = "";
            renderNkBuilder();
          })
        );
        rowsEl.appendChild(line);
      });
    }
  }

  function applyNkModeVisibility() {
    const type = $("nk-type").value;
    const supportsBuilder = BUILDER_TYPES.has(type);
    $("nk-mode-tabs").classList.toggle("hidden", !supportsBuilder);

    const showBuilder = supportsBuilder && nkInputMode === "builder";
    $("nk-builder-box").classList.toggle("hidden", !showBuilder);
    $("nk-text-box").classList.toggle("hidden", showBuilder);

    document.querySelectorAll("#nk-mode-tabs .seg-tab").forEach((tab) => {
      tab.classList.toggle("active", tab.dataset.nkMode === nkInputMode);
    });
    if (showBuilder) renderNkBuilder();
  }

  document.querySelectorAll("#nk-mode-tabs .seg-tab").forEach((tab) => {
    tab.onclick = () => {
      const nextMode = tab.dataset.nkMode;
      const type = $("nk-type").value;
      if (nextMode === nkInputMode) return;
      if (nextMode === "text") syncBuilderToTextarea(type);
      else syncTextareaToBuilder(type);
      nkInputMode = nextMode;
      applyNkModeVisibility();
    };
  });

  $("nk-builder-add-btn").onclick = () => {
    const type = $("nk-type").value;
    if (type === "hash") nkHashRows.push({ field: "", value: "" });
    else if (type === "zset") nkZSetRows.push({ score: "0", member: "" });
    else if (type === "geo") nkGeoRows.push({ lng: "0", lat: "0", member: "" });
    else if (type === "bitmap") nkBitmapOffsets.push("0");
    else nkListItems.push("");
    renderNkBuilder();
    $("nk-builder-rows").lastElementChild?.querySelector("input")?.focus();
  };

  const openNewKey = () => {
    $("nk-name").value = "";
    $("nk-ttl").value = "";
    setNkType("string", "String");
    openModal("modal-new-key");
    $("nk-name").focus();
  };
  $("new-key-btn").onclick = openNewKey;
  $("empty-new-key-btn").onclick = openNewKey;

  function updateNewKeyHint() {
    const t = $("nk-type").value;
    const hints = {
      string: { hint: "Plain string value", sample: "Hello from Redis & Valkey Viewer" },
      json: { hint: "Valid JSON object or array (stored as String)", sample: '{\n  "status": "active",\n  "count": 12\n}' },
      rejson: { hint: "Native JSON module document (JSON.SET — RedisJSON / Valkey-JSON)", sample: '{\n  "user": "showayeb",\n  "flags": ["beta"]\n}' },
      hash: { hint: "JSON object of field/value pairs, or key: value lines", sample: '{\n  "name": "Alice",\n  "role": "admin"\n}' },
      list: { hint: "JSON array or one item per line", sample: '["task-1", "task-2", "task-3"]' },
      set: { hint: "JSON array or one unique member per line", sample: '["alpha", "beta", "gamma"]' },
      zset: { hint: 'JSON array of {"member","score"} or "score member" lines', sample: '[{"member":"node-a","score":100},{"member":"node-b","score":250}]' },
      geo: { hint: 'JSON array of {"member","lng","lat"}', sample: '[{"member":"dhaka","lng":90.4125,"lat":23.8103}]' },
      hll: { hint: "JSON array or lines of initial HyperLogLog elements (PFADD)", sample: '["user:1", "user:2", "user:3"]' },
      bitmap: { hint: "JSON array or comma-separated bit offsets to set to 1 (SETBIT)", sample: "[0, 3, 7]" },
      bloom: { hint: "JSON array or lines of initial Bloom Filter items (BF.ADD)", sample: '["item-1", "item-2"]' },
      stream: { hint: "JSON object representing first stream entry fields", sample: '{"event":"user.signup","plan":"pro"}' }
    };
    $("nk-hint").textContent = hints[t].hint;
    $("nk-value").value = hints[t].sample;
    if (t === "hash") {
      nkHashRows = [{ field: "name", value: "Alice" }, { field: "role", value: "admin" }];
    } else if (t === "list") {
      nkListItems = ["task-1", "task-2", "task-3"];
    } else if (t === "set" || t === "hll") {
      nkListItems = ["alpha", "beta", "gamma"];
    } else if (t === "bloom") {
      nkListItems = ["item-1", "item-2"];
    } else if (t === "zset") {
      nkZSetRows = [{ score: "100", member: "node-a" }, { score: "250", member: "node-b" }];
    } else if (t === "geo") {
      nkGeoRows = [{ lng: "90.4125", lat: "23.8103", member: "dhaka" }, { lng: "91.7832", lat: "22.3569", member: "chattogram" }];
    } else if (t === "bitmap") {
      nkBitmapOffsets = ["0", "3", "7"];
    }
    applyNkModeVisibility();
  }

  $("new-key-form").onsubmit = async (e) => {
    e.preventDefault();
    const key = $("nk-name").value.trim();
    const type = $("nk-type").value;
    const ttl = $("nk-ttl").value ? Number($("nk-ttl").value) : null;
    if (BUILDER_TYPES.has(type) && nkInputMode === "builder") {
      syncBuilderToTextarea(type);
    }
    const raw = $("nk-value").value;

    try {
      let parsedValue = raw;
      if (type === "json" || type === "rejson") {
        JSON.parse(raw);
      } else if (type === "hash") {
        parsedValue = parseHashInput(raw);
      } else if (type === "list") {
        parsedValue = parseListOrSetInput(raw, false);
      } else if (type === "set" || type === "hll" || type === "bloom") {
        parsedValue = parseListOrSetInput(raw, true);
      } else if (type === "zset") {
        parsedValue = parseZSetInput(raw);
      } else if (type === "geo") {
        parsedValue = parseGeoInput(raw);
      } else if (type === "bitmap") {
        parsedValue = parseBitmapInput(raw);
      } else if (type === "stream") {
        parsedValue = [{ id: `${Date.now()}-0`, fields: JSON.parse(raw) }];
      }

      await client().createKey({ key, type, value: parsedValue, ttl });
      closeModal("modal-new-key");
      showToast(`Created "${key}"`);
      await refreshKeys(false);
      await selectKey(key, true);
    } catch (err) {
      showToast(`Invalid value for ${type}: ${err.message}`, "err");
    }
  };

  $("load-more-keys-btn").onclick = loadMoreKeys;

  // Connection modal & Disconnect / Lock
  async function lockAndDisconnect(silent = false) {
    if (state.bun) await state.bun.disconnect();
    state.bun = null;
    state.mode = "sandbox";
    state.engine = "Sandbox";
    state.engineVersion = "";
    state.readOnly = false;
    state.connLabel = "sandbox://localhost:6379";
    state.checkedKeys.clear();
    state.selectedKey = null;
    state.selectedEntry = null;
    state.nextCursor = "0";
    state.hasMoreKeys = false;
    $("load-more-bar")?.classList.add("hidden");
    $("cfg-redis-url").value = "";
    $("cfg-passcode").value = "";
    $("cli-history").innerHTML = "";
    $("conn-dot").className = "status-dot live";
    $("conn-label").textContent = state.connLabel;
    $("conn-mode-badge").textContent = "Sandbox";
    updateCliPromptEl();
    applyReadOnlyUi();
    await loadDatabaseList();
    await refreshKeys(false);
    renderInspector();
    if (!silent) showToast("Session disconnected and credentials wiped");
  }

  $("disconnect-lock-btn").onclick = () => lockAndDisconnect(false);

  $("open-conn-btn").onclick = async () => {
    $("cfg-bridge-url").value = state.bridgeUrl;
    $("cfg-redis-url").value = "";
    $("cfg-passcode").value = "";
    if (window.location.protocol.startsWith("http")) {
      await loadServerMeta();
    }
    openModal("modal-connection");
  };
  let selectedMode = state.mode;
  function setConnModeUI(mode) {
    selectedMode = mode;
    $("mode-sandbox-btn").classList.toggle("active", mode === "sandbox");
    $("mode-bun-btn").classList.toggle("active", mode === "bun");
    $("bun-config-box").classList.toggle("hidden", mode !== "bun");
  }
  $("mode-sandbox-btn").onclick = () => setConnModeUI("sandbox");
  $("mode-bun-btn").onclick = () => setConnModeUI("bun");

  $("cfg-profile-select").onchange = () => {
    const profileId = $("cfg-profile-select").value;
    $("cfg-uri-wrap").classList.toggle("hidden", Boolean(profileId));
  };

  $("apply-conn-btn").onclick = async () => {
    state.checkedKeys.clear();
    if (selectedMode === "sandbox") {
      await lockAndDisconnect(true);
      closeModal("modal-connection");
      showToast("Switched to Browser Sandbox");
    } else {
      const bridge = $("cfg-bridge-url").value.trim() || window.location.origin;
      const profileId = $("cfg-profile-select")?.value || "";
      const redisUrl = $("cfg-redis-url").value.trim();
      const passcode = $("cfg-passcode").value;
      const readOnly = Boolean($("cfg-read-only").checked);

      const bun = new BunBridgeClient(bridge);
      try {
        const res = await bun.connect({
          redisUrl: profileId ? undefined : redisUrl,
          profileId: profileId || undefined,
          passcode,
          readOnly
        });
        state.bun = bun;
        state.mode = "bun";
        state.bridgeUrl = bridge;
        state.connLabel = res.label;
        state.engine = res.engine || "Redis";
        state.engineVersion = res.engineVersion || "";
        state.readOnly = Boolean(res.readOnly);
        state.serverDbCount = res.totalDatabases || 16;

        $("conn-dot").className = "status-dot live";
        $("conn-label").textContent = res.label;
        $("conn-mode-badge").textContent = `${state.engine} ${res.readOnly ? "RO" : "Live"}`;
        $("cfg-redis-url").value = "";
        $("cfg-passcode").value = "";
        updateCliPromptEl();
        applyReadOnlyUi();

        state.pubsubMessages = [];
        state.lastPubSubId = 0;
        await syncBunSubscriptions();
        await bun.openPubSubStream((m) => pushPubSubMessage(m.channel, m.payload, m.time));
        renderPubSub();

        closeModal("modal-connection");
        state.selectedKey = null;
        state.selectedEntry = null;
        await loadDatabaseList();
        await refreshKeys(false);
        renderInspector();
        const verTag = state.engineVersion && state.engineVersion !== "unknown" ? ` v${state.engineVersion}` : "";
        showToast(`Connected to live ${state.engine}${verTag} (ephemeral session)`);
      } catch (err) {
        showToast(err.message, "err");
      }
    }
  };

  // Import / Export Modal
  $("open-io-btn").onclick = () => openModal("modal-import-export");
  $("export-preview-btn").onclick = async () => {
    try {
      const data = await client().exportDb();
      $("io-json-textarea").value = JSON.stringify(data, null, 2);
      showToast(`Exported ${data.count} keys`);
    } catch (err) {
      showToast(err.message, "err");
    }
  };
  $("export-download-btn").onclick = async () => {
    try {
      const data = await client().exportDb();
      const text = JSON.stringify(data, null, 2);
      $("io-json-textarea").value = text;
      const blob = new Blob([text], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const exportPrefix = state.mode === "bun" ? (state.engine || "redis").toLowerCase() : "sandbox";
      a.download = `${exportPrefix}-db${client().activeDb}-export.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast(`Downloaded ${data.count} keys`);
    } catch (err) {
      showToast(err.message, "err");
    }
  };
  $("import-file-input").onchange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    $("io-json-textarea").value = await file.text();
    e.target.value = "";
  };
  $("import-apply-btn").onclick = async () => {
    try {
      const parsed = sanitizeJsonObject(JSON.parse($("io-json-textarea").value.trim()));
      let items = [];
      if (Array.isArray(parsed)) {
        items = parsed;
      } else if (parsed && Array.isArray(parsed.items)) {
        items = parsed.items;
      } else if (parsed && typeof parsed === "object") {
        items = Object.entries(parsed).map(([key, val]) => {
          if (val && typeof val === "object" && "type" in val && "value" in val) {
            return { key, type: val.type, value: val.value, ttl: val.ttl ?? null };
          }
          if (typeof val === "object") {
            return { key, type: "json", value: JSON.stringify(val, null, 2), ttl: null };
          }
          return { key, type: "string", value: String(val), ttl: null };
        });
      }
      if (items.length === 0) {
        showToast("No valid keys found in JSON", "err");
        return;
      }
      const res = await client().importDb(items);
      closeModal("modal-import-export");
      await refreshKeys(true);
      showToast(`Imported ${res.imported} keys into DB ${client().activeDb}`);
    } catch (err) {
      showToast(`Import failed: ${err.message}`, "err");
    }
  };

  // CLI Console (inline terminal behavior)
  $("cli-output").addEventListener("click", () => {
    const sel = window.getSelection()?.toString();
    if (!sel) $("cli-input").focus();
  });
  $("cli-form").onsubmit = async (e) => {
    e.preventDefault();
    const input = $("cli-input");
    const cmd = input.value;
    input.value = "";
    await executeCliCommand(cmd);
    input.focus();
  };
  $("cli-input").addEventListener("keydown", (e) => {
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (state.cliHistoryIdx < state.cliHistory.length - 1) {
        state.cliHistoryIdx++;
        e.target.value = state.cliHistory[state.cliHistoryIdx];
      }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (state.cliHistoryIdx > 0) {
        state.cliHistoryIdx--;
        e.target.value = state.cliHistory[state.cliHistoryIdx];
      } else {
        state.cliHistoryIdx = -1;
        e.target.value = "";
      }
    }
  });
  document.querySelectorAll("[data-cli]").forEach((btn) => {
    btn.onclick = () => executeCliCommand(btn.dataset.cli);
  });
  $("cli-clear-btn").onclick = () => {
    $("cli-history").innerHTML = "";
    $("cli-input").focus();
  };

  // Telemetry pause
  $("telemetry-pause-btn").onclick = () => {
    state.telemetryPaused = !state.telemetryPaused;
    applyLanguage();
  };

  // Pub/Sub
  $("sub-form").onsubmit = async (e) => {
    e.preventDefault();
    const ch = $("sub-channel-input").value.trim();
    if (!ch) return;
    if (state.mode === "bun" && state.bun) {
      try {
        await state.bun.subscribe(ch);
      } catch (err) {
        showToast(err.message, "err");
        return;
      }
    }
    state.subscribedChannels.add(ch);
    $("sub-channel-input").value = "";
    renderPubSub();
    showToast(`Subscribed to "${ch}"`);
  };
  $("pub-form").onsubmit = async (e) => {
    e.preventDefault();
    const ch = $("pub-channel-input").value.trim();
    const msg = $("pub-payload-input").value;
    if (state.mode === "bun" && state.bun) {
      try {
        const res = await state.bun.publish(ch, msg);
        showToast(`Published to "${ch}" (${res.receivers} subscriber${res.receivers === 1 ? "" : "s"})`);
      } catch (err) {
        showToast(err.message, "err");
      }
      return;
    }
    pushPubSubMessage(ch, msg);
    showToast(`Published to "${ch}"`);
  };
  $("pubsub-clear-btn").onclick = () => {
    state.pubsubMessages = [];
    renderPubSub();
  };

  // Modals close & Palette
  document.querySelectorAll(".modal-close").forEach((btn) => {
    btn.onclick = () => closeModal(btn.dataset.close);
  });
  document.querySelectorAll(".modal-backdrop").forEach((bd) => {
    bd.addEventListener("click", (e) => {
      if (e.target === bd) bd.classList.add("hidden");
    });
  });

  $("open-palette-btn").onclick = () => {
    openModal("modal-palette");
    $("palette-input").value = "";
    renderPaletteResults("");
    $("palette-input").focus();
  };
  $("palette-input").oninput = (e) => renderPaletteResults(e.target.value);

  window.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      openModal("modal-palette");
      $("palette-input").value = "";
      renderPaletteResults("");
      $("palette-input").focus();
    } else if (e.key === "Escape") {
      document.querySelectorAll(".modal-backdrop").forEach((m) => m.classList.add("hidden"));
      $("ttl-popover").classList.add("hidden");
      $("db-popover").classList.add("hidden");
      $("nk-type-menu").classList.add("hidden");
    }
  });

  window.addEventListener("resize", () => {
    if ($("view-telemetry").classList.contains("active")) drawTelemetryChart();
  });
}

/* ==========================================================================
   Background Loops (TTL Countdown + Telemetry Sampling + Pub/Sub Polling)
   ========================================================================== */
function startIntervals() {
  // 1s TTL countdown & auto-removal from sidebar list (both Sandbox & Bun Live)
  setInterval(() => {
    if (state.mode === "sandbox") {
      const expired = state.sandbox.purgeExpired();
      if (expired) {
        refreshKeys(true);
        return;
      }
      state.keys = state.keys.map((k) => {
        const raw = state.sandbox.dbs[state.sandbox.activeDb]?.[k.key];
        return { ...k, ttl: state.sandbox.ttlSeconds(raw) };
      });
      if (state.selectedEntry) {
        const raw = state.sandbox.dbs[state.sandbox.activeDb]?.[state.selectedEntry.key];
        if (raw) {
          state.selectedEntry.ttl = state.sandbox.ttlSeconds(raw);
          $("insp-ttl-btn").textContent =
            state.selectedEntry.ttl >= 0 ? formatTtl(state.selectedEntry.ttl) : I18N[state.lang].noExpiry;
        }
      }
    } else if (state.mode === "bun") {
      let expiredKeys = [];
      state.keys = state.keys.filter((k) => {
        if (k.ttl > 0) {
          k.ttl -= 1;
          if (k.ttl <= 0) {
            expiredKeys.push(k.key);
            return false;
          }
        }
        return true;
      });

      if (expiredKeys.length > 0) {
        if (state.selectedKey && expiredKeys.includes(state.selectedKey)) {
          showToast(`Key expired: "${state.selectedKey}"`, "err");
          state.selectedKey = null;
          state.selectedEntry = null;
          renderInspector();
        }
        renderKeyList();
        updateTelemetryStats();
        refreshKeys(true);
      } else if (state.selectedEntry && state.selectedEntry.ttl > 0) {
        state.selectedEntry.ttl -= 1;
        $("insp-ttl-btn").textContent =
          state.selectedEntry.ttl > 0 ? formatTtl(state.selectedEntry.ttl) : I18N[state.lang].noExpiry;
      }
    }

    // Update visible TTL labels in the sidebar smoothly every second
    document.querySelectorAll(".key-row[data-key-name]").forEach((row) => {
      const k = state.keys.find((x) => x.key === row.dataset.keyName);
      const ttlEl = row.querySelector("[data-key-ttl]");
      if (k && ttlEl) {
        ttlEl.textContent = k.ttl >= 0 ? formatTtl(k.ttl) : "";
      }
    });
  }, 1000);

  // 1.2s Telemetry sampler (real Redis INFO in Bun Live, simulated in Sandbox)
  setInterval(async () => {
    if (state.telemetryPaused) return;
    if (state.mode === "bun" && state.bun) {
      try {
        const t = await state.bun.telemetry();
        state.telemetrySeries.push({ ops: t.ops, p95: t.rttMs });
        if (state.telemetrySeries.length > 40) state.telemetrySeries.shift();

        $("stat-ops").textContent = t.ops.toLocaleString();
        const engName = t.engine || state.engine || "Redis";
        const engVer = t.engineVersion || t.redisVersion || "unknown";
        $("stat-ops-delta").textContent = `${t.totalCommands.toLocaleString()} total cmds (${engName} ${engVer})`;
        $("stat-hit").textContent = `${t.hitRatio}%`;
        $("stat-hits-count").textContent = `${t.hits.toLocaleString()} hits / ${t.misses.toLocaleString()} misses`;
        $("stat-mem").textContent = t.usedMemoryHuman;
        $("stat-keys-total").textContent = `${state.keys.length} keys in db${client().activeDb}`;
        $("stat-clients").textContent = String(t.connectedClients);
        $("stat-uptime").textContent = `uptime ${formatUptime(t.uptimeSeconds)}`;
      } catch {
        // ignore transient poll error
      }
    } else {
      const ops = Math.max(400, Math.round(1250 + Math.sin(Date.now() / 3200) * 340 + (Math.random() - 0.5) * 260));
      const p95 = +(0.38 + Math.random() * 0.28).toFixed(2);
      state.telemetrySeries.push({ ops, p95 });
      if (state.telemetrySeries.length > 40) state.telemetrySeries.shift();

      $("stat-ops").textContent = ops.toLocaleString();
    }

    if ($("view-telemetry").classList.contains("active")) {
      drawTelemetryChart();
    }
  }, 1200);
}

async function loadServerMeta() {
  try {
    const probe = new BunBridgeClient(state.bridgeUrl);
    const meta = await probe.meta();
    state.serverMeta = meta;
    $("cfg-passcode-wrap")?.classList.toggle("hidden", !meta.requiresPasscode);
    if (meta.forceReadOnly) {
      $("cfg-read-only").checked = true;
      $("cfg-read-only").disabled = true;
    }
    const profiles = Array.isArray(meta.profiles) ? meta.profiles : [];
    const wrap = $("cfg-profile-wrap");
    const sel = $("cfg-profile-select");
    if (wrap && sel) {
      if (profiles.length > 0) {
        wrap.classList.remove("hidden");
        sel.innerHTML = `<option value="">Custom Redis / Valkey URI</option>` +
          profiles.map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.label)}${p.readOnly ? " (RO)" : ""}</option>`).join("");
      } else {
        wrap.classList.add("hidden");
      }
    }
  } catch {
    // Ignore when opened via file:// or without server
  }
}

/* ==========================================================================
   Boot & Automatic Tab/Browser-Close Wipe
   ========================================================================== */
window.addEventListener("pagehide", () => {
  if (state.bun) {
    state.bun.disconnectBeacon();
    state.bun = null;
  }
  state.keys = [];
  state.selectedKey = null;
  state.selectedEntry = null;
  state.checkedKeys.clear();
});

async function boot() {
  initEvents();
  applyLanguage();
  renderDbPicker();

  if (window.location.protocol.startsWith("http")) {
    await loadServerMeta();
  }

  updateCliPromptEl();
  applyReadOnlyUi();
  appendCliOutput(
    "PING",
    "PONG — Ephemeral Sandbox Ready (connect via top bar for live Redis or Valkey; credentials clear on close)",
    "ok"
  );
  await loadDatabaseList();
  await refreshKeys(false);
  if (state.keys.length > 0) {
    await selectKey(state.keys[0].key, false);
  }
  renderPubSub();
  startIntervals();
}

boot();
})();
