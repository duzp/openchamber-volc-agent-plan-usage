# Agent Plan 用量 for OpenChamber

把火山方舟 **Agent Plan 个人版**的 AFP 套餐额度接入 OpenChamber 原生用量界面。

显示位置：

- **Settings → Usage**
- 顶部 Usage / Rate limits 浮层
- **Work Status**
- 桌面托盘与手机端用量弹层（在 Usage 中开启 **Show in Work Status**）

每个周期显示原生**进度条、已用/剩余百分比和重置时间**。百分比与进度条跟随 OpenChamber Usage 的 **Used / Remaining** 模式自动切换。

## 鉴权方式

扩展直接调用火山方舟管控面 `GetAFPUsage` 接口，使用 **Access Key ID / Secret Access Key（AK/SK）**进行 V4 签名，不再依赖 Ark CLI 登录状态。

在 OpenChamber 的 **Settings → General → Environment variables** 中分别配置：

| 变量名 | 内容 |
| --- | --- |
| `VOLC_ACCESSKEY` | Access Key ID |
| `VOLC_SECRETKEY` | Secret Access Key |

扩展从 OpenChamber 用户级 `environment.json` 读取这两个变量。不会复制凭据，不会在界面、日志或 ZIP 中写入密钥，也不会读取 OpenCode 保存的模型提供商凭证。

建议使用权限受限的 IAM 用户 Access Key，而不是主账号的长期高权限 Access Key。

## 前置条件

- OpenChamber **2.6.0 或更新版本**。
- 已配置上述两个 OpenChamber 环境变量。
- 当前 AK/SK 对应账号拥有生效中的 Agent Plan 个人版套餐及管控面读取权限。

Node.js 只在重新构建或运行测试时需要；正常运行使用 OpenChamber 自带的主机运行时。

## 安装或升级

在 OpenChamber 中打开 **Settings → Extensions**，选择以下任意一种方式：

- 开发模式：填入本文件夹的绝对路径并选择 **Add**。
- 普通安装：选择打包好的 `agent-plan-usage.zip` 并选择 **Add**。

批准 **Run a local service** 和 **Reports usage like a built-in provider** 权限，然后：

1. 打开 **Settings → Usage**。
2. 找到 **Agent Plan 用量**卡片。
3. 开启 **Show in Work Status**，即可加入顶部浮层、Work Status 和桌面托盘。

ZIP 安装不会自动更新。升级时先移除旧版，再添加新 ZIP；OpenChamber 中保存的环境变量不会因扩展升级而删除。

## 数据说明

扩展调用：

```text
POST https://ark.cn-beijing.volcengineapi.com/?Action=GetAFPUsage&Version=2024-01-01
```

| GetAFPUsage 字段 | OpenChamber 窗口 |
| --- | --- |
| `AFPFiveHour` | 5 小时额度 |
| `AFPWeekly` | 每周额度 |
| `AFPMonthly` | 每月额度 |

`Used / Quota` 用于计算已用百分比，OpenChamber 自动派生剩余百分比和进度条；`ResetTime` 用于重置倒计时；存在有效的 `SubscribeTime` 时使用真实计费周期长度。

这里显示的是**套餐 AFP 额度快照**，不是本地 Token 统计，也不是已结算账单。

## 故障排查

- **提示配置环境变量**：在 **Settings → General → Environment variables** 中检查两个名称是否完全一致，保存后刷新 Usage。
- **鉴权失败或权限不足**：确认 AK/SK 配对正确，并检查 IAM 身份是否有火山方舟管控面读取权限。
- **没有生效中的套餐**：确认该 AK/SK 所属账号与购买 Agent Plan 个人版的账号一致。
- **修改代码后没有变化**：重新构建，并在扩展面板中重载或重新添加开发目录。

## 开发

```sh
npm install
npm run build
npm test
npm run smoke
npm run check
```

`npm run smoke` 会启动打包后的本地服务，使用 OpenChamber 中保存的 AK/SK 查询一次真实额度，并验证 `/health` 与 `/quota` 协议；只输出套餐档位和窗口名称，不输出密钥或绝对用量。

主要文件：

- `service/main.source.js`：本地 HTTP 服务、缓存与错误处理。
- `service/credentials.js`：读取 OpenChamber 的 `VOLC_ACCESSKEY` / `VOLC_SECRETKEY`。
- `service/volcengine.js`：火山引擎 V4 签名与 `GetAFPUsage` 请求。
- `service/usage.js`：API 数据到 OpenChamber 用量结构的纯函数映射。
- `service/main.js`：构建后的单文件服务，扩展实际加载此文件。
- `tests/`：签名公开测试向量、凭据读取和额度映射测试。
