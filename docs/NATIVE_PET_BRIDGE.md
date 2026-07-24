# 原生 Codex 宠物桥接

主题管理器把 Codex 自带宠物视为独立的原生能力。选择“Codex 原生”时不改动其外观；选择像素宠物时，在原有宠物按钮内挂载可逆的精灵图层，并继续以 Codex 原生状态作为动作信号。桥接只连接 `avatar-overlay` renderer，主界面主题注入仍明确排除该 renderer。

官方 Pets 文档：[Pets in Codex](https://learn.chatgpt.com/docs/pets?surface=app)

## 已验证边界

| 能力 | 状态 | 实现方式 |
| --- | --- | --- |
| 发现原生宠物窗口 | 已验证 | 仅接受回环 CDP 中的 `app://…avatar-overlay` page target |
| 判断宠物是否已唤醒 | 已验证 | `[data-testid="avatar-mascot-button"]` 与 `[data-testid="codex-avatar"]` |
| 读取位置与尺寸 | 已验证 | `getBoundingClientRect()`，不写回原生节点 |
| 读取 Running / Needs input / Ready / Blocked | 已验证 | 本地化 `aria-label` 归一化，不读取任务正文 |
| 监听原生状态变化 | 已验证 | 有界 `MutationObserver` + `requestAnimationFrame` 合并刷新 |
| 挂载扩展组件锚点 | 已验证 | 原生宠物旁的独立 `aside`，根节点 `pointer-events: none` |
| 原生宠物点击计入成长 | 已验证 | 捕获阶段只观察点击，通过本地存储桥发送 `care/pat`；不阻止原点击 |
| 自定义像素宠物逐帧动作 | 已验证 | 4×4 透明精灵表；待机、工作、完成、受阻、休息映射原生 `data-avatar-state` |
| 摸摸、喂食、玩耍动作 | 已验证 | 点击或右键菜单触发独立画格序列，结束后恢复当前原生状态动作 |
| 稳定动作与持续休息 | 已验证 | 工作序列只播放一次后保持稳定帧；手动休息保持睡眠帧，直到新动作或原生任务状态变化 |
| 显示成长摘要 | 已验证 | 可选 `Lv + 状态` sidecar，点击打开主 renderer 的宠物中心 |
| 访问好友服务 | 已验证 | 主 renderer 通过命名 CDP binding 请求，本地 Helper 仅代发受限 HTTPS JSON API |
| 应用、恢复和暂停生命周期 | 已验证 | ThemeSupervisor 安装、重连和完整 cleanup |
| 强制原生宠物执行私有动画 | 不支持 | Codex 没有公开控制 API，不调用 React 私有状态 |
| 把远端访客注册成第二只“原生宠物” | 不支持 | 访客必须由主题管理器自己的 sidecar 组件渲染 |

## 运行结构

```mermaid
flowchart LR
    Supervisor[ThemeSupervisor] --> Main[Codex main renderer]
    Supervisor -->|dedicated CDP target| Pet[avatar-overlay]
    Pet --> Snapshot[Awake / Bounds / Status / Activity count]
    Snapshot --> Anchor[Non-invasive sidecar anchor]
    FriendUI[Friends and visitor UI] -->|narrow CDP request binding| Supervisor
    Supervisor -->|HTTPS JSON allowlist| Companion[Companion Service]
    FriendUI --> Anchor
```

原生宠物继续负责 Codex 自己的任务状态。原生预设完全沿用 Codex 动画；像素预设只读取 `idle / running / ready / blocked / sleeping` 等外显状态，再播放自己的逐帧序列，不调用 React 私有状态。成长、照顾动作、好友、串门邀请、访客形象、互动与历史属于扩展组件。点击宠物会在不改变原事件的前提下记录一次“摸摸”。

精灵表作为运行时资源经专用 CDP 会话直送 `avatar-overlay`，不写入 Codex 的 localStorage，也不会上传好友服务。localStorage 只传递成长摘要、访客快照和小型命令，避免与 Codex 自身缓存争夺配额。

好友通信不修改 Codex 的 CSP，也不直接从 renderer 发起公网请求。命名 binding 只传递请求 ID、固定 API 路径、允许的方法、设备令牌和有大小上限的 JSON；Helper 会重新校验 HTTPS 地址、路径、方法、令牌格式、请求体与响应体大小，并拒绝重定向。停止 Helper、暂停主题或 renderer 导航时，进行中的请求会取消并清理。

## 回滚

桥接卸载会停止逐帧计时器、断开 observer、取消待执行 animation frame、移除 resize listener、删除自定义精灵和 sidecar，并恢复原生宠物可见性。不会删除原生宠物节点。
