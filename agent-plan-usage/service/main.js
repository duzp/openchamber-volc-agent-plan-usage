// service/main.source.js
import http from "node:http";

// node_modules/@openchamber/sdk/dist/scrollbar-style.js
var GUEST_SCROLLING_ATTRIBUTE = "data-oc-scrolling";
var GUEST_SCROLLBAR_CSS = `
:root {
  /* Quiet at rest like the app's own thumbs; hover gives a clear grab target. */
  --oc-scrollbar-thumb: color-mix(in srgb, var(--oc-muted, currentColor) 18%, transparent);
  --oc-scrollbar-thumb-hover: color-mix(in srgb, var(--oc-muted, currentColor) 36%, transparent);
  scrollbar-gutter: stable;
}
* {
  scrollbar-width: thin;
  scrollbar-color: transparent transparent;
}
:hover, [${GUEST_SCROLLING_ATTRIBUTE}] {
  scrollbar-color: var(--oc-scrollbar-thumb) transparent;
}
/* Chromium's standard scrollbar properties otherwise override its pseudo-elements. */
@supports selector(::-webkit-scrollbar) {
  *, :hover, [${GUEST_SCROLLING_ATTRIBUTE}] { scrollbar-width: auto; scrollbar-color: auto; }
  ::-webkit-scrollbar { width: 6px; height: 6px; background: transparent; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb {
    background: transparent;
    border-radius: 999px;
    min-width: 24px;
    min-height: 24px;
  }
  :hover::-webkit-scrollbar-thumb, [${GUEST_SCROLLING_ATTRIBUTE}]::-webkit-scrollbar-thumb { background: var(--oc-scrollbar-thumb); }
  ::-webkit-scrollbar-thumb:hover { background: var(--oc-scrollbar-thumb-hover); }
  ::-webkit-scrollbar-corner { background: transparent; }
  ::-webkit-scrollbar-button { display: none; width: 0; height: 0; }
}
@media (forced-colors: active) {
  *, :hover, [${GUEST_SCROLLING_ATTRIBUTE}] { scrollbar-color: auto; }
  ::-webkit-scrollbar-thumb, ::-webkit-scrollbar-thumb:hover { background: CanvasText; }
}
`;
function installGuestScrollbarActivity(doc) {
  const root = doc.documentElement;
  if (root.hasAttribute("data-oc-scrollbar-activity"))
    return;
  root.setAttribute("data-oc-scrollbar-activity", "");
  const timers = /* @__PURE__ */ new WeakMap();
  doc.addEventListener("scroll", (event) => {
    const target = event.target === doc ? root : event.target;
    if (!(target instanceof Element))
      return;
    if (!target.hasAttribute("data-oc-scrolling"))
      target.setAttribute("data-oc-scrolling", "");
    const pending2 = timers.get(target);
    if (pending2 !== void 0)
      clearTimeout(pending2);
    timers.set(target, setTimeout(() => {
      timers.delete(target);
      target.removeAttribute("data-oc-scrolling");
    }, 1e3));
  }, { capture: true, passive: true });
}
var GUEST_SCROLLBAR_SCRIPT = `(${installGuestScrollbarActivity.toString()})(document);`;

// node_modules/@openchamber/sdk/dist/manifest.js
var GUEST_PROVIDER_LOGO_BYTES_MAX = 1024 * 1024;
var TRACKER_URL_TOKENS = ["{id}", "{segment}", "{segments+}"];
var TRACKER_URL_TOKEN_SET = new Set(TRACKER_URL_TOKENS);

// node_modules/@openchamber/sdk/dist/session-events.js
var GUEST_SESSION_EVENT_TYPES = [
  "turn-finished",
  "turn-failed",
  "permission-asked",
  "question-asked",
  "turn-started",
  "session-created",
  "session-archived",
  "session-deleted"
];
var SESSION_EVENTS_IDLE_MS = 10 * 6e4;
var EVENT_TYPES = new Set(GUEST_SESSION_EVENT_TYPES);

// node_modules/@openchamber/sdk/dist/service-host.js
var SERVICE_SCHEDULE_IDLE_MS = 10 * 6e4;
var MENTIONS_IDLE_MS = 10 * 6e4;

