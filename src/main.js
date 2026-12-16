import { sound } from './audio.js';
import { BALL_FORMS } from './forms.js';
import { createLevels } from './levels.js';
import { clamp, resolveCircleRect, resolveCircleSlope, circleIntersectsRect } from './physics.js';
import { renderGame } from './renderer.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

// UI Elements
const hudEl = document.getElementById('hud');
const hudHearts = document.getElementById('hud-hearts');
const hudOrbs = document.getElementById('hud-orbs');
const hudForm = document.getElementById('hud-form');
const hudLevel = document.getElementById('hud-level');
const touchControlsEl = document.getElementById('touch-controls');

const overlayEl = document.getElementById('overlay');
const menuCard = document.getElementById('menu-card');
const pauseCard = document.getElementById('pause-card');
const winCard = document.getElementById('win-card');
const gameoverCard = document.getElementById('gameover-card');
const levelSelectEl = document.getElementById('level-select');

const btnLeft = document.getElementById('btn-left');
const btnRight = document.getElementById('btn-right');
const btnJump = document.getElementById('btn-jump');

// Input state
const input = {
  left: false,
  right: false,
  jump: false,
  jumpPressed: false,
};

let allLevels = createLevels();
let currentLevelIndex = 0;
let mode = 'menu'; // 'menu' | 'playing' | 'paused' | 'win' | 'gameover'
let state = null;
let viewW = window.innerWidth;
let viewH = window.innerHeight;
let lastTime = 0;

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  viewW = window.innerWidth;
  viewH = window.innerHeight;
  canvas.width = Math.floor(viewW * dpr);
  canvas.height = Math.floor(viewH * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

// Build level select menu
function buildMenu() {
  levelSelectEl.innerHTML = '';
  allLevels.forEach((lvl, idx) => {
    const btn = document.createElement('button');
    btn.className = 'level-btn';
    btn.innerHTML = `<span>${lvl.name}</span><span class="tag">${lvl.orbs.length} Orbs ▶</span>`;
    btn.addEventListener('click', () => {
      sound.unlock();
      startLevel(idx);
    });
    levelSelectEl.appendChild(btn);
  });
}
buildMenu();

function showOverlay(card) {
  overlayEl.classList.remove('hidden');
  [menuCard, pauseCard, winCard, gameoverCard].forEach((c) => c.classList.add('hidden'));
  if (card) card.classList.remove('hidden');
  hudEl.classList.add('hidden');
  touchControlsEl.classList.add('hidden');
}

function hideOverlay() {
  overlayEl.classList.add('hidden');
  hudEl.classList.remove('hidden');
  touchControlsEl.classList.remove('hidden');
}

function startLevel(idx) {
  allLevels = createLevels();
  currentLevelIndex = idx;
  const level = allLevels[idx];

  state = {
    level,
    time: 0,
    lives: 3,
    respawn: { x: level.spawn.x, y: level.spawn.y, form: level.startForm },
    ball: {
      x: level.spawn.x,
      y: level.spawn.y,
      vx: 0,
      vy: 0,
      radius: BALL_FORMS[level.startForm].radius,
      form: level.startForm,
      grounded: false,
      inWater: false,
      inCannon: null,
      cannonCooldown: 0,
      angle: 0,
      scaleX: 1,
      scaleY: 1,
      invuln: 0,
    },
    camera: { x: 0, y: 0 },
    movingPlatforms: level.movingPlatforms.map((mp) => ({
      ...mp,
      baseX: mp.x,
      baseY: mp.y,
      prevX: mp.x,
      prevY: mp.y,
    })),
    crates: level.crates.map((c) => ({ ...c, broken: false })),
    switches: level.switches.map((s) => ({ ...s, pressed: false })),
    gates: level.gates.map((g) => ({ ...g, open: false })),
    cannons: level.cannons.map((c) => ({ ...c, currentAngle: c.angle })),
    enemies: level.enemies.map((e) => ({ ...e, vx: e.speed, dead: false })),
    checkpoints: level.checkpoints.map((cp) => ({ ...cp, active: false })),
    orbs: level.orbs.map((o) => ({ ...o, collected: false })),
    particles: [],
  };

  mode = 'playing';
  hideOverlay();
  updateHUD();
}

function updateHUD() {
  if (!state) return;
  hudHearts.textContent = '❤️'.repeat(Math.max(0, state.lives)) || '💔';
  const collected = state.orbs.filter((o) => o.collected).length;
  hudOrbs.textContent = `🟡 ${collected}/${state.orbs.length}`;
  hudForm.textContent = BALL_FORMS[state.ball.form].badge;
  hudLevel.textContent = state.level.name;
}

function spawnParticles(x, y, color, count = 10, speed = 180) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = (0.3 + Math.random() * 0.7) * speed;
    state.particles.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 40,
      size: 2.5 + Math.random() * 3.5,
      color,
      life: 0.35 + Math.random() * 0.3,
      maxLife: 0.65,
    });
  }
}

