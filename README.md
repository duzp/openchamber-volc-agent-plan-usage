# openchamber-volc-agent-plan-usage

一个面向 **OpenChamber** 的火山方舟 **Agent Plan 个人版用量扩展**。通过火山引擎 AK/SK 直接查询官方 `GetAFPUsage` 接口，将 5 小时、每周和每月 AFP 额度接入 OpenChamber 原生 Usage 界面。

## 功能

- 在 **Settings → Usage** 中显示 Agent Plan 套餐卡片。
- 展示 5 小时、每周、每月额度的使用百分比、剩余百分比、重置时间和原生进度条。
- 跟随 OpenChamber 的 **Used / Remaining** 模式切换已用与剩余视图。
- 可加入顶部 Usage 浮层、Work Status、桌面托盘和手机端用量弹层。
- 使用 OpenChamber 环境变量中的 AK/SK，不依赖 Ark CLI 登录状态。
- 60 秒缓存与并发请求合并，避免重复查询。
- 提供鉴权失败、权限不足、网络超时和套餐不存在等明确提示。

> **界面说明：**OpenChamber 的 Work Status 原生摘要目前只显示百分比和重置时间；完整进度条位于 Settings → Usage 的用量卡片中。

## 工作原理

扩展本地服务执行以下只读请求：

```text
POST https://ark.cn-beijing.volcengineapi.com/?Action=GetAFPUsage&Version=2024-01-01
```

服务使用 `VOLC_ACCESSKEY` 和 `VOLC_SECRETKEY` 生成火山引擎 V4 签名，再把返回的 AFP 额度映射为 OpenChamber 原生 `usage.windows`。

| GetAFPUsage 字段 | OpenChamber 窗口 |
| --- | --- |
| `AFPFiveHour` | 5 小时额度 |
| `AFPWeekly` | 每周额度 |
| `AFPMonthly` | 每月额度 |

## 前置条件

- OpenChamber **2.6.0 或更新版本**。
- 火山方舟 Agent Plan 个人版套餐。
- 对应账号的 Access Key ID 和 Secret Access Key。
- AK/SK 所属 IAM 身份具有火山方舟管控面读取权限。

建议使用权限受限的 IAM 用户 Access Key，而不是主账号的长期高权限 Access Key。

## 配置 AK/SK

打开 **OpenChamber → Settings → General → Environment variables**，分别添加：

| 变量名 | 内容 |
| --- | --- |
| `VOLC_ACCESSKEY` | Access Key ID |
| `VOLC_SECRETKEY` | Secret Access Key |

保存后刷新 Usage。扩展直接读取 OpenChamber 用户级 `environment.json`，不需要另存凭据，也不会在设置页面中回显密钥。

## 安装

### 1. 获取源码或下载拓展zip

```bash
git clone https://github.com/duzp/openchamber-volc-agent-plan-usage.git
cd openchamber-volc-agent-plan-usage
```

仓库已经包含构建后的 `service/main.js`，正常安装扩展不需要先安装 npm 依赖。

### 2. 添加扩展

1. 打开 **Settings → Extensions**。
2. 在 **Folder, ZIP, or URL** 中填入本仓库内 `agent-plan-usage` 文件夹的绝对路径。
3. 点击 **Add**。
4. 批准 **Run a local service** 和 **Reports usage like a built-in provider** 权限。

### 3. 启用显示入口

1. 打开 **Settings → Usage**。
2. 找到 **Agent Plan 用量**卡片。
3. 开启 **Show in Work Status**。

## 开发与测试

进入扩展目录：

```bash
cd agent-plan-usage
npm install
npm test
npm run build
npm run check
```

使用真实 OpenChamber AK/SK 配置执行端到端只读验证：

```bash
npm run smoke
```

`npm run smoke` 只输出套餐档位和额度窗口名称，不输出密钥或账号敏感信息。

## 项目结构

```text
agent-plan-usage/
├── package.json                 # OpenChamber 扩展清单与开发脚本
├── service/
│   ├── main.source.js           # 本地 HTTP 服务、缓存与错误处理
│   ├── main.js                  # 构建后的单文件服务，扩展实际加载
│   ├── credentials.js           # 读取 OpenChamber AK/SK 环境变量
│   ├── volcengine.js            # V4 签名与 GetAFPUsage 请求
│   └── usage.js                 # 原生 Usage 数据映射
├── scripts/
│   ├── check-package.js         # 扩展包检查
│   └── smoke-test.js            # 真实接口端到端验证
└── tests/                       # 签名、凭据与额度映射测试
```

## 安全说明

- 扩展不会复制、打印或上传 AK/SK。
- AK/SK 不会写入源码、ZIP 或扩展日志。
- 本地服务仅监听 `127.0.0.1`，并校验 OpenChamber 服务令牌。
- `quota.providers` 为空，不读取 OpenCode 保存的模型提供商凭证。
- 查询仅访问火山方舟官方 HTTPS 管控面接口。
- 仓库不包含环境变量文件和依赖目录。

## 数据口径

本扩展显示的是 **Agent Plan AFP 套餐额度快照**，不是本地 Token 统计，也不是已结算账单。模型调用明细和实际账单请以火山方舟控制台及费用中心为准。

## 相关文档

- [OpenChamber Extensions](https://docs.openchamber.dev/extensions/)
- [OpenChamber Usage Provider API](https://docs.openchamber.dev/sdk/host/#usage-providers)
- [火山方舟用量与诊断](https://ark.volcengine.com/region:cn-beijing/docs/usage-and-diagnostics)
- [火山引擎 Access Key 签名](https://docs.volcengine.com/docs/6369/67269?lang=zh)

更详细的安装与故障排查说明见 [`agent-plan-usage/README.md`](./agent-plan-usage/README.md)。