// node_modules/@openchamber/sdk/dist/contract.js
var GUEST_FILE_STAT_KINDS = ["file", "directory", "other", "missing"];
var GUEST_GENERATE_LATE_KEEP_MS = 60 * 6e4;
var HOST_REQUEST_ERROR_CODES = [
  "HOST_UNAVAILABLE",
  "HOST_TIMEOUT",
  "HOST_REJECTED",
  "DISCONNECTED",
  "DISABLED",
  "BAD_PATH",
  "NO_INTEGRATION",
  "NO_SERVICE",
  "SERVICE_FAILED",
  "REQUEST_FAILED",
  "RESPONSE_TOO_LARGE",
  "NO_SESSION",
  "SESSION_BUSY",
  "NOT_GRANTED",
  "NO_DIRECTORY",
  "NOT_FOUND",
  "FILE_TOO_LARGE",
  "DENIED",
  "NO_MODEL",
  "MODEL_FAILED",
  "UNSUPPORTED"
];
var SERVICE_STATUS_VALUES = ["stopped", "starting", "ready", "failed"];
var hostRequestErrorCodeSet = new Set(HOST_REQUEST_ERROR_CODES);
var serviceStatusSet = new Set(SERVICE_STATUS_VALUES);
var fileStatKindSet = new Set(GUEST_FILE_STAT_KINDS);

// node_modules/@openchamber/sdk/dist/service-providers.js
var BROWSER_CONTROL_ACTIONS = [
  "browser.open",
  "browser.snapshot",
  "browser.click",
  "browser.type",
  "browser.select",
  "browser.scroll",
  "browser.back",
  "browser.forward",
  "browser.inspect",
  "browser.capture",
  "browser.resize",
  "browser.close"
];
var BROWSER_PROVIDER_IDLE_MS = 10 * 6e4;
var CONTROL_ACTIONS = new Set(BROWSER_CONTROL_ACTIONS);
var SOURCE_CONTROL_PROVIDER_IDLE_MS = 10 * 6e4;
var NOTIFICATIONS_PROVIDER_IDLE_MS = 10 * 6e4;
var TRACKER_PROVIDER_IDLE_MS = 10 * 6e4;
var QUOTA_PROVIDER_PATH = "/quota";
var QUOTA_PROVIDER_WIRE_VERSION = 1;
var QUOTA_PROVIDER_METHODS = ["usage.read"];
var QUOTA_PROVIDER_ERROR_MESSAGE_MAX = 2e3;
var QUOTA_PROVIDER_IDLE_MS = 10 * 6e4;
var isQuotaProviderMethod = (value) => QUOTA_PROVIDER_METHODS.some((method) => method === value);
var readQuotaProviderRequest = (body) => {
  let wire;
  try {
    const parsed = JSON.parse(body);
    if (Object(parsed) !== parsed || parsed === null)
      return null;
    wire = parsed;
  } catch {
    return null;
  }
  const { v, requestId, method, provider, input } = wire;
  if (v !== QUOTA_PROVIDER_WIRE_VERSION)
    return null;
  if (String(requestId) !== requestId || requestId.length === 0)
    return null;
  if (String(provider) !== provider || provider.length === 0)
    return null;
  if (String(method) !== method || !isQuotaProviderMethod(method))
    return null;
  if (Object(input) !== input || input === null || input === void 0 || Array.isArray(input))
    return null;
  const { credentials } = input;
  if (Object(credentials) !== credentials || credentials === null || Array.isArray(credentials))
    return null;
  if (Object.values(Object(credentials)).some((credential) => Object(credential) !== credential || credential === null || Array.isArray(credential)))
    return null;
  return { v: QUOTA_PROVIDER_WIRE_VERSION, requestId, method, provider, input: { credentials } };
};

// node_modules/@openchamber/sdk/dist/service-surface.js
var SURFACE_CONTROLLERS = ["none", "agent", "user"];
var CONTROLLERS = new Set(SURFACE_CONTROLLERS);