function setBallForm(formId) {
  const b = state.ball;
  if (b.form === formId) return;
  b.form = formId;
  b.radius = BALL_FORMS[formId].radius;
  b.scaleX = 1.3;
  b.scaleY = 0.7;
  sound.transform();
  spawnParticles(b.x, b.y, '#ffffff', 14, 200);
  updateHUD();
}

function hurtBall() {
  const b = state.ball;
  if (b.invuln > 0 || mode !== 'playing') return;
  sound.hurt();
  spawnParticles(b.x, b.y, '#ef4444', 18, 240);
  state.lives -= 1;
  updateHUD();

  if (state.lives <= 0) {
    mode = 'gameover';
    showOverlay(gameoverCard);
    return;
  }

  // Respawn at last checkpoint
  b.x = state.respawn.x;
  b.y = state.respawn.y - 10;
  b.vx = 0;
  b.vy = 0;
  b.inCannon = null;
  b.invuln = 1.6;
  setBallForm(state.respawn.form);
}

function update(dt) {
  if (mode !== 'playing' || !state) return;

  state.time += dt;
  const b = state.ball;
  const form = BALL_FORMS[b.form];

  if (b.invuln > 0) b.invuln -= dt;
  if (b.cannonCooldown > 0) b.cannonCooldown -= dt;

  // Recover squash & stretch smoothly
  b.scaleX += (1 - b.scaleX) * Math.min(1, dt * 12);
  b.scaleY += (1 - b.scaleY) * Math.min(1, dt * 12);

  // Update moving platforms
  for (const mp of state.movingPlatforms) {
    mp.prevX = mp.x;
    mp.prevY = mp.y;
    mp.x = mp.baseX + Math.sin(state.time * mp.speed) * mp.dx;
    mp.y = mp.baseY + Math.sin(state.time * mp.speed) * mp.dy;
  }

  // Update cannons
  for (const cn of state.cannons) {
    if (cn.autoSweep) {
      const mid = (cn.minAngle + cn.maxAngle) / 2;
      const amp = (cn.maxAngle - cn.minAngle) / 2;
      cn.currentAngle = mid + Math.sin(state.time * 2.2) * amp;
    }
  }

  // Handle ball inside cannon
  if (b.inCannon) {
    const cn = b.inCannon;
    b.x = cn.x;
    b.y = cn.y;
    b.vx = 0;
    b.vy = 0;
    if (input.jumpPressed) {
      sound.cannon();
      const ang = cn.currentAngle;
      b.x = cn.x + Math.cos(ang) * 34;
      b.y = cn.y + Math.sin(ang) * 34;
      b.vx = Math.cos(ang) * cn.power;
      b.vy = Math.sin(ang) * cn.power;
      b.inCannon = null;
      b.cannonCooldown = 0.45;
      spawnParticles(b.x, b.y, '#fb923c', 18, 260);
    }
    input.jumpPressed = false;
    updateCamera(dt);
    updateParticles(dt);
    return;
  }

  // Check water overlap
  b.inWater = false;
  for (const w of state.level.waters) {
    if (circleIntersectsRect(b.x, b.y, b.radius, w)) {
      b.inWater = true;
      break;
    }
  }

  // Horizontal movement
  const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const accel = b.grounded ? form.moveAccel : form.airAccel;
  if (dir !== 0) {
    b.vx += dir * accel * dt;
  } else if (b.grounded) {
    b.vx *= Math.pow(form.friction, dt * 60);
    if (Math.abs(b.vx) < 4) b.vx = 0;
  } else {
    b.vx *= Math.pow(0.985, dt * 60);
  }
  b.vx = clamp(b.vx, -form.maxSpeed * 1.6, form.maxSpeed * 1.6);
  // Soft cap normal rolling speed while allowing cannon boosts to decay naturally
  if (dir !== 0 && Math.abs(b.vx) > form.maxSpeed) {
    b.vx += (Math.sign(b.vx) * form.maxSpeed - b.vx) * Math.min(1, dt * 3);
  }

  // Gravity & Water Buoyancy
  b.vy += form.gravity * dt;
  if (b.inWater) {
    b.vy -= form.waterBuoyancy * dt;
    b.vx *= Math.pow(0.95, dt * 60);
    b.vy *= Math.pow(0.93, dt * 60);
  }
  b.vy = clamp(b.vy, -950, 900);

  // Jump
  if (input.jumpPressed && (b.grounded || b.inWater)) {
    b.vy = -form.jumpSpeed;
    b.grounded = false;
    b.scaleX = 0.78;
    b.scaleY = 1.25;
    sound.jump(b.form);
  }
  input.jumpPressed = false;

  // Integrate position
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  b.angle += (b.vx / b.radius) * dt;

  // Keep within left world boundary
  if (b.x - b.radius < 0) {
    b.x = b.radius;
    b.vx = Math.abs(b.vx) * 0.4;
  }

  // Collisions
  b.grounded = false;

  // Solid rects: platforms + closed gates + unbroken crates + moving platforms
  const solids = [...state.level.platforms];
  for (const g of state.gates) {
    if (!g.open) solids.push(g);
  }
  for (const mp of state.movingPlatforms) {
    solids.push(mp);
  }

  for (const rect of solids) {
    const col = resolveCircleRect(b, rect);
    if (col) {
      applyCollision(b, col, form, rect);
    }
  }

  // Breakable Crates
  for (const c of state.crates) {
    if (c.broken) continue;
    const col = resolveCircleRect(b, c);
    if (col) {
      const impactSpeed = Math.hypot(b.vx, b.vy);
      if (form.canSmash && impactSpeed > 140) {
        c.broken = true;
        sound.smash();
        spawnParticles(c.x + c.w / 2, c.y + c.h / 2, '#d97706', 16, 220);
      } else {
        applyCollision(b, col, form, c);
      }
    }
  }

  // Slopes
  for (const s of state.level.slopes) {
    const col = resolveCircleSlope(b, s);
    if (col) {
      applyCollision(b, col, form, null);
    }
  }

  // Springs
  for (const sp of state.level.springs) {
    if (circleIntersectsRect(b.x, b.y, b.radius, sp)) {
      b.vy = -sp.power;
      b.grounded = false;
      b.scaleX = 0.72;
      b.scaleY = 1.32;
      sound.spring();
      spawnParticles(sp.x + sp.w / 2, sp.y, '#ec4899', 10, 160);
    }
  }

  // Spikes
  for (const sk of state.level.spikes) {
    if (circleIntersectsRect(b.x, b.y, b.radius - 4, sk)) {
      hurtBall();
      break;
    }
  }

  // Switches
  for (const sw of state.switches) {
    if (!sw.pressed && circleIntersectsRect(b.x, b.y, b.radius, sw)) {
      sw.pressed = true;
      sound.checkpoint();
      for (const g of state.gates) {
        if (g.id === sw.gateId) g.open = true;
      }
      spawnParticles(sw.x + sw.w / 2, sw.y, '#22c55e', 12, 160);
    }
  }

  // Transform Orbs
  for (const tr of state.level.transforms) {
    if (Math.hypot(b.x - tr.x, b.y - tr.y) < b.radius + 16) {
      setBallForm(tr.form);
    }
  }

  // Cannons
  if (b.cannonCooldown <= 0) {
    for (const cn of state.cannons) {
      if (Math.hypot(b.x - cn.x, b.y - cn.y) < b.radius + 22) {
        b.inCannon = cn;
        b.vx = 0;
        b.vy = 0;
        break;
      }
    }
  }

  // Checkpoints
  for (const cp of state.checkpoints) {
    if (!cp.active && Math.abs(b.x - cp.x) < 28 && Math.abs(b.y - (cp.y - 24)) < 40) {
      cp.active = true;
      state.respawn = { x: cp.x, y: cp.y - b.radius - 4, form: b.form };
      sound.checkpoint();
      spawnParticles(cp.x, cp.y - 36, '#22c55e', 14, 170);
    }
  }

  // Golden Orbs
  for (const orb of state.orbs) {
    if (!orb.collected && Math.hypot(b.x - orb.x, b.y - orb.y) < b.radius + 13) {
      orb.collected = true;
      sound.orb();
      spawnParticles(orb.x, orb.y, '#facc15', 10, 150);
      updateHUD();
    }
  }

  // Hypno-Cube Enemies
  for (const en of state.enemies) {
    if (en.dead) continue;
    en.x += en.vx * dt;
    if (en.x < en.minX) { en.x = en.minX; en.vx = Math.abs(en.vx); }
    if (en.x > en.maxX) { en.x = en.maxX; en.vx = -Math.abs(en.vx); }

    const rect = {
      x: en.x - en.size / 2,
      y: en.y - en.size / 2,
      w: en.size,
      h: en.size,
    };
    if (circleIntersectsRect(b.x, b.y, b.radius, rect)) {
      // Stomp from above or smash as Rock
      if (form.canSmash || (b.vy > 40 && b.y < en.y - en.size * 0.15)) {
        en.dead = true;
        b.vy = -form.jumpSpeed * 0.85;
        sound.smash();
        spawnParticles(en.x, en.y, '#a855f7', 16, 220);
      } else {
        hurtBall();
      }
    }
  }

  // Pitfall death
  if (b.y > state.level.deathY) {
    hurtBall();
  }

  // Goal Portal
  const goal = state.level.goal;
  if (Math.hypot(b.x - goal.x, b.y - goal.y) < b.radius + goal.r - 6) {
    sound.win();
    mode = 'win';
    const collected = state.orbs.filter((o) => o.collected).length;
    document.getElementById('win-title').textContent =
      currentLevelIndex < allLevels.length - 1 ? 'Level Complete!' : 'You Saved the World!';
    document.getElementById('win-stats').textContent =
      `Collected ${collected} / ${state.orbs.length} Golden Orbs`;
    document.getElementById('btn-next-level').style.display =
      currentLevelIndex < allLevels.length - 1 ? 'block' : 'none';
    showOverlay(winCard);
  }

  updateCamera(dt);
  updateParticles(dt);
}

