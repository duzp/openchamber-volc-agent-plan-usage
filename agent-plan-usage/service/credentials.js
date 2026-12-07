import { readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { UsageDataError } from "./usage.js";

export function openChamberEnvironmentPath() {
  const dataDirectory = process.env.OPENCHAMBER_DATA_DIR
    || path.join(os.homedir(), ".config", "openchamber");
  return path.join(dataDirectory, "environment.json");
}

export function validateCredentials(value) {
  const accessKeyId = String(value?.accessKeyId ?? "").trim();
  const secretAccessKey = String(value?.secretAccessKey ?? "").trim();
  if (!accessKeyId || !secretAccessKey) {
    throw new UsageDataError(
      "请先在 Settings → General → Environment variables 中配置 VOLC_ACCESSKEY 和 VOLC_SECRETKEY。",
    );
  }
  return { accessKeyId, secretAccessKey };
}

export async function loadCredentials() {
  const file = openChamberEnvironmentPath();
  let data;
  try {
    data = JSON.parse(await readFile(file, "utf8"));
  } catch (error) {
    if (error?.code === "ENOENT") {
      throw new UsageDataError(
        "未找到 OpenChamber 的环境变量配置。请在 Settings → General → Environment variables 中配置 VOLC_ACCESSKEY 和 VOLC_SECRETKEY。",
      );
    }
    throw new UsageDataError("无法读取 OpenChamber 环境变量配置，请检查文件格式和当前用户权限。");
  }

  const variables = data?.user?.variables ?? data?.variables ?? data;
  return validateCredentials({
    accessKeyId: variables?.VOLC_ACCESSKEY,
    secretAccessKey: variables?.VOLC_SECRETKEY,
  });
}
