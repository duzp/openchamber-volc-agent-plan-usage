import http from "node:http";

import {
  QUOTA_PROVIDER_ERROR_MESSAGE_MAX,
  QUOTA_PROVIDER_PATH,
  readQuotaProviderRequest,
} from "@openchamber/sdk";

import { loadCredentials } from "./credentials.js";
import { toUsageData, UsageDataError } from "./usage.js";
import { fetchAfpUsage } from "./volcengine.js";

const port = Number(process.env.OPENCHAMBER_SERVICE_PORT);
const serviceToken = process.env.OPENCHAMBER_SERVICE_TOKEN ?? "";
const CACHE_MS = 60_000;

if (!port || !serviceToken) {
  console.error("OPENCHAMBER_SERVICE_PORT and OPENCHAMBER_SERVICE_TOKEN are required");
  process.exit(1);
}

function failure(error, configured = true) {
  return {
    ok: false,
    configured,
    error: String(error).slice(0, QUOTA_PROVIDER_ERROR_MESSAGE_MAX),
    usage: null,
  };
}

let cached = null;
let cachedAt = 0;
let pending = null;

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
      return failure("读取 Agent Plan 用量时发生未知错误，请稍后刷新。");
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

const server = http.createServer((req, res) => {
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

  readBody(req)
    .then(async (body) => {
      const request = readQuotaProviderRequest(body);
      if (!request || request.method !== "usage.read") {
        send(res, 400, { error: "not a usage call this service understands" });
        return;
      }
      send(res, 200, { ok: true, data: await readUsage() });
    })
    .catch(() => send(res, 400, { error: "could not read the request" }));
});

server.listen(port, "127.0.0.1");
