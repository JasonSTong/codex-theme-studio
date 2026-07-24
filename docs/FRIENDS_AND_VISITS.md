# 好友与宠物串门

本文说明 `codex-theme-studio` 与独立 `codex-companion-service` 之间的协议边界、用户流程、状态机和部署要求。

## 目标

- 好友关系是真实的服务端关系，不伪装成主题配置或本地演示数据。
- 串门激活后，本机始终加载对方的宠物：好友来访时加载访客宠物，自己的宠物外出时加载主人宠物；Codex 自带宠物不会被替换。
- 主题定义外观，好友服务定义身份与事件；任意一边故障都不影响另一边基本运行。
- 不提供省电模式。动画遵守系统 `prefers-reduced-motion`，通讯按一次长轮询和 30 秒心跳控制。

## 项目边界

```mermaid
flowchart LR
    Studio[Theme Studio] -->|pet.social.enabled + serviceUrl| Theme[theme.json]
    Theme --> Renderer[Codex pet runtime]
    Renderer -->|narrow CDP binding| Helper[Local Helper]
    Helper -->|register / Bearer token over HTTPS| Service[Companion Service]
    Service --> Store[(companion.json)]
    Renderer -->|remote pet snapshot| PetSlot[Native-pet sidecar]
    Renderer -. local fallback .-> LocalVisit[Local visit state]
```

`theme.json` 只允许：

```json
{
  "pet": {
    "social": {
      "enabled": true,
      "serviceUrl": "https://pet.unreal.ink"
    }
  }
}
```

设备令牌保存在 Codex renderer 的本地存储中，key 含规范化后的服务地址。切换到另一个服务不会把原令牌发送给新服务；切回原地址可以恢复原身份。

## 用户流程

### 建立身份与好友

1. Codex 第一次打开好友面板时没有身份，用户输入显示名称。
2. 客户端调用 `POST /v1/register`，服务端返回一次性明文设备令牌和公开资料。
3. 服务端只保存令牌 SHA-256 摘要；客户端保存明文令牌。
4. 用户分享 8 位好友码。另一方发送申请，接收方接受或忽略。
5. 若双方分别发送了待处理申请，第二次申请自动把原申请转成已接受，避免重复操作。
6. 固定好友码 `CODEXPET` 对应始终在线的官方演示账号；添加时由服务端立即建立关系，不需要第二台设备确认。

### 串门

普通好友需要接收方处理邀请；官方好友会立即接待。会话进入 `active` 后，双方客户端都将“对方宠物”映射到原生宠物旁的 sidecar。官方账号没有自定义图片，其宠物直接复用当前 Codex 原生精灵图和动画帧。

```mermaid
stateDiagram-v2
    [*] --> Pending: 好友发送邀请
    Pending --> Active: 接收方接待
    Pending --> Declined: 接收方婉拒
    Pending --> Cancelled: 发送方取消
    Active --> Active: 任一方互动
    Active --> Ended: 任一方结束 / 删除好友
    Declined --> [*]
    Cancelled --> [*]
    Ended --> [*]
```

- 同一对好友同一时间只能存在一个 `pending` 或 `active` 会话。
- 一个接收方同一时间只接待一只远端宠物。
- 邀请携带当时的宠物快照：名字、台词和可选图片 Data URL。
- 图片快照最大 1.2 MB。客户端在主题图片超过约 1.15 MB 时主动省略图片，服务端再次做硬限制。
- 活跃访客作为 `buddy` 渲染，比例、停靠点和动作取当前主题的访客样式，内容取远端快照。
- 点击远端访客会记录一次服务端互动；双方事件流随后刷新互动次数。

## 通讯模型

客户端启动后并行获取：

- `GET /v1/me`
- `GET /v1/friends`
- `GET /v1/friend-requests`
- `GET /v1/visits`

之后保持一条 `GET /v1/events?cursor=...&timeout=20000` 长轮询。收到事件后刷新上述快照；网络失败时等待 3 秒重连。另有 30 秒心跳更新在线时间与当前宠物快照。

长轮询使用递增游标，不承诺消息队列语义。事件用于提示客户端刷新，真实状态始终以资源接口为准，因此重复事件、renderer 重建或短暂断网不会造成重复好友或重复串门。

## 模块拆分

客户端：

- `src/codex/pet-runtime.mjs`：宠物 DOM、好友面板和用户动作。
- `src/codex/pet-social.mjs`：身份凭证、REST、心跳、长轮询和远端访客映射。
- `src/codex/pet-social-bridge.mjs`：绕过 Codex 固定 CSP 的受限 CDP 请求桥与 HTTPS 代发。
- `src/codex/pet-visit.mjs`：服务未启用时的本地访客状态机。
- `src/codex/pet-styles.mjs`：宠物、好友面板、在线状态和深浅主题样式。

服务端：

- `src/server.mjs`：HTTP、路由、CORS、body 上限和错误映射。
- `src/service.mjs`：身份、好友、串门和事件业务规则。
- `src/store.mjs`：串行事务、临时文件与原子 rename。
- `src/security.mjs`：令牌、摘要比较、安全响应头和来源检查。

## 失败与恢复

| 场景 | 行为 |
| --- | --- |
| 服务未启动 | 好友面板显示离线，本地访客预览仍可使用 |
| renderer 重建 | 旧长轮询被中止；主题恢复后读取本地令牌并重新同步 |
| 令牌失效 | 服务返回 401，客户端移除该服务地址下的本地凭证并提示重建身份 |
| 邀请处理时断网 | 用户可刷新；服务端状态是唯一事实来源 |
| 双方同时申请 | 自动接受原待处理申请，只创建一条好友关系 |
| 重复邀请 | 服务返回 409，不创建第二个活跃会话 |
| 删除好友 | 删除关系并结束双方仍为 pending/active 的会话 |
| 忘记本机身份 | 只移除当前服务地址的本地令牌，服务端数据保持不变 |
| 删除服务端身份 | 清理好友、申请、串门和事件，旧设备令牌立即失效 |

## 部署

本机演示直接使用默认 `127.0.0.1:43128`。两台机器互访时，应把服务部署到双方可访问的主机：

1. 使用 Node.js 22+ 启动服务；数据目录挂载到持久卷。
2. 服务进程仍监听内网地址，由反向代理提供公网 HTTPS。
3. Studio 中填写不含参数、fragment 或凭证的 HTTPS 地址；允许安全的反向代理路径前缀。
4. 备份 `companion.json`，并确保日志不会记录 `Authorization` header。

当前 JSON store 适合单进程个人部署和小规模演示。多实例、水平扩容、管理后台、账号恢复和推送通知不在这一版范围内；需要扩展时应先把 store 接口替换成带事务和唯一约束的数据库实现。

## 验证

客户端项目：

```bash
npm run verify
```

服务端项目：

```bash
cd ../codex-companion-service
npm run verify
```

服务端集成测试覆盖双用户注册、好友申请与接受、互加自动接受、在线好友、邀请、接待、互动、结束、事件长轮询、重复邀请拒绝、CORS 和重启后持久化。
