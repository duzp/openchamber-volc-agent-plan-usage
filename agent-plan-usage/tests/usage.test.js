import assert from "node:assert/strict";
import test from "node:test";

import { toUsageData, UsageDataError } from "../service/usage.js";

const RESET_5H = Date.parse("2026-12-07T01:33:09+08:00");
const RESET_WEEKLY = Date.parse("2026-12-07T00:00:00+08:00");
const RESET_MONTHLY = Date.parse("2027-01-06T23:59:59+08:00");

const fixture = {
  ResponseMetadata: { Action: "GetAFPUsage" },
  Result: {
    PlanType: "Medium",
    AFPFiveHour: {
      Used: "916.3996",
      Quota: "10000",
      ResetTime: RESET_5H,
      SubscribeTime: RESET_5H - 5 * 60 * 60 * 1000,
    },
    AFPWeekly: {
      Used: "916.3996",
      Quota: "35000",
      ResetTime: RESET_WEEKLY,
      SubscribeTime: RESET_WEEKLY - 7 * 24 * 60 * 60 * 1000,
    },
    AFPMonthly: {
      Used: "916.3996",
      Quota: "100000",
      ResetTime: RESET_MONTHLY,
      SubscribeTime: RESET_MONTHLY - 30 * 24 * 60 * 60 * 1000,
    },
  },
};

test("maps GetAFPUsage periods into native OpenChamber quota windows", () => {
  const result = toUsageData(fixture);

  assert.equal(result.ok, true);
  assert.equal(result.configured, true);
  assert.equal(result.planLabel, "Agent Plan Medium（个人版）");
  assert.deepEqual(Object.keys(result.usage.windows), ["5h", "weekly", "monthly"]);
  assert.equal(result.usage.windows["5h"].usedPercent, 9.163996);
  assert.equal(result.usage.windows["5h"].windowSeconds, 18000);
  assert.equal(result.usage.windows.weekly.windowSeconds, 604800);
  assert.equal(result.usage.windows.monthly.windowSeconds, 2592000);
  assert.equal(result.usage.windows["5h"].resetAt, RESET_5H);
});

test("accepts the numeric strings returned by GetAFPUsage", () => {
  const result = toUsageData(fixture);
  assert.equal(result.usage.windows.weekly.usedPercent, 916.3996 / 35000 * 100);
});

test("uses the actual billing-window duration when SubscribeTime is available", () => {
  const payload = structuredClone(fixture);
  payload.Result.AFPMonthly.SubscribeTime = RESET_MONTHLY - 31 * 24 * 60 * 60 * 1000;

  const result = toUsageData(payload);
  assert.equal(result.usage.windows.monthly.windowSeconds, 2678400);
});

test("caps displayed usage at 100 percent", () => {
  const payload = structuredClone(fixture);
  payload.Result = {
    PlanType: "Medium",
    AFPFiveHour: {
      Used: "12000",
      Quota: "10000",
      ResetTime: RESET_5H,
      SubscribeTime: RESET_5H - 18000000,
    },
  };

  const result = toUsageData(payload);
  assert.equal(result.usage.windows["5h"].usedPercent, 100);
});

test("reports an unsubscribed account without hiding the credential error location", () => {
  assert.throws(
    () => toUsageData({ Result: null }),
    (error) => error instanceof UsageDataError && error.configured === true,
  );
});

test("rejects invalid quota data instead of drawing a misleading card", () => {
  const payload = structuredClone(fixture);
  payload.Result.AFPFiveHour.ResetTime = "not-a-date";

  assert.throws(() => toUsageData(payload), UsageDataError);
});

test("leaves used and remaining percentages and progress bars to OpenChamber", () => {
  const result = toUsageData(fixture);
  for (const window of Object.values(result.usage.windows)) {
    assert.equal(Number.isFinite(window.usedPercent), true);
    assert.equal("valueLabel" in window, false);
    assert.equal("value" in window, false);
    assert.equal("creditsUsed" in window, false);
  }
});
