# 🤖 RoboGame — Robot Dodge Game

**Made by:** Mohamed Khalil Othmani  
**Professor:** Madam Fatma Ben Abdallah  
**Module:** Web Development — JavaScript TP

---

## To TRY :
https://khalilothmani.github.io/J-bot/


## 📋 Project Overview

J-bot is a browser-based JavaScript game built with pure **HTML**, **CSS**, and **JavaScript** (no frameworks).  
The player controls a pixel-art robot in a dark cyberpunk arena and must dodge bouncing red dots.

### Two Modes
| Mode | Description |
|---|---|
| 🔄 **Auto** | The robot bounces left ↔ right automatically using `setInterval()` |
| ⌨️ **Keyboard** | The player moves the robot freely with arrow keys — dots appear and score counts up |

---

## 📁 File Structure

```
J-bot/
├── index.html        — Page structure and dashboard layout
├── style.css         — Dark cyberpunk styling (inspired by uiverse.io)
├── script.js         — All game logic
├── robot.png         — Robot sprite (transparent PNG)
└── README.md         — This file
```

---

## 🗂️ index.html — Structure

The page is split into two columns using CSS Flexbox:

| Section | Element | Purpose |
|---|---|---|
| **Dashboard** | `.dashboard` | Left panel — all buttons and info cards |
| **Arena** | `.arena` | Right area — where the robot and dots live |

### Dashboard Cards
- **Score card** (`#score-card`) — shows current score, hidden in Auto mode
- **Mode card** — shows current mode badge + toggle button
- **Auto controls** (`#auto-controls`) — ▶ Start and ⏹ Stop buttons
- **Keyboard hint** (`#kb-controls`) — arrow key icons, shown in Keyboard mode
- **How to play** — static tips card

### Game Arena
- The robot `<img id="myRobot">` is positioned with `position: absolute`
- Dot `<div class="dot">` elements are created and injected by JavaScript
- Game Over overlay is also created dynamically by JavaScript

---

## 🎨 style.css — Styling

### Design System
CSS variables (`--cyan`, `--purple`, `--green`, `--red`, `--yellow`) define all neon colours.  
The font `Orbitron` is used for titles, badges and score. `Rajdhani` for body text.

### Key Classes

| Class | Description |
|---|---|
| `.layout` | Flex container splitting dashboard and arena |
| `.dashboard` | Vertical flex column, dark panel on the left |
| `.card` | Each section inside the dashboard — glows on hover |
| `.btn` | Base button style — neon border + glow shadow |
| `.btn-startrobotGame1o1` | Green neon glow |
| `.btn-stop` | Red neon glow |
| `.btn-toggle` | Cyan→Purple gradient toggle |
| `.arena` | The play field — dark radial gradient + faint grid lines |
| `.robot` | Absolute-positioned PNG, cyan drop-shadow glow |
| `.dot` | Small red circle — pulsing `@keyframes pulseDot` animation |
| `.overlay` | Game over screen — blur background, centred content |
| `.hidden` | Utility class: `display: none !important` |

---

## ⚙️ script.js — Function Reference

### 🔧 Utilities

#### `drawRobot()`
Applies the current `posX` and `posY` values to the robot's `style.left` and `style.top`.  
Called every frame during movement.

#### `clamp(val, min, max)`
Returns `val` clamped between `min` and `max`.  
Used to stop the robot from leaving the arena boundaries.

```js
posX = clamp(posX, 0, arenaWidth - ROBOT_SIZE);
```

#### `getArena()`
Returns `{ w, h }` — the live pixel dimensions of the arena element.  
Called each frame so the game adapts if the window is resized.

#### `initRobot()`
Places the robot in the centre of the arena at startup and after restart.

---

### 🔄 Auto Mode

#### `startAuto()`
Starts a `setInterval` every **16 ms** (~60 fps).  
Each tick:
1. Moves `posX` by `AUTO_STEP × autoDirection`
2. If the robot hits the right wall → flips direction to `-1`
3. If it hits the left wall → flips direction to `+1`
4. Calls `drawRobot()`

Guard: does nothing if `autoInterval` is already running.

#### `stopAuto()`
Calls `clearInterval(autoInterval)` and resets the ID to `null`.

---

### ⌨️ Keyboard Mode

#### `keysHeld` (object)
Tracks which keys are currently pressed (`true`) or released (`false`).  
Updated by two global event listeners:
```js
window.addEventListener('keydown', e => keysHeld[e.key] = true);
window.addEventListener('keyup',   e => keysHeld[e.key] = false);
```

