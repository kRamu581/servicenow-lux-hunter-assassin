# Hunter Assassin — ServiceNow Lux (AIUX) CampusDemo

A **ServiceNow Lux (AIUX)** web application featuring **Hunter Assassin**, a playable 2D top-down stealth action game built with **Lit Web Components**, **HTML5 Canvas**, and **Web Audio API**, alongside the **Home** and **Incidents** pages.

> **Built for #44 The AIUX Game Challenge** — inspired by [Nathan Firth's #44 The AIUX Game Challenge post](https://www.linkedin.com/posts/nathanfirth_the-aiux-game-challenge-activity-7523850552741412865-Uwvo).

## Highlights

- **Playable Top-Down Stealth Game (`/hunter-assassin`)**
  - **3D-Styled Canvas Environments**: Weathered concrete and tarmac textures, 3D-extruded walls, beveled wooden crates, angled drop shadows, recessed shadow cover alcoves, and mission-specific floor markings (no basic square-grid visuals).
  - **Detailed Character Rendering**: Top-down human assassin with tactical vest, animated stride, stealth posture, and lunging combat knife; patrolling guards with uniforms, red berets/helmets, carbines, and raycasted flashlight cones.
  - **Stealth Elimination & Combo System**: Sneak behind guards (blocked through walls/crates and when alerted) to execute stealth takedowns (`+100` × `x1`–`x4` consecutive stealth combos) with target-lock indicators and feedback prompts.
  - **Diamond Rewards & Persistent Progress**: Eliminated guards drop animated glowing diamonds (`+50` each). Saves **Best Score** and **Unlocked Missions** (`1`–`4`) in `localStorage`.
  - **5-State Guard AI**: `patrol`, `suspicious`, `chase` (grid BFS pathfinding around obstacles), `attack`, and `return` to patrol when the assassin breaks line of sight.
  - **Four Progressive Missions**:
    1. **Warehouse** (4 guards)
    2. **Military Base** (5 guards)
    3. **Industrial Compound** (7 guards)
    4. **Night Operations** (9 guards)
  - **Synthesized Web Audio SFX & Music**: Distinct procedural sound effects for player footsteps, guard footsteps, knife attacks, stealth eliminations, diamond pickups, alerts, damage, mission completion, game over, and toggleable ambient stealth music.
  - **Full Game Flow**: Start Menu with mission selector, Pause (`Esc` / `P`), Mission Completed, Campaign Completed, and Game Over screens.
- **Preserved CampusDemo Pages**: Existing **Home** (`/home`) and **Incidents** (`/incidents`) pages and ServiceNow Lux navigation shell (`aiux-nav-layout`) remain intact.

## Controls

| Action | Desktop | Mobile / Touch |
| --- | --- | --- |
| **Move** | `WASD`, `Arrow` keys, or click/drag on board | Virtual Joystick or tap/drag on board |
| **Stealth Strike** | `Space`, `E`, or **Strike** button | **Strike** button |
| **Shadow Dash** | `Shift` or **Dash** button | **Dash** button |
| **Pause / Resume** | `Esc` or `P` | **Pause** button |
| **Restart Mission** | `R` | **Restart** button |

## Project Structure

```text
src/lux/
├── application.js                          # AIUX shell nav items (Home, Incidents, Hunter Assassin)
├── theme.js                                # App theme tokens
├── utils/
│   └── document-title.js                   # SSR-safe WCAG 2.4.2 document title helper
├── widgets/
│   └── aiux-hello-world/                   # Starter sample widget
└── pages/
    ├── home/                               # Starter Home page
    ├── incidents/                          # ServiceNow incident list page
    └── hunter-assassin/                    # Hunter Assassin game route (/hunter-assassin)
        ├── page.js
        └── components/
            ├── engine.js                   # Game loop, collisions, vision cones, BFS AI, scoring
            ├── engine.test.js              # Node unit test suite (movement, AI, combat, progression)
            ├── hunter-assassin-game.js     # Main Lit AIUXElement orchestrator & touch joystick
            ├── hunter-assassin-hud.js      # HUD counters & tactical action bar
            ├── hunter-assassin-overlays.js # Start, Pause, Mission Complete, Victory & Game Over UI
            ├── levels.js                   # 4 mission maps & guard configurations
            ├── sound.js                    # Web Audio synthesized SFX & background music
            └── sprites.js                  # 3D-style environment, diamond, assassin & guard renderers
```

## Getting Started

### Prerequisites
- **Node.js** `>= 24.14.1`
- **pnpm**

### Install & Run

```bash
pnpm install
pnpm run dev
```

### Build, Lint & Test

```bash
pnpm lint
pnpm build
node --test src/lux/pages/hunter-assassin/components/engine.test.js
```

### Deploy to ServiceNow

```bash
pnpm run deploy
```

> **Note:** Local ServiceNow instance credentials in `.env` are excluded via `.gitignore` and should never be committed.

## Tech Stack

- **Framework**: ServiceNow Lux / `@servicenow/aiux`, `@servicenow/sdk`
- **UI & Components**: Lit (`AIUXElement`), Tailwind CSS, DaisyUI (`aiux-` prefix)
- **Rendering & Audio**: HTML5 Canvas 2D, Web Audio API
- **Quality & Accessibility**: ESLint AIUX plugins (`aiux-style`, `aiux-app`, `aiux-a11y`, `aiux-i18n`, `aiux-ssr`), `AriaLiveController`, forced-colors & reduced-motion support
