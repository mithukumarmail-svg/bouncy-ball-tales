import { THEMES } from './levels.js';

export function renderGame(ctx, state, width, height) {
  const level = state.level;
  const theme = THEMES[level.theme] || THEMES.meadow;
  const cam = state.camera;

  // 1. Sky Gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
  skyGrad.addColorStop(0, theme.skyTop);
  skyGrad.addColorStop(1, theme.skyBottom);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, height);

  // 2. Parallax Clouds & Hills
  drawClouds(ctx, cam.x, width, height);
  drawHills(ctx, cam.x * 0.2, width, height, theme.hillFar, 0.72, 180, 55);
  drawHills(ctx, cam.x * 0.4, width, height, theme.hillNear, 0.82, 130, 40);

  ctx.save();
  ctx.translate(-cam.x, -cam.y);

  // 3. Water Pools (behind terrain edges, or translucent)
  for (const w of level.waters) {
    const grad = ctx.createLinearGradient(0, w.y, 0, w.y + w.h);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0.55)');
    grad.addColorStop(1, 'rgba(3, 105, 161, 0.78)');
    ctx.fillStyle = grad;
    ctx.fillRect(w.x, w.y, w.w, w.h);

    // Animated water surface wave
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.75)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = w.x; x <= w.x + w.w; x += 14) {
      const wy = w.y + Math.sin(x * 0.05 + state.time * 4) * 3;
      if (x === w.x) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();
  }

  // 4. Platforms
  for (const p of level.platforms) {
    drawPlatform(ctx, p, theme);
  }

  // 5. Slopes
  for (const s of level.slopes) {
    drawSlope(ctx, s, theme);
  }

  // 6. Moving Platforms
  for (const mp of state.movingPlatforms) {
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect(mp.x, mp.y, mp.w, mp.h, 8);
    ctx.fill();
    ctx.fillStyle = theme.accent;
    ctx.fillRect(mp.x + 8, mp.y + 4, mp.w - 16, 4);
  }

  // 7. Gates
  for (const g of state.gates) {
    if (g.open) continue;
    ctx.fillStyle = '#475569';
    ctx.fillRect(g.x, g.y, g.w, g.h);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.strokeRect(g.x + 2, g.y + 2, g.w - 4, g.h - 4);
    // Lock icon bar
    ctx.fillStyle = '#facc15';
    ctx.fillRect(g.x + g.w / 2 - 4, g.y + g.h / 2 - 8, 8, 16);
  }

  // 8. Switches
  for (const sw of state.switches) {
    ctx.fillStyle = '#64748b';
    ctx.fillRect(sw.x, sw.y + 8, sw.w, 6);
    ctx.fillStyle = sw.pressed ? '#22c55e' : '#ef4444';
    const topY = sw.pressed ? sw.y + 6 : sw.y;
    ctx.fillRect(sw.x + 6, topY, sw.w - 12, 8);
  }

  // 9. Breakable Crates
  for (const c of state.crates) {
    if (c.broken) continue;
    ctx.fillStyle = '#b45309';
    ctx.fillRect(c.x, c.y, c.w, c.h);
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 3;
    ctx.strokeRect(c.x + 1.5, c.y + 1.5, c.w - 3, c.h - 3);
    // Cross planks
    ctx.beginPath();
    ctx.moveTo(c.x + 4, c.y + 4);
    ctx.lineTo(c.x + c.w - 4, c.y + c.h - 4);
    ctx.moveTo(c.x + c.w - 4, c.y + 4);
    ctx.lineTo(c.x + 4, c.y + c.h - 4);
    ctx.stroke();
  }

  // 10. Springs
  for (const sp of level.springs) {
    ctx.fillStyle = '#475569';
    ctx.fillRect(sp.x + 6, sp.y + 6, sp.w - 12, sp.h - 6);
    ctx.fillStyle = '#ec4899';
    ctx.beginPath();
    ctx.roundRect(sp.x, sp.y, sp.w, 8, 4);
    ctx.fill();
  }

  // 11. Spikes
  for (const sk of level.spikes) {
    ctx.fillStyle = '#e2e8f0';
    const count = Math.max(2, Math.floor(sk.w / 12));
    const step = sk.w / count;
    for (let i = 0; i < count; i++) {
      ctx.beginPath();
      ctx.moveTo(sk.x + i * step, sk.y + sk.h);
      ctx.lineTo(sk.x + i * step + step / 2, sk.y);
      ctx.lineTo(sk.x + (i + 1) * step, sk.y + sk.h);
      ctx.closePath();
      ctx.fill();
    }
  }

  // 12. Checkpoints
  for (const cp of state.checkpoints) {
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(cp.x - 2, cp.y - 54, 4, 54);
    ctx.fillStyle = cp.active ? '#22c55e' : '#ef4444';
    ctx.beginPath();
    ctx.moveTo(cp.x + 2, cp.y - 52);
    ctx.lineTo(cp.x + 28, cp.y - 42);
    ctx.lineTo(cp.x + 2, cp.y - 32);
    ctx.closePath();
    ctx.fill();
  }

  // 13. Transform Orbs
  for (const tr of level.transforms) {
    const bob = Math.sin(state.time * 3 + tr.x) * 4;
    const colors = { rubber: '#ef4444', rock: '#64748b', beach: '#38bdf8' };
    ctx.save();
    ctx.translate(tr.x, tr.y + bob);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = colors[tr.form] || '#fff';
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#fff';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(tr.form.toUpperCase(), 0, -24);
    ctx.restore();
  }

  // 14. Collectible Golden Orbs
  for (const orb of state.orbs) {
    if (orb.collected) continue;
    const bob = Math.sin(state.time * 4 + orb.x * 0.05) * 4;
    ctx.save();
    ctx.translate(orb.x, orb.y + bob);
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(-3, -3, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 15. Cannons
  for (const cn of state.cannons) {
    ctx.save();
    ctx.translate(cn.x, cn.y);
    // Barrel
    ctx.save();
    ctx.rotate(cn.currentAngle);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, -14, 44, 28);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(38, -16, 8, 32);
    ctx.restore();
    // Base wheel
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(0, 8, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  // 16. Hypno-Cube Enemies
  for (const en of state.enemies) {
    if (en.dead) continue;
    ctx.save();
    ctx.translate(en.x, en.y);
    // Evil purple/dark cube
    ctx.fillStyle = '#7e22ce';
    ctx.beginPath();
    ctx.roundRect(-en.size / 2, -en.size / 2, en.size, en.size, 6);
    ctx.fill();
    ctx.strokeStyle = '#d8b4fe';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Hypno eyes
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(-7, -4, 5, 0, Math.PI * 2);
    ctx.arc(7, -4, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(-7 + Math.sign(en.vx) * 2, -4, 2.2, 0, Math.PI * 2);
    ctx.arc(7 + Math.sign(en.vx) * 2, -4, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 17. Goal Portal
  const goal = level.goal;
  ctx.save();
  ctx.translate(goal.x, goal.y);
  ctx.rotate(state.time * 2.5);
  const portalGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, goal.r);
  portalGrad.addColorStop(0, '#fef08a');
  portalGrad.addColorStop(0.5, '#38bdf8');
  portalGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = portalGrad;
  ctx.beginPath();
  ctx.arc(0, 0, goal.r + 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.arc(0, 0, goal.r - 4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // 18. Player Ball
  if (!state.ball.inCannon) {
    drawPlayerBall(ctx, state.ball);
  }

  // 19. Particles
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.restore();
}

function drawPlayerBall(ctx, ball) {
  if (ball.invuln > 0 && Math.floor(ball.invuln * 15) % 2 === 0) return;

  ctx.save();
  ctx.translate(ball.x, ball.y);
  ctx.scale(ball.scaleX, ball.scaleY);
  ctx.rotate(ball.angle);

  const r = ball.radius;

  if (ball.form === 'rock') {
    const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 2, 0, 0, r);
    grad.addColorStop(0, '#94a3b8');
    grad.addColorStop(0.6, '#475569');
    grad.addColorStop(1, '#1e293b');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    // Rock cracks
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8, -6);
    ctx.lineTo(-2, 0);
    ctx.lineTo(6, -5);
    ctx.stroke();
  } else if (ball.form === 'beach') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    // Colored beach stripes
    const stripeColors = ['#ef4444', '#facc15', '#38bdf8'];
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = stripeColors[i];
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r, (i * Math.PI * 2) / 3, (i * Math.PI * 2) / 3 + Math.PI / 3);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // Classic Red Rubber Ball
    const grad = ctx.createRadialGradient(-r * 0.32, -r * 0.32, 2, 0, 0, r);
    grad.addColorStop(0, '#fca5a5');
    grad.addColorStop(0.45, '#ef4444');
    grad.addColorStop(1, '#991b1b');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Expressive Eyes (un-rotated slightly or rotating with ball)
  const lookX = Math.max(-3, Math.min(3, ball.vx * 0.01));
  const lookY = Math.max(-2, Math.min(2, ball.vy * 0.005));
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-6 + lookX, -3 + lookY, 4.5, 0, Math.PI * 2);
  ctx.arc(6 + lookX, -3 + lookY, 4.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(-5.5 + lookX * 1.3, -3 + lookY * 1.3, 2.2, 0, Math.PI * 2);
  ctx.arc(6.5 + lookX * 1.3, -3 + lookY * 1.3, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawPlatform(ctx, p, theme) {
  ctx.fillStyle = theme.ground;
  ctx.beginPath();
  ctx.roundRect(p.x, p.y, p.w, p.h, 8);
  ctx.fill();

  // Grass top
  ctx.fillStyle = theme.grass;
  ctx.beginPath();
  ctx.roundRect(p.x, p.y, p.w, Math.min(16, p.h), [8, 8, 3, 3]);
  ctx.fill();
}

function drawSlope(ctx, s, theme) {
  ctx.fillStyle = theme.ground;
  ctx.beginPath();
  if (s.dir === 'up-right') {
    ctx.moveTo(s.x, s.y + s.h);
    ctx.lineTo(s.x + s.w, s.y);
    ctx.lineTo(s.x + s.w, s.y + s.h);
  } else {
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x + s.w, s.y + s.h);
    ctx.lineTo(s.x, s.y + s.h);
  }
  ctx.closePath();
  ctx.fill();

  // Grass edge along slope
  ctx.strokeStyle = theme.grass;
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (s.dir === 'up-right') {
    ctx.moveTo(s.x, s.y + s.h);
    ctx.lineTo(s.x + s.w, s.y);
  } else {
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x + s.w, s.y + s.h);
  }
  ctx.stroke();
}

function drawClouds(ctx, camX, width, height) {
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  const span = width + 400;
  for (let i = 0; i < 6; i++) {
    const cx = (((i * 290 - camX * 0.12) % span) + span) % span - 150;
    const cy = 60 + (i % 3) * 55;
    ctx.beginPath();
    ctx.arc(cx, cy, 26, 0, Math.PI * 2);
    ctx.arc(cx + 22, cy - 8, 32, 0, Math.PI * 2);
    ctx.arc(cx + 48, cy, 24, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHills(ctx, offset, width, height, color, baseFrac, period, amp) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, height);
  for (let x = 0; x <= width + 20; x += 20) {
    const y = height * baseFrac + Math.sin((x + offset) / period) * amp;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();
}
