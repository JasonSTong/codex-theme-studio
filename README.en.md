# Codex Theme Studio — Visual Theme Editor for Codex Desktop

[简体中文](README.md) · [English](README.en.md)

> A local-first theme Studio for Codex Desktop on macOS: design in a browser, store everything locally, and hot-apply a validated theme through a restricted CDP session.

Codex Theme Studio is a visual Codex Desktop theme manager, theme editor, and customization tool with live preview, draggable modules, light/dark palettes, local backgrounds, hot reload, and one-click native UI restoration.

![Codex Theme Studio live workspace with the Genshin Yae Miko theme](docs/assets/screenshots/studio-genshin-yae-miko-live.jpg)

Public preview: `0.0.1` · Platform: macOS · Runtime: Node.js 22+

This is an independent, clean-room implementation. It does not include code or assets from third-party theme projects, modify `app.asar`, or replace files inside the Codex application. It is not an official OpenAI product.

## Live theme previews

Every screenshot below comes from the running Studio and shows the real theme library, live preview, and inspector. The preview uses only built-in sample copy; it contains no user Codex conversations, tasks, or workspace data.

<p align="center">
  <img src="docs/assets/screenshots/studio-codex-2007-live.jpg" alt="Live Codex 2007 classic blue theme in Studio" width="100%">
  <br><sub>Codex 2007 · Native Classic Blue</sub>
</p>

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/assets/screenshots/studio-rick-morty-live.jpg" alt="Live Rick and Morty theme in Studio"><br>
      <sub>Rick &amp; Morty · Interdimensional Lab</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/assets/screenshots/studio-ink-jianghu-live.jpg" alt="Live Ink Jianghu theme in Studio"><br>
      <sub>Ink Jianghu</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/assets/screenshots/studio-cyber-changan-live.jpg" alt="Live Cyber Chang'an theme in Studio"><br>
      <sub>Cyber Chang'an</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/assets/screenshots/studio-abyssal-fall-live.jpg" alt="Live Abyssal Fall theme in Studio"><br>
      <sub>Abyssal Fall</sub>
    </td>
  </tr>
</table>

## Contents

