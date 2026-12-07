import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import { loadCredentials, validateCredentials } from "../service/credentials.js";
import { UsageDataError } from "../service/usage.js";

test("validates and trims the two OpenChamber environment variables", () => {
  assert.deepEqual(validateCredentials({
    accessKeyId: "  AK-example  ",
    secretAccessKey: "  SK-example  ",
  }), {
    accessKeyId: "AK-example",
    secretAccessKey: "SK-example",
  });
  assert.throws(() => validateCredentials({ accessKeyId: "AK-only" }), UsageDataError);
});

test("reads OpenChamber user.variables without copying credentials", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "agent-plan-usage-test-"));
  const previous = process.env.OPENCHAMBER_DATA_DIR;
  process.env.OPENCHAMBER_DATA_DIR = directory;
  try {
    await writeFile(path.join(directory, "environment.json"), JSON.stringify({
      user: {
        variables: {
          VOLC_ACCESSKEY: "AK-from-openchamber",
          VOLC_SECRETKEY: "SK-from-openchamber",
        },
      },
    }));
    assert.deepEqual(await loadCredentials(), {
      accessKeyId: "AK-from-openchamber",
      secretAccessKey: "SK-from-openchamber",
    });
  } finally {
    if (previous === undefined) delete process.env.OPENCHAMBER_DATA_DIR;
    else process.env.OPENCHAMBER_DATA_DIR = previous;
    await rm(directory, { recursive: true, force: true });
  }
});

test("points missing variables to OpenChamber Settings", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "agent-plan-usage-test-"));
  const previous = process.env.OPENCHAMBER_DATA_DIR;
  process.env.OPENCHAMBER_DATA_DIR = directory;
  try {
    await writeFile(path.join(directory, "environment.json"), JSON.stringify({ user: { variables: {} } }));
    await assert.rejects(
      () => loadCredentials(),
      (error) => error instanceof UsageDataError
        && error.message.includes("Settings → General → Environment variables")
        && error.message.includes("VOLC_ACCESSKEY")
        && error.message.includes("VOLC_SECRETKEY"),
    );
  } finally {
    if (previous === undefined) delete process.env.OPENCHAMBER_DATA_DIR;
    else process.env.OPENCHAMBER_DATA_DIR = previous;
    await rm(directory, { recursive: true, force: true });
  }
});
