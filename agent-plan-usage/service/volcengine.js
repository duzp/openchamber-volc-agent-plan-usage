import crypto from "node:crypto";

import { UsageDataError } from "./usage.js";

const DEFAULT_HOST = "ark.cn-beijing.volcengineapi.com";
const DEFAULT_REGION = "cn-beijing";
const DEFAULT_SERVICE = "ark";
const DEFAULT_ACTION = "GetAFPUsage";
const DEFAULT_VERSION = "2024-01-01";
const REQUEST_TIMEOUT_MS = 12_000;

function sha256(value) {
  return crypto.createHash("sha256").update(value, "utf8").digest("hex");
}

function hmac(key, value) {
  return crypto.createHmac("sha256", key).update(value, "utf8").digest();
}

function utcTimestamp(date) {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

export function createSignedRequest({
  accessKeyId,
  secretAccessKey,
  host = DEFAULT_HOST,
  region = DEFAULT_REGION,
  service = DEFAULT_SERVICE,
  action = DEFAULT_ACTION,
  version = DEFAULT_VERSION,
  body = "{}",
  date = new Date(),
  signContentHeaders = true,
}) {
  const xDate = utcTimestamp(date);
  const shortDate = xDate.slice(0, 8);
  const query = `Action=${encodeURIComponent(action)}&Version=${encodeURIComponent(version)}`;
  const payloadHash = sha256(body);
  const headerValues = {
    "content-type": "application/json",
    host,
    "x-content-sha256": payloadHash,
    "x-date": xDate,
  };
  const signedHeaderNames = signContentHeaders
    ? ["content-type", "host", "x-content-sha256", "x-date"]
    : ["host", "x-date"];
  const canonicalHeaders = signedHeaderNames
    .map((name) => `${name}:${String(headerValues[name]).trim()}\n`)
    .join("");
  const signedHeaders = signedHeaderNames.join(";");
  const canonicalRequest = [
    "POST",
    "/",
    query,
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join("\n");
  const credentialScope = `${shortDate}/${region}/${service}/request`;
  const stringToSign = [
    "HMAC-SHA256",
    xDate,
    credentialScope,
    sha256(canonicalRequest),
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
      Authorization: `HMAC-SHA256 Credential=${accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
    },
  };
}

function apiError(payload, status) {
  const detail = payload?.ResponseMetadata?.Error ?? payload?.Error;
  const code = String(detail?.Code ?? `HTTP ${status}`);
  const message = String(detail?.Message ?? "未知错误").slice(0, 300);
  if (status === 401 || status === 403 || /AccessDenied|Unauthorized|Authentication|Signature/i.test(code)) {
    return new UsageDataError("Access Key 鉴权失败或权限不足。请检查 VOLC_ACCESSKEY、VOLC_SECRETKEY，以及火山方舟控制面访问权限。");
  }
  if (/ResourceNotFound\.Plan/i.test(code)) {
    return new UsageDataError("当前 Access Key 对应账号没有生效中的 Agent Plan 个人版套餐。");
  }
  return new UsageDataError(`GetAFPUsage 查询失败（${code}）：${message}`);
}

export async function fetchAfpUsage(credentials, fetchImpl = fetch) {
  const request = createSignedRequest(credentials);
  let response;
  try {
    response = await fetchImpl(request.url, {
      method: request.method,
      headers: request.headers,
      body: request.body,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    if (error?.name === "TimeoutError" || error?.name === "AbortError") {
      throw new UsageDataError("GetAFPUsage 查询超时，请稍后刷新。");
    }
    throw new UsageDataError("无法连接火山方舟管控面 API，请检查网络或代理设置。");
  }

  const text = await response.text();
  let payload;
  try {
    payload = JSON.parse(text);
  } catch {
    throw new UsageDataError(`GetAFPUsage 返回了非 JSON 响应（HTTP ${response.status}）。`);
  }
  if (!response.ok || payload?.ResponseMetadata?.Error || payload?.Error) {
    throw apiError(payload, response.status);
  }
  return payload;
}