- [Live theme previews](#live-theme-previews)
- [Why this approach](#why-this-approach)
- [Features](#features)
- [Modular Studio](#modular-studio)
- [Native pet and friend visits](#native-pet-and-friend-visits)
- [Architecture](#architecture)
- [Quick start](#quick-start)
- [First apply and hot updates](#first-apply-and-hot-updates)
- [Theme format](#theme-format)
- [Data and privacy](#data-and-privacy)
- [Security model](#security-model)
- [Development and testing](#development-and-testing)
- [Troubleshooting](#troubleshooting)
- [Compatibility and limitations](#compatibility-and-limitations)
- [Roadmap](#roadmap)

## Why this approach

Patching the Codex application bundle may appear simple, but updates, code signing, rollback, and recovery become fragile. This project keeps the application bundle untouched:

1. The Web Studio edits constrained theme data and never writes into Codex.
2. A local Helper owns theme storage, process state, and deterministic rendering.
3. Codex receives generated CSS and a small set of fixed text/visibility updates at runtime.
4. Pausing the theme—or launching Codex normally after the managed session ends—restores the native experience.

This gives fast hot switching, explicit failure states, and a clear rollback path.

## Features

| Area | Current behavior |
| --- | --- |
| Theme library | Bundled themes are read-only; user themes are searchable and expose an inline delete action on hover/focus |
| Light and dark | A Codex theme can be light or dark; the Studio itself follows the macOS appearance |
| Hero image | PNG, JPEG, or WebP up to 8 MB, with focal point and `cover` / `contain` controls |
| Palette extraction | Derives accent, secondary, surface, and text colors from the selected image |
| Material | Opacity, blur, corner radius, and backdrop dimming |
| Home copy | Kicker, headline, subtitle, and four suggestion-card labels |
| Home modules | Icon, copy, and cards can be selected, dragged, reset, and hidden independently |
| Sidebar | Custom top-left brand text and visibility for six known navigation entries |
| Surface contrast | Messages, composer, dialogs, menus, dropdowns, and action icons adapt to the theme |
| Native pet | Keeps the Codex pet entry point and manages state, actions, and pixel appearances from a dedicated page |
| Friend visits | Friend codes, an official companion, visit states, and two-pet interactions; local themes and pets remain available when the service is offline |
| Hot apply | No restart after CDP is connected; renderer reloads are detected and healed |
| Reversible | Pause removes only this tool's runtime injection; the Codex bundle stays untouched |

## Modular Studio

The preview automatically fills the entire center workspace without a fixed screenshot frame or dead space. Its sidebar, home cluster, suggestion cards, and composer use a measured `1512 × 944` Codex window as the internal ratio baseline, then scale responsively with container units.

![Studio module editing concept](docs/assets/module-editor-concept.svg)

Editing model:

1. Choose Sidebar, Icon, Copy, Cards, or Composer in the top toolbar—or click the module on the canvas.
2. Drag Icon, Copy, or Cards. Offsets are stored as percentages of the main Codex content area.
3. Double-click the `Codex` wordmark, kicker, headline, subtitle, or a card label to edit in place.
4. Use the inspector for alignment, visibility, palette, material, and background controls.
5. Switch to Preview mode to hide selection outlines, module tags, and edit hover states.
6. Reset Module affects only the selected module.

Sidebar and Composer are currently fixed modules. They can be selected and configured, but they cannot be freely moved because they define core layout and input safety areas.

## Native pet and friend visits

The pet feature has its own settings page and can run by itself after restoring the default Codex theme. Studio reuses the Codex native pet container through a bridge, then layers local care state, action scheduling, pixel presets, and visits on top without modifying the Codex application bundle.

<p align="center">
  <img src="src/web/assets/pets/pixel-tanjiro.png" alt="Tanjiro pixel pet preset" width="120">
  &nbsp;&nbsp;
  <img src="src/web/assets/pets/pixel-frieren.png" alt="Frieren pixel pet preset" width="120">
  &nbsp;&nbsp;
  <img src="src/web/assets/pets/pixel-han-li.png" alt="Han Li pixel pet preset" width="120">
  &nbsp;&nbsp;
  <img src="src/web/assets/pets/pixel-tachikoma.png" alt="Tachikoma pixel pet preset" width="120">
</p>

- A local profile tracks level, mood, hunger, hygiene, and recent interactions.
- Feeding, cleaning, playing, resting, and visit interactions use explicit 5–10 second action windows; rest persists until another action starts.
- Drag direction, idle, and interactions use separate animation sequences. The sprite player follows action metadata and is not limited to nine frames.
- The context menu prefers the Codex Desktop native menu bridge and falls back to an HTML menu when unavailable.
- Friend features use an optional standalone service. The default endpoint is [`https://pet.unreal.ink`](https://pet.unreal.ink); local pet and theme features continue to work while it is disabled or offline.

See [Native Pet Bridge](docs/NATIVE_PET_BRIDGE.md) and [Friends and Visits](docs/FRIENDS_AND_VISITS.md) for runtime and protocol boundaries.

## Architecture

![Codex Theme Manager architecture concept](docs/assets/architecture-concept.svg)

```mermaid
flowchart LR
    Studio[Browser Studio] -->|token-protected JSON API| Helper[Local Helper]
    Helper --> Schema[Theme schema validation]
    Schema --> Store[(JSON + image)]
    Helper --> Renderer[Deterministic renderer]
    Renderer -->|loopback CDP| Codex[Codex Desktop]
    Codex -. renderer reload .-> Helper
    Helper -. automatic re-apply .-> Codex
```

### Responsibilities

- Browser Studio: preview, direct editing, image decoding and palette extraction. It has no arbitrary filesystem or process access.
- Local HTTP Server: listens on `127.0.0.1` only and validates token, Host, Origin, and Fetch Metadata.
- ThemeStore: validates manifests and image signatures, then writes through a temporary directory and atomic rename.
- ThemeSupervisor: detects existing CDP state and coordinates first restart, apply, pause, and renderer healing.
- Deterministic Renderer: emits CSS and fixed DOM operations from a whitelist. Themes cannot submit arbitrary CSS, JavaScript, or selectors.

### Apply lifecycle

```mermaid
stateDiagram-v2
    [*] --> Ready
    Ready --> Saving: save draft
    Saving --> LocatingCodex
    LocatingCodex --> StoppingCodex: first managed session
    StoppingCodex --> LaunchingCodex
    LaunchingCodex --> WaitingRenderer
    LocatingCodex --> Injecting: CDP already connected
    WaitingRenderer --> Injecting
    Injecting --> Active
    Active --> Injecting: renderer reload / theme switch
    Active --> Paused: pause theme
    Paused --> Injecting: apply again
    Injecting --> Error: selector or CDP failure
    Error --> LocatingCodex: retry
```

## Quick start

### Requirements

- macOS
- Codex Desktop installed
- Node.js `22` or newer
- A local browser

### Run

```bash
git clone https://github.com/JasonSTong/codex-theme-studio.git
cd codex-theme-studio
npm start
```

The project currently has no third-party runtime dependencies. Run `npm install` only if dependencies are added to `package.json` in a later release.

The Helper prints and opens a URL similar to:

```text
http://127.0.0.1:54321/?token=<random-per-launch-token>
```

Do not bookmark or share the complete URL. The token is valid only for that Helper process.

Run without opening a browser:

```bash
npm run start:no-open
```

Inspect local status:

```bash
node src/cli.mjs status
```

## First apply and hot updates

### First apply

If Codex was launched normally and is not yet in a Helper-managed CDP session:

1. Studio saves the theme.
2. A dialog explains that one normal restart is required; nothing happens until the user confirms.
3. The Helper asks Codex to quit normally and does not use `SIGKILL`.
4. Codex is reopened with a random CDP port; only loopback application targets are accepted.
5. The Helper finds the primary renderer and applies the theme.

Save any unsent composer text before confirming the restart.

### Later switches in the same session

Once CDP is connected:

- Theme changes are hot-applied without another restart.
- Copy, module offsets, visibility, color, and material changes can be saved and applied repeatedly.
- If navigation recreates the renderer, the Helper detects the new target and restores the active theme.

### After a normal exit

If Codex is fully closed and opened normally, the managed CDP session no longer exists. The next apply requires a new managed session. This project does not install a daemon, LaunchAgent, or login item.

## Theme format

Each theme is a strictly validated `theme.json` with an optional local image:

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
    "headline": "What do you want to build today?",
    "subtitle": "Keep the theme simple and the experience complete."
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
    "cardLabels": ["Explore and understand code", "Build a feature, app, or tool", "Review code and suggest changes", "Fix bugs and failures"]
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

Constraints:

- `offsetX / offsetY` range from `-100` to `100` and are relative to the main content width and height.
- `cardLabels` must contain exactly four strings. Omit it or use `null` to keep native Codex labels.
- `sidebar.brand` is limited to 24 characters.
- Colors must use six-digit hexadecimal notation.
- Themes cannot contain arbitrary CSS, JavaScript, shell commands, filesystem paths, or selectors.
- `placement / positionX / positionY` remain for legacy compatibility; the current Studio uses `welcome.modules` for independent positioning.

See [Architecture](docs/ARCHITECTURE.md) for the complete model.

## Data and privacy

Default data directory:

```text
~/Library/Application Support/CodexThemeStudio/
├── themes/
│   └── <theme-id>/
│       ├── theme.json
│       └── hero.png | hero.jpg | hero.webp
├── state.json
└── runtime.json
```

- Theme images and manifests stay on the local machine.
- Studio uses no remote CDN, fonts, analytics, or cloud synchronization.
- Theme data is not stored in Codex renderer `localStorage`.
- Deleting a user theme removes only that theme directory; it never touches Codex conversations, repositories, or workspaces.

For a manual backup, stop the Helper and copy the whole `CodexThemeStudio` directory. A portable import/export bundle is planned for 0.1.0.

## Security model

Primary controls:

- The HTTP server binds to IPv4 loopback `127.0.0.1`; web and CDP ports are selected dynamically.
- Every launch creates a 256-bit URL-safe token and APIs require a custom request header.
- Host, Origin, `Sec-Fetch-Site`, body size, and image signatures are validated.
- A strict Content Security Policy blocks remote scripts, styles, fonts, and images.
- The Helper accepts only Codex `app://` targets whose WebSocket endpoint is `ws://127.0.0.1`.
- There is no generic `evaluate` endpoint. Apply/remove expressions are generated internally.
- Theme paths use whitelist IDs, real-path checks, and atomic writes.

Residual risk: CDP has no application-level authentication against other processes running as the same local user. Random ports and loopback binding reduce exposure but do not eliminate it. The tool therefore does not run persistently by default.

See [Security model](docs/SECURITY.md) for the full threat model.

## Development and testing

```bash
npm run check   # JavaScript syntax checks
npm test        # Node.js tests
npm run verify  # check + test
```

Current coverage includes:

- localhost Host / Origin / Fetch Metadata / token authorization;
- theme apply, pause, and runtime state;
- deterministic CSS and closed expression generation;
- schema defaults, module offsets, card labels, and malicious-field rejection;
- atomic theme create/list/delete, image signatures, and path protection;
- CDP target filtering for primary loopback `app://` pages.

Repository layout:

```text
src/
├── web/                    # Studio HTML / CSS / browser logic
├── codex/
│   ├── app-controller.mjs  # Codex lifecycle
│   ├── cdp.mjs             # target discovery and evaluate
│   ├── supervisor.mjs      # apply / pause / heal state machine
│   └── theme-renderer.mjs  # deterministic CSS + fixed DOM operations
├── server.mjs              # token-protected localhost server
├── theme-schema.mjs        # whitelist and validation
└── theme-store.mjs         # atomic local storage
themes/                     # bundled read-only themes
test/                       # Node test suite
docs/                       # architecture, security, roadmap, images
```

Run `npm run verify` before every commit. Studio changes should also be checked with light and dark themes, Edit and Preview modes, a desktop window near 1440×900, and the narrow-screen fallback.

## Troubleshooting

| Symptom | Cause and action |
| --- | --- |
| “Missing local access token” | Do not open the root address directly; use the complete URL printed by the current `npm start` process |
| “Codex running · not connected” | This is a normal launch; the first apply explains and requests one normal restart |
| Apply succeeds but nothing changes | Keep the Helper running, check the bottom status, then apply the theme again |
| Old card labels remain | The current version resolves native labels through `aria-labelledby`; pause and re-apply to restore native text before switching |
| Home proportions look wrong | Select each module and use Reset Module; the current Studio ignores legacy whole-cluster offsets |
| A module moves outside the viewport | Use Reset Module; stricter safe areas and snapping are planned |
| A Codex update breaks one surface | Core background/tokens usually remain; DOM enhancements may degrade until compatibility selectors are updated |
| Restore the native UI | Click Pause Theme, or stop the Helper and launch Codex normally |
| Port conflict | Ports are random by default; stop an old Helper process and start again |

## Compatibility and limitations

- macOS Codex Desktop only.
- Studio is a calibrated high-fidelity model, not a mirror of the Codex React tree; typography and future DOM versions may differ slightly.
- The internal Codex DOM is not a stable public API. Home, sidebar, and message enhancements may degrade after an update.
- Renderer healing works while the Helper runs; nothing persists as a daemon after it exits.
- No login startup, menu bar app, signed package, or automatic updater yet.
- No portable theme archive or cross-device sync yet.
- One static local hero image only; no video, animated wallpaper, or remote URL.

## Roadmap

The roadmap prioritizes reversibility, diagnostics, and graceful degradation before expanding layout freedom.

### 0.0.1 — Initial public preview (current)

- [x] Auto-filling Studio preview with a measured 1512×944 internal Codex ratio baseline
- [x] Independently selectable/draggable Icon, Copy, and Cards
- [x] Direct editing for sidebar brand, home copy, and card labels
- [x] Module visibility, reset, and clean Preview mode
- [x] Light/dark surfaces and dialog contrast
- [x] Bilingual README, product screenshot, and concept diagrams

### 0.1.0 — Theme assets and editing UX

- [ ] Portable theme bundles with manifest, image, and checksum
- [ ] Undo/redo and unsaved-edit history
- [ ] Snap guides, safe areas, keyboard nudging, and numeric coordinates
- [ ] Constrained card icons and ordering
- [ ] Duplicate, rename, and bulk cleanup
- [ ] Studio screenshot export and cached preview thumbnails

### 0.2.0 — Compatibility and diagnostics

- [ ] Codex version detection and compatibility matrix
- [ ] Selector health report and visible degradation status
- [ ] Structured local logs and one-click redacted diagnostic bundle
- [ ] Renderer target deduplication and finer update strategies
- [ ] CSS token coverage audit and accessibility contrast hints

### 0.3.0 — Theme ecosystem

- [ ] Theme schema migrations and compatibility declarations
- [ ] Optional local signing for theme bundles
- [ ] Static review report before importing a community theme
- [ ] Multiple Codex version preview baselines

### 1.0.0 — Distributable release

- [ ] Signed and notarized macOS wrapper
- [ ] Menu bar status, start/stop controls, and security notices
- [ ] Optional login startup with explicit consent
- [ ] Automatic update, rollback, and data migration
- [ ] Release checklist, privacy notice, and end-user documentation

See [Project plan](docs/PROJECT_PLAN.md) for more detailed acceptance criteria.
