import assert from "node:assert/strict";
import test from "node:test";

import { createSignedRequest, fetchAfpUsage } from "../service/volcengine.js";
import { UsageDataError } from "../service/usage.js";

const publicExample = {
  accessKeyId: "AKLTYWViMTVmZGYzM2E0NDI5Mzk2MDZjNjFmMjc2MjRjMzg",
  secretAccessKey: "WkRZeE1EQmxPVGhsWWpWak5HVmtNbUUxTXpZeU9UVXlOMlE1TmpZeVlqTQ==",
};

test("matches the official Volcengine signature test vector", () => {
  const request = createSignedRequest({
    ...publicExample,
    host: "billing.volcengineapi.com",
    region: "cn-beijing",
    service: "billing",
    action: "ListBill",
    version: "2022-01-01",
    body: "{\"Limit\":10,\"BillPeriod\":\"2023-08\"}",
    date: new Date("2025-03-29T18:09:37Z"),
    signContentHeaders: false,
  });

  assert.equal(
    request.headers.Authorization,
    "HMAC-SHA256 Credential=AKLTYWViMTVmZGYzM2E0NDI5Mzk2MDZjNjFmMjc2MjRjMzg/20250329/cn-beijing/billing/request, SignedHeaders=host;x-date, Signature=5e8480ceea12d0000a23c054151c50dd02c1a7dec835004057d19f13d53a7658",
  );
});

test("signs the GetAFPUsage request with the ARK content headers", () => {
  const request = createSignedRequest({
    ...publicExample,
    date: new Date("2026-12-07T00:00:00Z"),
  });

  assert.equal(request.url, "https://ark.cn-beijing.volcengineapi.com/?Action=GetAFPUsage&Version=2024-01-01");
  assert.equal(request.method, "POST");
  assert.equal(request.body, "{}");
  assert.match(request.headers.Authorization, /\/20261207\/cn-beijing\/ark\/request/);
  assert.match(request.headers.Authorization, /SignedHeaders=content-type;host;x-content-sha256;x-date/);
  assert.equal(request.headers["X-Date"], "20261207T000000Z");
});

test("maps an authentication refusal without exposing credentials", async () => {
  const fakeFetch = async () => new Response(JSON.stringify({
    ResponseMetadata: { Error: { Code: "AccessDenied", Message: "denied" } },
  }), { status: 403, headers: { "Content-Type": "application/json" } });

  await assert.rejects(
    () => fetchAfpUsage(publicExample, fakeFetch),
    (error) => error instanceof UsageDataError
      && error.message.includes("权限不足")
      && !error.message.includes(publicExample.secretAccessKey),
  );
});

test("returns the parsed GetAFPUsage response on success", async () => {
  const payload = { Result: { PlanType: "Medium" } };
  const fakeFetch = async () => new Response(JSON.stringify(payload), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });

  assert.deepEqual(await fetchAfpUsage(publicExample, fakeFetch), payload);
});
