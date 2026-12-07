import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import net from "node:net";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const servicePath = fileURLToPath(new URL("../service/main.js", import.meta.url));
const token = "local-smoke-test";

async function freePort() {
  const server = net.createServer();
  await new Promise((resolve, reject) => server.listen(0, "127.0.0.1", resolve).once("error", reject));
  const { port } = server.address();
  await new Promise((resolve) => server.close(resolve));
  return port;
}

const port = await freePort();
const child = spawn(process.execPath, [servicePath], {
  env: {
    ...process.env,
    OPENCHAMBER_SERVICE_PORT: String(port),
    OPENCHAMBER_SERVICE_TOKEN: token,
  },
  stdio: ["ignore", "pipe", "pipe"],
  windowsHide: true,
});

let serviceErrors = "";
child.stderr.on("data", (chunk) => { serviceErrors += chunk; });

try {
  let healthy = false;
  for (let attempt = 0; attempt < 50; attempt += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/health`, {
        headers: { authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        healthy = true;
        break;
      }
    } catch {
      // The service may still be starting.
    }
    await delay(100);
  }
  assert.ok(healthy, `Service did not become healthy. ${serviceErrors}`);

  const response = await fetch(`http://127.0.0.1:${port}/quota`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      v: 1,
      requestId: "smoke-test",
      provider: "ext-agent-plan-usage",
      method: "usage.read",
      input: { credentials: {} },
    }),
  });
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.equal(result.ok, true);
  assert.equal(result.data.ok, true, result.data.error);
  assert.ok(result.data.usage.windows["5h"]);
  assert.ok(result.data.usage.windows.weekly);
  assert.ok(result.data.usage.windows.monthly);
  for (const window of Object.values(result.data.usage.windows)) {
    assert.equal("valueLabel" in window, false);
  }

  console.log(JSON.stringify({
    ok: true,
    planLabel: result.data.planLabel,
    windows: Object.keys(result.data.usage.windows),
  }, null, 2));
} finally {
  child.kill();
}