// service/credentials.js
import { readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

// service/usage.js
var WINDOWS = [
  { field: "AFPFiveHour", label: "5h", fallbackSeconds: 5 * 60 * 60 },
  { field: "AFPWeekly", label: "weekly", fallbackSeconds: 7 * 24 * 60 * 60 },
  { field: "AFPMonthly", label: "monthly", fallbackSeconds: 30 * 24 * 60 * 60 }
];
var UsageDataError = class extends Error {
  constructor(message, { configured = true } = {}) {
    super(message);
    this.name = "UsageDataError";
    this.configured = configured;
  }
};
function finiteNumber(value, field) {
  const number = Number(value);
  if (!Number.isFinite(number)) {
    throw new UsageDataError(`GetAFPUsage \u8FD4\u56DE\u4E86\u65E0\u6548\u7684 ${field} \u6570\u503C\u3002`);
  }
  return number;
}
function timestamp(value, field) {
  const numeric = Number(value);
  if (Number.isFinite(numeric) && numeric > 0) {
    return numeric < 1e12 ? numeric * 1e3 : numeric;
  }
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) {
    throw new UsageDataError(`GetAFPUsage \u8FD4\u56DE\u4E86\u65E0\u6548\u7684 ${field} \u65F6\u95F4\u3002`);
  }
  return parsed;
}
function clampPercent(value) {
  return Math.max(0, Math.min(100, value));
}
function tierLabel(tier) {
  const text = String(tier ?? "").trim();
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : "\u4E2A\u4EBA\u7248";
}
function toUsageData(payload) {
  const plan = payload && Object.hasOwn(payload, "Result") ? payload.Result : payload;
  if (!plan || typeof plan !== "object" || Array.isArray(plan)) {
    throw new UsageDataError("\u5F53\u524D Access Key \u5BF9\u5E94\u8D26\u53F7\u6CA1\u6709\u751F\u6548\u4E2D\u7684 Agent Plan \u4E2A\u4EBA\u7248\u5957\u9910\u3002");
  }
  const windows = {};
  for (const definition of WINDOWS) {
    const period = plan[definition.field];
    if (!period) continue;
    const used = finiteNumber(period.Used, `${definition.field}.Used`);
    const total = finiteNumber(period.Quota, `${definition.field}.Quota`);
    const resetAt = timestamp(period.ResetTime, `${definition.field}.ResetTime`);
    if (used < 0 || total <= 0) {
      throw new UsageDataError(`GetAFPUsage \u8FD4\u56DE\u4E86\u65E0\u6548\u7684 ${definition.field} \u989D\u5EA6\u3002`);
    }
    const subscribeAt = Number(period.SubscribeTime);
    const actualSeconds = Number.isFinite(subscribeAt) && subscribeAt > 0 ? Math.round((resetAt - timestamp(subscribeAt, `${definition.field}.SubscribeTime`)) / 1e3) : 0;
    windows[definition.label] = {
      usedPercent: clampPercent(used / total * 100),
      windowSeconds: actualSeconds > 0 ? actualSeconds : definition.fallbackSeconds,
      resetAt
    };
  }
  if (Object.keys(windows).length === 0) {
    throw new UsageDataError("\u5F53\u524D Access Key \u5BF9\u5E94\u8D26\u53F7\u6CA1\u6709\u53EF\u663E\u793A\u7684 Agent Plan \u4E2A\u4EBA\u7248\u989D\u5EA6\u3002");
  }
  return {
    ok: true,
    configured: true,
    planLabel: `Agent Plan ${tierLabel(plan.PlanType)}\uFF08\u4E2A\u4EBA\u7248\uFF09`,
    usage: { windows }
  };
}

// service/credentials.js
function openChamberEnvironmentPath() {
  const dataDirectory = process.env.OPENCHAMBER_DATA_DIR || path.join(os.homedir(), ".config", "openchamber");
  return path.join(dataDirectory, "environment.json");
}
function validateCredentials(value) {
  const accessKeyId = String(value?.accessKeyId ?? "").trim();
  const secretAccessKey = String(value?.secretAccessKey ?? "").trim();
  if (!accessKeyId || !secretAccessKey) {
    throw new UsageDataError(
      "\u8BF7\u5148\u5728 Settings \u2192 General \u2192 Environment variables \u4E2D\u914D\u7F6E VOLC_ACCESSKEY \u548C VOLC_SECRETKEY\u3002"
    );
  }
  return { accessKeyId, secretAccessKey };
}
async function loadCredentials() {
  const file = openChamberEnvironmentPath();
  let data;
  try {
    data = JSON.parse(await readFile(file, "utf8"));
  } catch (error) {
    if (error?.code === "ENOENT") {
      throw new UsageDataError(
        "\u672A\u627E\u5230 OpenChamber \u7684\u73AF\u5883\u53D8\u91CF\u914D\u7F6E\u3002\u8BF7\u5728 Settings \u2192 General \u2192 Environment variables \u4E2D\u914D\u7F6E VOLC_ACCESSKEY \u548C VOLC_SECRETKEY\u3002"
      );
    }
    throw new UsageDataError("\u65E0\u6CD5\u8BFB\u53D6 OpenChamber \u73AF\u5883\u53D8\u91CF\u914D\u7F6E\uFF0C\u8BF7\u68C0\u67E5\u6587\u4EF6\u683C\u5F0F\u548C\u5F53\u524D\u7528\u6237\u6743\u9650\u3002");
  }
  const variables = data?.user?.variables ?? data?.variables ?? data;
  return validateCredentials({
    accessKeyId: variables?.VOLC_ACCESSKEY,
    secretAccessKey: variables?.VOLC_SECRETKEY
  });
}

