import { access, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { parseManifestJson } from "@openchamber/sdk/schemas";

const root = fileURLToPath(new URL("../", import.meta.url));
const packagePath = new URL("../package.json", import.meta.url);
const parsed = parseManifestJson(await readFile(packagePath, "utf8"));

if (!parsed.ok) {
  console.error(`package.json: ${parsed.code}: ${parsed.message}`);
  process.exit(1);
}

const entry = parsed.manifest.contributes.service?.entry;
if (!entry) {
  console.error("package.json: contributes.service.entry is required");
  process.exit(1);
}

const servicePath = new URL(`../${entry}`, import.meta.url);
try {
  await access(servicePath);
} catch {
  console.error(`${entry} is missing. Run npm run build.`);
  process.exit(1);
}

const code = await readFile(servicePath, "utf8");
if (/from\s+["']@openchamber\/sdk/.test(code)) {
  console.error(`${entry} still imports @openchamber/sdk. Run npm run build.`);
  process.exit(1);
}
if (!code.includes("OPENCHAMBER_SERVICE_PORT")) {
  console.error(`${entry} never reads OPENCHAMBER_SERVICE_PORT.`);
  process.exit(1);
}

console.log(`Package is ready to add in Settings → Extensions: ${root}`);