function applyCollision(b, col, form, rect) {
  b.x += col.nx * col.overlap;
  b.y += col.ny * col.overlap;

  const vn = b.vx * col.nx + b.vy * col.ny;
  if (vn < 0) {
    // Bounce sound & squash on significant impact
    if (-vn > 150) {
      sound.bounce(Math.min(1, -vn / 500));
      if (col.ny < -0.5) {
        b.scaleX = 1.22;
        b.scaleY = 0.78;
      }
    }
    const bounce = -vn > 110 ? form.restitution : 0;
    b.vx -= (1 + bounce) * vn * col.nx;
    b.vy -= (1 + bounce) * vn * col.ny;
  }

  if (col.ny < -0.55) {
    b.grounded = true;
    // Carry ball with moving platform
    if (rect && rect.prevX !== undefined) {
      b.x += rect.x - rect.prevX;
      b.y += rect.y - rect.prevY;
    }
  }
}

function updateCamera(dt) {
  const targetX = Math.max(0, state.ball.x - viewW * 0.38);
  const targetY = clamp(state.ball.y - viewH * 0.55, -180, 220);
  const smooth = Math.min(1, dt * 7.5);
  state.camera.x += (targetX - state.camera.x) * smooth;
  state.camera.y += (targetY - state.camera.y) * smooth;
}

