# 架构设计

本文描述 Codex Theme Studio 公开预览版的运行边界、模块模型和兼容策略。产品总览见 [README](../README.md)。

## 设计原则

1. Codex 安装包保持不变，不解包、不重签、不替换资源。
2. 浏览器只提交受约束的数据，不拥有任意文件、shell、CSS 或 JavaScript 能力。
3. 所有主题输出由 Helper 确定性生成，输入相同则输出相同。
4. DOM 增强找不到目标时必须降级，不能阻止背景和基础颜色工作。
5. 应用、暂停和 renderer 重建都必须可重复执行。

## 分层

```text
Browser Studio
    │ token-protected localhost JSON API
    ▼
Local HTTP server
    ├── ThemeSchema   字段白名单与范围验证
    ├── ThemeStore    JSON / 图片原子存储
    ├── RuntimeState  当前主题与 CDP 会话
    └── ThemeSupervisor
            ├── CodexAppController
            ├── CDP discovery / evaluate
            └── deterministic ThemeRenderer
                        │
                        ▼
                 Codex main renderer
```

### Browser Studio

- 自动铺满 Studio 中央可用区域；内部布局以 1512×944 实测窗口为基线，通过容器单位响应式缩放。
- 本地解码图片和提取调色板。
- 维护未保存 draft、当前选择模块与交互状态。
- 只调用主题 CRUD、状态、应用和暂停等固定 API。

### Local HTTP server

- 只监听 `127.0.0.1`。
- 静态页面不需要令牌，但 API 必须同时通过 token、Host、Origin 和 Fetch Metadata 校验。
- 没有文件浏览、通用命令或通用 CDP evaluate 路由。

### ThemeStore

- 读取内置主题和用户主题，内置主题只读。
- 检查 ID、真实路径、图片签名、大小和后缀。
- 创建主题时先写临时目录，再原子 rename。
- 无效或半写入主题在列表阶段被忽略。

### ThemeSupervisor

- 串行化应用与暂停操作，避免并发重启/注入。
- 复用已有受管理 CDP 会话；必要时请求一次正常重启。
- 监控 renderer target，发现新 target 时检查主题标记并补注入。
- 保存当前主题 ID 和 CDP 端口，以便 Helper 自身重启后继续恢复。

## 主题模型

主题 Schema 版本当前为 1。核心结构：

```json
{
  "schemaVersion": 1,
  "id": "quiet-orbit-ab12cd34",
  "name": "Quiet Orbit",
  "palette": {
    "accent": "#73DACA",
    "secondary": "#8AA7FF",
    "surface": "#12151A",
    "text": "#EEF2F5"
  },
  "material": {
    "glassOpacity": 0.82,
    "blur": 20,
    "radius": 16,
    "backdropDim": 0.28
  },
  "composition": {
    "positionX": 50,
    "positionY": 50,
    "scale": "cover"
  },
  "copy": {
    "kicker": "CODING WITH CONTEXT",
    "headline": "今天想构建什么？",
    "subtitle": "主题定义保持简单，体验保持完整。"
  },
  "welcome": {
    "placement": "native",
    "positionX": 50,
    "positionY": 22,
    "alignment": "center",
    "visibility": {
      "icon": true,
      "copy": true,
      "cards": [true, true, true, true]
    },
    "modules": {
      "icon": { "offsetX": 0, "offsetY": 0 },
      "copy": { "offsetX": 0, "offsetY": 0 },
      "cards": { "offsetX": 0, "offsetY": 0 }
    },
    "cardLabels": null
  },
  "sidebar": {
    "brand": "Codex",
    "visibility": {
      "newTask": true,
      "scheduled": true,
      "plugins": true,
      "sites": true,
      "pullRequests": true,
      "chat": true
    }
  },
  "hero": "hero.webp"
}
```

`welcome.modules` 使用相对 Codex 主内容区的百分比偏移，因此同一主题能随窗口尺寸缩放。当前 Studio 不再编辑旧版整组欢迎区位移；加载到编辑器时会回到 `native`，再应用独立模块偏移。Renderer 仍接受旧字段，保证磁盘上的旧主题可被读取和暂停。

`cardLabels` 为 `null` 时保留 Codex 原生卡片文本；存在时必须恰好四项。Renderer 优先读取卡片按钮的 `aria-labelledby`，避免依赖不稳定的嵌套层级。

## Studio 预览模型

Studio 中央画布使用 CSS Grid 自动占满可用宽高，不写入固定像素尺寸，也不维持截图宽高比。预览内部以实测 Codex 窗口作为比例基线：侧边栏约占总宽度 `18.2%`，输入框约占主内容宽度 `59.5%`，底部间距约占预览高度 `1.7%`。其余尺寸使用容器查询单位，因此面板宽度或窗口高度变化时会同步缩放，避免出现画布底部留白或横向漂移。

编辑态只在 Studio DOM 上增加选择框、模块标签、拖拽光标和 `contenteditable`。主题保存后只保留白名单数据；干净预览和 Codex renderer 均不会收到这些编辑器装饰。

## 模块到 Codex DOM 的映射

| Studio 模块 | Renderer 目标 | 能力 | 降级行为 |
| --- | --- | --- | --- |
| Sidebar | `.app-shell-left-panel` | 品牌字符、六个已知入口显隐 | 未找到入口时跳过该入口 |
| Icon | `[data-testid="home-icon"]` | 显隐、相对偏移 | 保留原生图标位置 |
| Copy | 原生 heading + 注入 kicker/subtitle | 文案、对齐、显隐、相对偏移 | 保留背景和基础颜色 |
| Cards | home suggestions wrapper | 四卡显隐、文本、相对偏移 | 未命中的卡片保留原生状态 |
| Composer | `.composer-surface-chrome` | 材质与颜色 | 退化为 Codex 原生输入框 |

只有非零模块偏移才写入覆盖 transform，避免破坏 Codex 图标自身可能存在的旋转或缩放。

## Renderer 应用顺序

1. 创建或更新唯一的 `#codex-theme-studio-style`。
2. 写入根主题标记，用于 probe 和幂等判断。
3. 应用侧边栏品牌与入口显隐。
4. 定位首页 heading，创建或复用 kicker/subtitle。
5. 应用文案、对齐、模块显隐和卡片文本。
6. 根据主内容区尺寸计算模块像素偏移。
7. 建立 MutationObserver 和 resize 监听，DOM 重建或窗口缩放时重新匹配。

暂停时只移除本项目创建的 style、属性和节点，并恢复记录过的原始文字。

## 应用状态机

```text
idle
  → loading-theme
  → locating-codex
  → stopping-codex       (仅第一次受管理会话)
  → launching-codex      (仅第一次受管理会话)
  → waiting-for-renderer
  → injecting
  → active

任意应用阶段 → error → retry
active → paused
active → injecting       (主题切换或 renderer 重建)
```

## 兼容策略

注入分为三级：

1. 根层：页面背景、颜色变量和 color-scheme，最少依赖 DOM。
2. 稳定表面：侧栏、main、composer、dialog 等已有语义类名或 role。
3. 实验增强：首页文案、卡片、消息气泡与操作栏，允许局部降级。

每次注入返回 selector 命中统计。后续 0.2.0 会把统计扩展成可视化兼容性报告，并按 Codex 版本维护基线。

## 为什么不提供任意 CSS

主题文件是可导入资产。允许任意 CSS 会带来数据读取、界面覆盖、钓鱼和升级后不可控选择器等风险；允许任意 JavaScript 则直接突破 renderer 边界。因此当前 Schema 只暴露产品明确支持的 token 和布尔开关，由内部 renderer 映射到固定规则。