// service/volcengine.js
import crypto from "node:crypto";
var DEFAULT_HOST = "ark.cn-beijing.volcengineapi.com";
var DEFAULT_REGION = "cn-beijing";
var DEFAULT_SERVICE = "ark";
var DEFAULT_ACTION = "GetAFPUsage";
var DEFAULT_VERSION = "2024-01-01";
var REQUEST_TIMEOUT_MS = 12e3;
function sha256(value) {
  return crypto.createHash("sha256").update(value, "utf8").digest("hex");
}
function hmac(key, value) {
  return crypto.createHmac("sha256", key).update(value, "utf8").digest();
}
function utcTimestamp(date) {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}
function createSignedRequest({
  accessKeyId,
  secretAccessKey,
  host = DEFAULT_HOST,
  region = DEFAULT_REGION,
  service = DEFAULT_SERVICE,
  action = DEFAULT_ACTION,
  version = DEFAULT_VERSION,
  body = "{}",
  date = /* @__PURE__ */ new Date(),
  signContentHeaders = true
}) {
  const xDate = utcTimestamp(date);
  const shortDate = xDate.slice(0, 8);
  const query = `Action=${encodeURIComponent(action)}&Version=${encodeURIComponent(version)}`;
  const payloadHash = sha256(body);
  const headerValues = {
    "content-type": "application/json",
    host,
    "x-content-sha256": payloadHash,
    "x-date": xDate
  };
  const signedHeaderNames = signContentHeaders ? ["content-type", "host", "x-content-sha256", "x-date"] : ["host", "x-date"];
  const canonicalHeaders = signedHeaderNames.map((name) => `${name}:${String(headerValues[name]).trim()}
`).join("");
  const signedHeaders = signedHeaderNames.join(";");
  const canonicalRequest = [
    "POST",
    "/",
    query,
    canonicalHeaders,
    signedHeaders,
    payloadHash
  ].join("\n");
  const credentialScope = `${shortDate}/${region}/${service}/request`;
  const stringToSign = [
    "HMAC-SHA256",
    xDate,
    credentialScope,
    sha256(canonicalRequest)
  ].join("\n");
  let signingKey = hmac(secretAccessKey, shortDate);
  signingKey = hmac(signingKey, region);
  signingKey = hmac(signingKey, service);
  signingKey = hmac(signingKey, "request");
  const signature = crypto.createHmac("sha256", signingKey).update(stringToSign, "utf8").digest("hex");
  return {
    url: `https://${host}/?${query}`,
    method: "POST",
    body,
    headers: {
      "Content-Type": "application/json",
      "X-Content-Sha256": payloadHash,
      "X-Date": xDate,
      Authorization: `HMAC-SHA256 Credential=${accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`
    }
  };
}
function apiError(payload, status) {
  const detail = payload?.ResponseMetadata?.Error ?? payload?.Error;
  const code = String(detail?.Code ?? `HTTP ${status}`);
  const message = String(detail?.Message ?? "\u672A\u77E5\u9519\u8BEF").slice(0, 300);
  if (status === 401 || status === 403 || /AccessDenied|Unauthorized|Authentication|Signature/i.test(code)) {
    return new UsageDataError("Access Key \u9274\u6743\u5931\u8D25\u6216\u6743\u9650\u4E0D\u8DB3\u3002\u8BF7\u68C0\u67E5 VOLC_ACCESSKEY\u3001VOLC_SECRETKEY\uFF0C\u4EE5\u53CA\u706B\u5C71\u65B9\u821F\u63A7\u5236\u9762\u8BBF\u95EE\u6743\u9650\u3002");
  }
  if (/ResourceNotFound\.Plan/i.test(code)) {
    return new UsageDataError("\u5F53\u524D Access Key \u5BF9\u5E94\u8D26\u53F7\u6CA1\u6709\u751F\u6548\u4E2D\u7684 Agent Plan \u4E2A\u4EBA\u7248\u5957\u9910\u3002");
  }
  return new UsageDataError(`GetAFPUsage \u67E5\u8BE2\u5931\u8D25\uFF08${code}\uFF09\uFF1A${message}`);
}
async function fetchAfpUsage(credentials, fetchImpl = fetch) {
  const request = createSignedRequest(credentials);
  let response;
  try {
    response = await fetchImpl(request.url, {
      method: request.method,
      headers: request.headers,
      body: request.body,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
    });
  } catch (error) {
    if (error?.name === "TimeoutError" || error?.name === "AbortError") {
      throw new UsageDataError("GetAFPUsage \u67E5\u8BE2\u8D85\u65F6\uFF0C\u8BF7\u7A0D\u540E\u5237\u65B0\u3002");
    }
    throw new UsageDataError("\u65E0\u6CD5\u8FDE\u63A5\u706B\u5C71\u65B9\u821F\u7BA1\u63A7\u9762 API\uFF0C\u8BF7\u68C0\u67E5\u7F51\u7EDC\u6216\u4EE3\u7406\u8BBE\u7F6E\u3002");
  }
  const text = await response.text();
  let payload;
  try {
    payload = JSON.parse(text);
  } catch {
    throw new UsageDataError(`GetAFPUsage \u8FD4\u56DE\u4E86\u975E JSON \u54CD\u5E94\uFF08HTTP ${response.status}\uFF09\u3002`);
  }
  if (!response.ok || payload?.ResponseMetadata?.Error || payload?.Error) {
    throw apiError(payload, response.status);
  }
  return payload;
}