function updateParticles(dt) {
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 420 * dt;
    p.life -= dt;
    if (p.life <= 0) state.particles.splice(i, 1);
  }
}

// Main Loop
function loop(ts) {
  if (!lastTime) lastTime = ts;
  const dt = Math.min(0.033, (ts - lastTime) / 1000);
  lastTime = ts;

  update(dt);
  if (state) {
    renderGame(ctx, state, viewW, viewH);
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// Multi-touch button binding
function bindTouchButton(el, onDown, onUp) {
  const activePointers = new Set();

  el.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    sound.unlock();
    activePointers.add(e.pointerId);
    el.classList.add('active');
    onDown();
  });

  const release = (e) => {
    if (!activePointers.has(e.pointerId)) return;
    activePointers.delete(e.pointerId);
    if (activePointers.size === 0) {
      el.classList.remove('active');
      onUp();
    }
  };

  el.addEventListener('pointerup', release);
  el.addEventListener('pointercancel', release);
  el.addEventListener('pointerleave', release);
}

bindTouchButton(btnLeft, () => { input.left = true; }, () => { input.left = false; });
bindTouchButton(btnRight, () => { input.right = true; }, () => { input.right = false; });
bindTouchButton(
  btnJump,
  () => {
    if (!input.jump) input.jumpPressed = true;
    input.jump = true;
  },
  () => { input.jump = false; }
);

