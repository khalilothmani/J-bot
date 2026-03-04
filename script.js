/* ═══════════════════════════════════════════════
   ROBOT DODGE GAME — script.js
   ─────────────────────────────────────────────
   FEATURES:
     • Auto mode  : robot bounces left↔right via setInterval
     • Keyboard mode: arrow keys move smoothly (held key + RAF)
     • Score      : +1 every second in keyboard mode
     • Dots       : move randomly, bounce off walls, spawn from top every 5s
     • Collision  : touching a dot = game over
   ═══════════════════════════════════════════════ */

// ─── DOM REFERENCES ───────────────────────────────────────────────────────────
const robot = document.getElementById('myRobot');
const arena = document.getElementById('arena');
const btnStart = document.getElementById('btn-start');
const btnStop = document.getElementById('btn-stop');
const btnToggle = document.getElementById('btn-toggle');
const modeBadge = document.getElementById('mode-badge');
const scoreCard = document.getElementById('score-card');
const scoreDisplay = document.getElementById('score-display');
const autoControls = document.getElementById('auto-controls');
const kbControls = document.getElementById('kb-controls');

// ─── CONSTANTS ────────────────────────────────────────────────────────────────
const SPEED_KB = 4;    // pixels moved per frame (smooth feel)
const ROBOT_SIZE = 90;   // px — matches CSS .robot width/height
const AUTO_STEP = 3;    // px per tick in auto mode
const AUTO_DELAY = 16;   // ms per tick (~60fps bouncing)
const DOT_SIZE = 14;   // px — matches CSS .dot size

// ─── GAME STATE ───────────────────────────────────────────────────────────────
let posX = 100;
let posY = 100;
let mode = 'auto';          // 'auto' | 'keyboard'

// Auto movement
let autoInterval = null;
let autoDirection = 1;      // +1 = right, -1 = left

// Score
let score = 0;
let scoreInterval = null;

// ── DOTS: each dot is an object { el, x, y, dx, dy }
//    el  = the DOM element
//    x,y = current position
//    dx,dy = velocity (pixels per dot-tick)
let dots = [];
let dotInterval = null;   // spawns a new dot every 5s
let dotMoveLoop = null;   // moves all dots ~60fps

// ─── HELPER: render robot at (posX, posY) ────────────────────────────────────
function drawRobot() {
  robot.style.left = posX + 'px';
  robot.style.top = posY + 'px';
}

// ─── HELPER: clamp a value between min and max ───────────────────────────────
function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

// ─── HELPER: get arena size (live, in case window is resized) ────────────────
function getArena() {
  return { w: arena.clientWidth, h: arena.clientHeight };
}

// ─── INITIALISE: place robot in the centre of the arena ──────────────────────
function initRobot() {
  const { w, h } = getArena();
  posX = w / 2 - ROBOT_SIZE / 2;
  posY = h / 2 - ROBOT_SIZE / 2;
  drawRobot();
}

// ═══════════════════════════════════════════════════════════════════════════════
//  AUTO MODE — robot bounces horizontally with setInterval
// ═══════════════════════════════════════════════════════════════════════════════

function startAuto() {
  if (autoInterval) return; // already running

  autoInterval = setInterval(() => {
    const { w } = getArena();

    posX += AUTO_STEP * autoDirection;

    // Bounce off right wall
    if (posX + ROBOT_SIZE >= w) { posX = w - ROBOT_SIZE; autoDirection = -1; }
    // Bounce off left wall
    if (posX <= 0) { posX = 0; autoDirection = 1; }

    drawRobot();
  }, AUTO_DELAY);
}

function stopAuto() {
  clearInterval(autoInterval);
  autoInterval = null;
}

// ═══════════════════════════════════════════════════════════════════════════════
//  KEYBOARD MODE — smooth movement via held-key tracking + requestAnimationFrame
// ═══════════════════════════════════════════════════════════════════════════════

// Track which keys are currently held down (true = pressed)
const keysHeld = {};
window.addEventListener('keydown', e => { keysHeld[e.key] = true; });
window.addEventListener('keyup', e => { keysHeld[e.key] = false; });

// This flag lets us cancel the RAF loop
let rafRunning = false;

// The main frame loop: called ~60 times per second by the browser
function kbLoop() {
  if (!rafRunning) return; // stop if cancelled

  const { w, h } = getArena();

  // Apply velocity for each held arrow key
  if (keysHeld['ArrowRight']) posX += SPEED_KB;
  if (keysHeld['ArrowLeft']) posX -= SPEED_KB;
  if (keysHeld['ArrowDown']) posY += SPEED_KB;
  if (keysHeld['ArrowUp']) posY -= SPEED_KB;

  // Keep robot inside arena bounds
  posX = clamp(posX, 0, w - ROBOT_SIZE);
  posY = clamp(posY, 0, h - ROBOT_SIZE);

  drawRobot();
  checkCollision();

  requestAnimationFrame(kbLoop); // schedule next frame
}

function startKbLoop() {
  rafRunning = true;
  requestAnimationFrame(kbLoop);
}

function stopKbLoop() {
  rafRunning = false;
}

// ═══════════════════════════════════════════════════════════════════════════════
//  DOTS — spawn from top, move randomly, bounce off walls
// ═══════════════════════════════════════════════════════════════════════════════

// Pick a random speed between -max and +max (but never 0)
function randVel(max) {
  const v = (Math.random() * max * 2) - max;
  return v === 0 ? max * 0.5 : v;
}