#### `kbLoop()` — the main game loop
Called by `requestAnimationFrame` ~60 times per second.  
Each frame:
1. Reads `keysHeld` to determine which arrows are held
2. Adjusts `posX` / `posY` by `SPEED_KB` pixels per frame
3. Clamps position to arena bounds (borders stop the robot)
4. Calls `drawRobot()`
5. Calls `checkCollision()`
6. Schedules itself again with `requestAnimationFrame(kbLoop)`

This approach gives butter-smooth movement — much smoother than reacting to `keydown` events.

#### `startKbLoop()` / `stopKbLoop()`
Sets `rafRunning = true/false` to start or stop the RAF loop.

---

### 🔴 Dots (Obstacles)

Each dot is stored as an object: `{ el, x, y, dx, dy }`
- `el` — the DOM `<div>` element
- `x, y` — current pixel position
- `dx, dy` — velocity (pixels per tick)

#### `randVel(max)`
Returns a random speed between `-max` and `+max`, never exactly 0.  
Used to give each dot a unique random direction.

#### `spawnDot()`
Creates one new dot:
1. Picks a random X across the top of the arena (`y = 10`)
2. Creates a `<div class="dot">` and appends it to the arena
3. Assigns random `dx`, `dy` velocities
4. Pushes the dot object into the `dots[]` array

#### `moveDots()`
Called every **16 ms** by `dotMoveLoop`.  
For each dot:
1. Adds `dx` to `x`, `dy` to `y`
2. If the dot hits a vertical wall → reverses `dx`
3. If the dot hits a horizontal wall → reverses `dy`
4. Updates `dot.el.style.left` and `dot.el.style.top`

#### `startDots()`
- Calls `spawnDot()` immediately (first dot appears right away)
- Sets `dotInterval` = `setInterval(spawnDot, 5000)` → new dot every **5 seconds** from the top
- Sets `dotMoveLoop` = `setInterval(moveDots, 16)` → moves all dots every frame

#### `stopDots()`
Clears both intervals, removes all dot elements from the DOM, empties `dots[]`.

---

### 💥 Collision Detection

#### `checkCollision()`
Uses **AABB (Axis-Aligned Bounding Box)** detection:
- Gets `robot.getBoundingClientRect()` and each `dot.el.getBoundingClientRect()`
- If the two rectangles overlap on both axes → calls `gameOver()`

Called every frame inside `kbLoop()`.

---

### ⭐ Score System

#### `startScore()`
Starts a `setInterval` every **1000 ms** (1 second):
- Increments `score`
- Updates `scoreDisplay.textContent`
- Adds a `.bump` CSS class for a quick scale animation, removes it after 150 ms

#### `stopScore()`
Clears the interval.

---

### 💀 Game Over & Restart

#### `gameOver()`
Called when a collision is detected:
1. Stops score, dots, and the keyboard loop
2. Calls `showOverlay(score)`

#### `showOverlay(finalScore)`
Creates (or reuses) an `.overlay` div with:
- A "GAME OVER" title with red flicker animation
- The final score
- A "Play Again" button bound to `restart()`

#### `restart()`
- Hides the overlay
- Resets score to 0
- Re-centres the robot
- Restarts score, dots, and keyboard loop

---

### 🔃 Mode Toggle

#### `switchMode()`
Called when the toggle button is clicked.

**Auto → Keyboard:**
- Stops `autoInterval`
- Shows score card and keyboard hint card
- Resets score to 0
- Starts `startScore()`, `startDots()`, `startKbLoop()`

**Keyboard → Auto:**
- Stops score, dots, RAF loop
- Hides game over overlay if visible
- Shows auto controls card
- Calls `startAuto()`

---

### 🚀 Startup

#### `init()`
Called once on `window.load`:
1. Places robot in the centre (`initRobot()`)
2. Hides the score card (auto mode has no score)
3. Starts auto movement (`startAuto()`)

---

## 🕹️ Controls Summary

| Action | Input |
|---|---|
| Start auto movement | Click **▶ Start** |
| Stop auto movement | Click **⏹ Stop** |
| Switch to keyboard mode | Click **Switch to ⌨️ Keyboard** |
| Move robot | Arrow keys (↑ ↓ ← →) |
| Switch back to auto | Click **Switch to 🔄 Auto** |
| Restart after game over | Click **🔄 Play Again** |

---

## 🛠️ Technologies Used

- **HTML5** — Semantic structure
- **CSS3** — Custom properties, Flexbox, `@keyframes`, `backdrop-filter`
- **Vanilla JavaScript** — `setInterval`, `requestAnimationFrame`, DOM manipulation, `getBoundingClientRect`
- **Google Fonts** — Orbitron, Rajdhani
