const WINDOWS = [
  { field: "AFPFiveHour", label: "5h", fallbackSeconds: 5 * 60 * 60 },
  { field: "AFPWeekly", label: "weekly", fallbackSeconds: 7 * 24 * 60 * 60 },
  { field: "AFPMonthly", label: "monthly", fallbackSeconds: 30 * 24 * 60 * 60 },
];

export class UsageDataError extends Error {
  constructor(message, { configured = true } = {}) {
    super(message);
    this.name = "UsageDataError";
    this.configured = configured;
  }
}

function finiteNumber(value, field) {
  const number = Number(value);
  if (!Number.isFinite(number)) {
    throw new UsageDataError(`GetAFPUsage 返回了无效的 ${field} 数值。`);
  }
  return number;
}

function timestamp(value, field) {
  const numeric = Number(value);
  if (Number.isFinite(numeric) && numeric > 0) {
    return numeric < 1_000_000_000_000 ? numeric * 1000 : numeric;
  }
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) {
    throw new UsageDataError(`GetAFPUsage 返回了无效的 ${field} 时间。`);
  }
  return parsed;
}

function clampPercent(value) {
  return Math.max(0, Math.min(100, value));
}

function tierLabel(tier) {
  const text = String(tier ?? "").trim();
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : "个人版";
}

export function toUsageData(payload) {
  const plan = payload && Object.hasOwn(payload, "Result") ? payload.Result : payload;
  if (!plan || typeof plan !== "object" || Array.isArray(plan)) {
    throw new UsageDataError("当前 Access Key 对应账号没有生效中的 Agent Plan 个人版套餐。");
  }

  const windows = {};
  for (const definition of WINDOWS) {
    const period = plan[definition.field];
    if (!period) continue;

    const used = finiteNumber(period.Used, `${definition.field}.Used`);
    const total = finiteNumber(period.Quota, `${definition.field}.Quota`);
    const resetAt = timestamp(period.ResetTime, `${definition.field}.ResetTime`);
    if (used < 0 || total <= 0) {
      throw new UsageDataError(`GetAFPUsage 返回了无效的 ${definition.field} 额度。`);
    }

    const subscribeAt = Number(period.SubscribeTime);
    const actualSeconds = Number.isFinite(subscribeAt) && subscribeAt > 0
      ? Math.round((resetAt - timestamp(subscribeAt, `${definition.field}.SubscribeTime`)) / 1000)
      : 0;

    windows[definition.label] = {
      usedPercent: clampPercent((used / total) * 100),
      windowSeconds: actualSeconds > 0 ? actualSeconds : definition.fallbackSeconds,
      resetAt,
    };
  }

  if (Object.keys(windows).length === 0) {
    throw new UsageDataError("当前 Access Key 对应账号没有可显示的 Agent Plan 个人版额度。");
  }

  return {
    ok: true,
    configured: true,
    planLabel: `Agent Plan ${tierLabel(plan.PlanType)}（个人版）`,
    usage: { windows },
  };
}