// Keyboard controls
window.addEventListener('keydown', (e) => {
  sound.unlock();
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = true;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = true;
  if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') {
    if (!input.jump) input.jumpPressed = true;
    input.jump = true;
  }
  if (e.code === 'Escape' && mode === 'playing') pauseGame();
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = false;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = false;
  if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') input.jump = false;
});

// HUD & Overlay Buttons
function pauseGame() {
  if (mode !== 'playing') return;
  mode = 'paused';
  showOverlay(pauseCard);
}

document.getElementById('btn-pause').addEventListener('click', pauseGame);
document.getElementById('btn-restart').addEventListener('click', () => startLevel(currentLevelIndex));
document.getElementById('btn-sound').addEventListener('click', (e) => {
  const on = sound.toggle();
  e.currentTarget.textContent = on ? '🔊' : '🔇';
});

document.getElementById('btn-resume').addEventListener('click', () => {
  mode = 'playing';
  hideOverlay();
});
document.getElementById('btn-pause-restart').addEventListener('click', () => startLevel(currentLevelIndex));
document.getElementById('btn-to-menu').addEventListener('click', () => {
  mode = 'menu';
  showOverlay(menuCard);
});

document.getElementById('btn-next-level').addEventListener('click', () => {
  if (currentLevelIndex + 1 < allLevels.length) startLevel(currentLevelIndex + 1);
});
document.getElementById('btn-win-replay').addEventListener('click', () => startLevel(currentLevelIndex));
document.getElementById('btn-win-menu').addEventListener('click', () => {
  mode = 'menu';
  showOverlay(menuCard);
});

document.getElementById('btn-retry').addEventListener('click', () => startLevel(currentLevelIndex));
document.getElementById('btn-go-menu').addEventListener('click', () => {
  mode = 'menu';
  showOverlay(menuCard);
});