// Create a single new dot at the top of the arena
function spawnDot() {
  const { w } = getArena();

  // Start at a random X along the top edge
  const x = Math.random() * (w - DOT_SIZE - 20) + 10;
  const y = 10; // near the top

  // Create DOM element
  const el = document.createElement('div');
  el.classList.add('dot');
  el.style.left = x + 'px';
  el.style.top = y + 'px';
  arena.appendChild(el);

  // Store as object with position + velocity
  dots.push({ el, x, y, dx: randVel(3), dy: randVel(3) });
}

// Move all dots one frame — called by dotMoveLoop
function moveDots() {
  const { w, h } = getArena();

  for (const dot of dots) {
    dot.x += dot.dx;
    dot.y += dot.dy;

    // Bounce off right/left walls
    if (dot.x + DOT_SIZE >= w) { dot.x = w - DOT_SIZE; dot.dx *= -1; }
    if (dot.x <= 0) { dot.x = 0; dot.dx *= -1; }

    // Bounce off bottom/top walls
    if (dot.y + DOT_SIZE >= h) { dot.y = h - DOT_SIZE; dot.dy *= -1; }
    if (dot.y <= 0) { dot.y = 0; dot.dy *= -1; }

    // Apply to DOM
    dot.el.style.left = dot.x + 'px';
    dot.el.style.top = dot.y + 'px';
  }
}

function startDots() {
  spawnDot(); // one dot immediately
  // New dot drops from the top every 5 seconds
  dotInterval = setInterval(spawnDot, 5000);
  // Move all dots at ~60fps
  dotMoveLoop = setInterval(moveDots, 16);
}

function stopDots() {
  clearInterval(dotInterval);
  clearInterval(dotMoveLoop);
  dotInterval = null;
  dotMoveLoop = null;
  // Remove all dot elements from the arena
  dots.forEach(d => d.el.remove());
  dots = [];
}

// ─── COLLISION DETECTION — AABB check between robot and each dot ──────────────
function checkCollision() {
  const rr = robot.getBoundingClientRect();

  for (const dot of dots) {
    const dr = dot.el.getBoundingClientRect();

    const hit =
      rr.left < dr.right &&
      rr.right > dr.left &&
      rr.top < dr.bottom &&
      rr.bottom > dr.top;

    if (hit) { gameOver(); return; }
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
//  SCORE — +1 every second while in keyboard mode
// ═══════════════════════════════════════════════════════════════════════════════

function startScore() {
  scoreInterval = setInterval(() => {
    score++;
    scoreDisplay.textContent = score;
    // Quick scale bump animation
    scoreDisplay.classList.add('bump');
    setTimeout(() => scoreDisplay.classList.remove('bump'), 150);
  }, 1000);
}

function stopScore() {
  clearInterval(scoreInterval);
  scoreInterval = null;
}

// ═══════════════════════════════════════════════════════════════════════════════
//  GAME OVER
// ═══════════════════════════════════════════════════════════════════════════════

function gameOver() {
  stopScore();
  stopDots();
  stopKbLoop();
  showOverlay(score);
}

function showOverlay(finalScore) {
  let overlay = document.getElementById('game-overlay');

  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'game-overlay';
    overlay.classList.add('overlay');
    overlay.innerHTML = `
      <div class="over-title">💀 GAME OVER</div>
      <div class="over-score">Final Score: <span id="final-score">0</span></div>
      <button class="btn btn-restart" id="btn-restart">🔄 Play Again</button>
    `;
    arena.appendChild(overlay);
    document.getElementById('btn-restart').addEventListener('click', restart);
  }

  document.getElementById('final-score').textContent = finalScore;
  overlay.classList.remove('hidden');
}

// ─── RESTART ──────────────────────────────────────────────────────────────────
function restart() {
  document.getElementById('game-overlay').classList.add('hidden');
  score = 0;
  scoreDisplay.textContent = '0';
  initRobot();
  startScore();
  startDots();
  startKbLoop();
}

// ═══════════════════════════════════════════════════════════════════════════════
//  MODE TOGGLE — AUTO ↔ KEYBOARD
// ═══════════════════════════════════════════════════════════════════════════════

function switchMode() {
  if (mode === 'auto') {
    // ── Go to Keyboard mode ──
    stopAuto();
    mode = 'keyboard';

    modeBadge.textContent = '⌨️ KEYBOARD';
    modeBadge.classList.add('kb');
    btnToggle.textContent = 'Switch to 🔄 Auto';
    autoControls.classList.add('hidden');
    kbControls.classList.remove('hidden');
    scoreCard.classList.remove('hidden');

    score = 0;
    scoreDisplay.textContent = '0';
    startScore();
    startDots();
    startKbLoop();

  } else {
    // ── Go to Auto mode ──
    stopScore();
    stopDots();
    stopKbLoop();

    const overlay = document.getElementById('game-overlay');
    if (overlay) overlay.classList.add('hidden');

    mode = 'auto';

    modeBadge.textContent = '🔄 AUTO';
    modeBadge.classList.remove('kb');
    btnToggle.textContent = 'Switch to ⌨️ Keyboard';
    autoControls.classList.remove('hidden');
    kbControls.classList.add('hidden');
    scoreCard.classList.add('hidden');

    startAuto();
  }
}

// ─── BUTTON BINDINGS ──────────────────────────────────────────────────────────
btnStart.addEventListener('click', startAuto);
btnStop.addEventListener('click', stopAuto);
btnToggle.addEventListener('click', switchMode);

// ═══════════════════════════════════════════════════════════════════════════════
//  STARTUP
// ═══════════════════════════════════════════════════════════════════════════════
function init() {
  initRobot();
  scoreCard.classList.add('hidden'); // score hidden in auto mode
  startAuto();
}

window.addEventListener('load', init);