// service/main.source.js
var port = Number(process.env.OPENCHAMBER_SERVICE_PORT);
var serviceToken = process.env.OPENCHAMBER_SERVICE_TOKEN ?? "";
var CACHE_MS = 6e4;
if (!port || !serviceToken) {
  console.error("OPENCHAMBER_SERVICE_PORT and OPENCHAMBER_SERVICE_TOKEN are required");
  process.exit(1);
}
function failure(error, configured = true) {
  return {
    ok: false,
    configured,
    error: String(error).slice(0, QUOTA_PROVIDER_ERROR_MESSAGE_MAX),
    usage: null
  };
}
var cached = null;
var cachedAt = 0;
var pending = null;
async function readUsage() {
  if (cached && Date.now() - cachedAt < CACHE_MS) return cached;
  if (pending) return pending;
  pending = (async () => {
    try {
      const credentials = await loadCredentials();
      const data = toUsageData(await fetchAfpUsage(credentials));
      cached = data;
      cachedAt = Date.now();
      return data;
    } catch (error) {
      if (error instanceof UsageDataError) return failure(error.message, error.configured);
      console.error("Agent Plan usage read failed:", error?.name ?? "UnknownError");
      return failure("\u8BFB\u53D6 Agent Plan \u7528\u91CF\u65F6\u53D1\u751F\u672A\u77E5\u9519\u8BEF\uFF0C\u8BF7\u7A0D\u540E\u5237\u65B0\u3002");
    }
  })();
  try {
    return await pending;
  } finally {
    pending = null;
  }
}
function send(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(body));
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.setEncoding("utf8");
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 64 * 1024) {
        reject(new Error("request too large"));
        req.destroy();
      }
    });
    req.on("end", () => resolve(body));
    req.on("error", reject);
  });
}
var server = http.createServer((req, res) => {
  if (req.headers.authorization !== `Bearer ${serviceToken}`) {
    send(res, 401, { error: "unauthorized" });
    return;
  }
  const url = new URL(req.url ?? "/", "http://127.0.0.1");
  if (url.pathname === "/health") {
    send(res, 200, { ok: true });
    return;
  }
  if (url.pathname !== QUOTA_PROVIDER_PATH || req.method !== "POST") {
    send(res, 404, { error: "not-found" });
    return;
  }
  readBody(req).then(async (body) => {
    const request = readQuotaProviderRequest(body);
    if (!request || request.method !== "usage.read") {
      send(res, 400, { error: "not a usage call this service understands" });
      return;
    }
    send(res, 200, { ok: true, data: await readUsage() });
  }).catch(() => send(res, 400, { error: "could not read the request" }));
});
server.listen(port, "127.0.0.1");
