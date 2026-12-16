import { THEMES } from './levels.js';

export function renderGame(ctx, state, width, height) {
  const level = state.level;
  const theme = THEMES[level.theme] || THEMES.meadow;
  const cam = state.camera;
  const t = state.time;

  // 1. Multi-stop Atmospheric Sky Gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
  skyGrad.addColorStop(0, theme.skyTop);
  skyGrad.addColorStop(0.58, theme.skyMid || theme.skyTop);
  skyGrad.addColorStop(1, theme.skyBottom);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, height);

  // 2. Celestial Body (Sun / Moon) & Volumetric Glow
  drawCelestial(ctx, level.theme, width, height, t);

  // 3. Distant Parallax Mountains / Mesas / Silhouettes
  drawMountains(ctx, cam.x * 0.08, width, height, theme.mountainFar, level.theme);
  drawClouds(ctx, cam.x, width, height, level.theme);
  drawHills(ctx, cam.x * 0.18, width, height, theme.hillFar, 0.72, 190, 52, level.theme);
  drawHills(ctx, cam.x * 0.34, width, height, theme.hillNear, 0.83, 135, 36, level.theme);

  // 4. World-Space Rendering
  ctx.save();
  ctx.translate(-cam.x, -cam.y);

  // Scenic background props on platforms (trees, ruins pillars, cacti, grass tufts)
  drawPlatformProps(ctx, level, theme, t);

  // Water Pools (translucent + caustics + animated surface)
  for (const w of level.waters) {
    drawWater(ctx, w, t);
  }

  // Platforms (layered earth + stone/pebble texture + overhanging grass/moss)
  for (const p of level.platforms) {
    drawPlatform(ctx, p, theme);
  }

  // Slopes (seamless filled wedges with grass cap)
  for (const s of level.slopes) {
    drawSlope(ctx, s, theme);
  }

  // Moving Platforms (mechanical hover-platforms with glowing thrusters)
  for (const mp of state.movingPlatforms) {
    drawMovingPlatform(ctx, mp, theme, t);
  }

  // Gates
  for (const g of state.gates) {
    if (g.open) continue;
    drawGate(ctx, g, t);
  }

  // Switches
  for (const sw of state.switches) {
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect(sw.x, sw.y + 8, sw.w, 8, 3);
    ctx.fill();
    ctx.fillStyle = sw.pressed ? '#22c55e' : '#ef4444';
    const topY = sw.pressed ? sw.y + 6 : sw.y;
    ctx.beginPath();
    ctx.roundRect(sw.x + 6, topY, sw.w - 12, 8, 4);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(sw.x + 10, topY + 2, sw.w - 20, 2);
  }

  // Breakable Crates
  for (const c of state.crates) {
    if (!c.broken) drawCrate(ctx, c);
  }

  // Springs
  for (const sp of level.springs) {
    drawSpring(ctx, sp);
  }

  // Spikes
  for (const sk of level.spikes) {
    drawSpikes(ctx, sk);
  }

  // Checkpoints
  for (const cp of state.checkpoints) {
    drawCheckpoint(ctx, cp, t);
  }

  // Transform Shrines
  for (const tr of level.transforms) {
    drawTransformOrb(ctx, tr, t);
  }

  // Collectible Golden Orbs
  for (const orb of state.orbs) {
    if (!orb.collected) drawGoldenOrb(ctx, orb, t);
  }

  // Cannons
  for (const cn of state.cannons) {
    drawCannon(ctx, cn, t);
  }

  // Hypno-Cube Enemies
  for (const en of state.enemies) {
    if (!en.dead) drawEnemy(ctx, en, t);
  }

  // Goal Portal
  drawGoalPortal(ctx, level.goal, t);

  // Player Ball + Motion Trail
  if (!state.ball.inCannon) {
    drawPlayerBall(ctx, state.ball, t);
  }

  // Impact & Collect Particles
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.restore();

  // 5. Ambient Foreground Motes (fireflies, spores, embers)
  drawAmbientMotes(ctx, cam.x, width, height, theme.ambientColor, t);
}

function drawCelestial(ctx, themeName, width, height, t) {
  if (themeName === 'ruins') {
    // Twinkling stars
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    for (let i = 0; i < 28; i++) {
      const sx = ((i * 197 + 43) % width);
      const sy = ((i * 113 + 29) % (height * 0.45));
      const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.5 + i));
      ctx.globalAlpha = twinkle;
      ctx.beginPath();
      ctx.arc(sx, sy, (i % 3 === 0) ? 1.8 : 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Glowing Moon
    const mx = width * 0.8;
    const my = height * 0.18;
    const glow = ctx.createRadialGradient(mx, my, 12, mx, my, 95);
    glow.addColorStop(0, 'rgba(224, 242, 254, 0.45)');
    glow.addColorStop(1, 'rgba(224, 242, 254, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(mx, my, 95, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(mx, my, 26, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Golden Sun (Meadow / Canyon)
    const sx = width * (themeName === 'canyon' ? 0.75 : 0.82);
    const sy = height * (themeName === 'canyon' ? 0.34 : 0.18);
    const radius = themeName === 'canyon' ? 46 : 34;

    const glow = ctx.createRadialGradient(sx, sy, radius * 0.5, sx, sy, radius * 3.8);
    glow.addColorStop(0, 'rgba(254, 240, 138, 0.65)');
    glow.addColorStop(0.5, 'rgba(253, 186, 116, 0.22)');
    glow.addColorStop(1, 'rgba(253, 186, 116, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sx, sy, radius * 3.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = themeName === 'canyon' ? '#fde047' : '#fef9c3';
    ctx.beginPath();
    ctx.arc(sx, sy, radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawMountains(ctx, offset, width, height, color, themeName) {
  ctx.fillStyle = color;
  ctx.globalAlpha = themeName === 'meadow' ? 0.35 : 0.55;
  ctx.beginPath();
  ctx.moveTo(0, height);
  const step = 60;
  for (let x = -step; x <= width + step; x += step) {
    const wx = x + offset;
    let y;
    if (themeName === 'canyon') {
      // Flat-topped canyon mesas
      const mesa = Math.sin(wx * 0.004) > 0.2 ? -65 : 0;
      y = height * 0.64 + mesa + Math.sin(wx * 0.015) * 12;
    } else {
      y = height * 0.62 - Math.abs(Math.sin(wx * 0.0045)) * 110 - Math.sin(wx * 0.012) * 24;
    }
    ctx.lineTo(x, y);
  }
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawClouds(ctx, camX, width, height, themeName) {
  ctx.fillStyle = themeName === 'canyon'
    ? 'rgba(254, 215, 170, 0.32)'
    : themeName === 'ruins'
    ? 'rgba(148, 163, 184, 0.22)'
    : 'rgba(255, 255, 255, 0.6)';
  const span = width + 450;
  for (let i = 0; i < 6; i++) {
    const cx = (((i * 290 - camX * 0.1) % span) + span) % span - 150;
    const cy = 58 + (i % 3) * 52;
    ctx.beginPath();
    ctx.arc(cx, cy, 24, 0, Math.PI * 2);
    ctx.arc(cx + 22, cy - 10, 30, 0, Math.PI * 2);
    ctx.arc(cx + 50, cy - 2, 24, 0, Math.PI * 2);
    ctx.arc(cx + 26, cy + 8, 22, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHills(ctx, offset, width, height, color, baseFrac, period, amp) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, height);
  for (let x = 0; x <= width + 24; x += 24) {
    const y = height * baseFrac + Math.sin((x + offset) / period) * amp + Math.cos((x + offset) / (period * 0.5)) * (amp * 0.25);
    ctx.lineTo(x, y);
  }
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();
}

function drawPlatformProps(ctx, level, theme, t) {
  for (const p of level.platforms) {
    if (p.w < 100 || p.h < 100) continue;
    // Decorative trees / pillars / cacti & grass tufts
    for (let x = p.x + 36; x < p.x + p.w - 36; x += 95) {
      const seed = Math.abs(Math.sin(x * 12.9898) * 43758.5453) % 1;
      if (level.theme === 'meadow') {
        if (seed > 0.55) {
          // Lush stylized tree
          ctx.fillStyle = '#78350f';
          ctx.fillRect(x - 5, p.y - 44, 10, 44);
          ctx.fillStyle = '#15803d';
          ctx.beginPath();
          ctx.arc(x, p.y - 54, 24, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#22c55e';
          ctx.beginPath();
          ctx.arc(x - 6, p.y - 60, 17, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Swaying grass tuft + flower
          const sway = Math.sin(t * 2.5 + x) * 3;
          ctx.strokeStyle = theme.grass;
          ctx.lineWidth = 3;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(x, p.y);
          ctx.quadraticCurveTo(x + sway, p.y - 10, x + sway * 1.4, p.y - 16);
          ctx.moveTo(x - 5, p.y);
          ctx.quadraticCurveTo(x - 7 + sway, p.y - 8, x - 9 + sway, p.y - 13);
          ctx.stroke();
          if (seed > 0.25) {
            ctx.fillStyle = seed > 0.4 ? '#fef08a' : '#f472b6';
            ctx.beginPath();
            ctx.arc(x + sway * 1.4, p.y - 17, 3.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else if (level.theme === 'ruins') {
        if (seed > 0.5) {
          // Broken stone ruin pillar
          const ph = 36 + Math.floor(seed * 30);
          ctx.fillStyle = '#475569';
          ctx.fillRect(x - 10, p.y - ph, 20, ph);
          ctx.fillStyle = '#64748b';
          ctx.fillRect(x - 13, p.y - ph, 26, 7);
          ctx.fillStyle = theme.grass;
          ctx.fillRect(x - 10, p.y - ph + 7, 14, 4);
        }
      } else if (level.theme === 'canyon') {
        if (seed > 0.45) {
          // Desert cactus
          ctx.fillStyle = '#15803d';
          ctx.beginPath();
          ctx.roundRect(x - 5, p.y - 38, 10, 38, 5);
          ctx.roundRect(x - 16, p.y - 28, 12, 7, 3);
          ctx.roundRect(x - 16, p.y - 35, 7, 12, 3);
          ctx.roundRect(x + 4, p.y - 22, 12, 7, 3);
          ctx.roundRect(x + 9, p.y - 32, 7, 14, 3);
          ctx.fill();
        }
      }
    }
  }
}

function drawWater(ctx, w, t) {
  const grad = ctx.createLinearGradient(0, w.y, 0, w.y + w.h);
  grad.addColorStop(0, 'rgba(56, 189, 248, 0.52)');
  grad.addColorStop(0.5, 'rgba(14, 165, 233, 0.68)');
  grad.addColorStop(1, 'rgba(3, 105, 161, 0.85)');
  ctx.fillStyle = grad;
  ctx.fillRect(w.x, w.y, w.w, w.h);

  // Shimmering underwater light shafts
  ctx.fillStyle = 'rgba(186, 230, 253, 0.14)';
  for (let x = w.x + 20; x < w.x + w.w - 30; x += 65) {
    const shift = Math.sin(t * 1.5 + x * 0.02) * 10;
    ctx.beginPath();
    ctx.moveTo(x + shift, w.y);
    ctx.lineTo(x + 22 + shift, w.y);
    ctx.lineTo(x + 4, w.y + w.h);
    ctx.lineTo(x - 18, w.y + w.h);
    ctx.closePath();
    ctx.fill();
  }

  // Rising bubbles
  ctx.fillStyle = 'rgba(224, 242, 254, 0.55)';
  for (let i = 0; i < 6; i++) {
    const bx = w.x + ((i * 73 + 25) % Math.max(40, w.w - 20));
    const by = w.y + w.h - (((t * 35 + i * 29) % (w.h - 10)));
    ctx.beginPath();
    ctx.arc(bx + Math.sin(t * 3 + i) * 3, by, 2.5 + (i % 2), 0, Math.PI * 2);
    ctx.fill();
  }

  // Animated water surface wave
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.88)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  for (let x = w.x; x <= w.x + w.w; x += 12) {
    const wy = w.y + Math.sin(x * 0.045 + t * 4) * 3;
    if (x === w.x) ctx.moveTo(x, wy);
    else ctx.lineTo(x, wy);
  }
  ctx.stroke();
}

function drawPlatform(ctx, p, theme) {
  // Ground gradient body
  const grad = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
  grad.addColorStop(0, theme.ground);
  grad.addColorStop(1, theme.groundDark || theme.ground);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(p.x, p.y, p.w, p.h, 10);
  ctx.fill();

  // Subtle horizontal strata / stone blocks
  ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
  for (let y = p.y + 34; y < p.y + p.h - 16; y += 36) {
    ctx.fillRect(p.x + 8, y, p.w - 16, 4);
  }
  // Pebbles
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  for (let x = p.x + 24; x < p.x + p.w - 24; x += 58) {
    ctx.beginPath();
    ctx.ellipse(x, p.y + 48, 8, 5, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Lush overhanging grass/moss/sandstone top
  const capH = Math.min(18, p.h);
  ctx.fillStyle = theme.grass;
  ctx.beginPath();
  ctx.roundRect(p.x - 2, p.y - 2, p.w + 4, capH, [10, 10, 5, 5]);
  ctx.fill();

  // Top highlight strip
  ctx.fillStyle = theme.grassHighlight || 'rgba(255,255,255,0.28)';
  ctx.globalAlpha = 0.5;
  ctx.beginPath();
  ctx.roundRect(p.x + 4, p.y, p.w - 8, 5, 3);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawSlope(ctx, s, theme) {
  const grad = ctx.createLinearGradient(0, s.y, 0, s.y + s.h);
  grad.addColorStop(0, theme.ground);
  grad.addColorStop(1, theme.groundDark || theme.ground);
  ctx.fillStyle = grad;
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
  ctx.lineWidth = 10;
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

  ctx.strokeStyle = theme.grassHighlight || 'rgba(255,255,255,0.3)';
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 3;
  ctx.beginPath();
  if (s.dir === 'up-right') {
    ctx.moveTo(s.x + 2, s.y + s.h - 3);
    ctx.lineTo(s.x + s.w - 2, s.y - 3);
  } else {
    ctx.moveTo(s.x + 2, s.y - 3);
    ctx.lineTo(s.x + s.w - 2, s.y + s.h - 3);
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawMovingPlatform(ctx, mp, theme, t) {
  // Thruster glow underneath
  const pulse = 0.5 + 0.5 * Math.sin(t * 8);
  ctx.fillStyle = `rgba(56, 189, 248, ${0.35 + pulse * 0.25})`;
  ctx.beginPath();
  ctx.ellipse(mp.x + 22, mp.y + mp.h + 4, 12, 5, 0, 0, Math.PI * 2);
  ctx.ellipse(mp.x + mp.w - 22, mp.y + mp.h + 4, 12, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.roundRect(mp.x, mp.y, mp.w, mp.h, 8);
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = theme.accent;
  ctx.beginPath();
  ctx.roundRect(mp.x + 10, mp.y + 4, mp.w - 20, 4, 2);
  ctx.fill();
}

function drawGate(ctx, g) {
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.roundRect(g.x, g.y, g.w, g.h, 4);
  ctx.fill();
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Energy lock core
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(g.x + g.w / 2, g.y + g.h / 2, 7, 0, Math.PI * 2);
  ctx.fill();
}

function drawCrate(ctx, c) {
  ctx.fillStyle = '#b45309';
  ctx.beginPath();
  ctx.roundRect(c.x, c.y, c.w, c.h, 4);
  ctx.fill();
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(c.x + 5, c.y + 5);
  ctx.lineTo(c.x + c.w - 5, c.y + c.h - 5);
  ctx.moveTo(c.x + c.w - 5, c.y + 5);
  ctx.lineTo(c.x + 5, c.y + c.h - 5);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(c.x + 4, c.y + 3, c.w - 8, 4);
}

function drawSpring(ctx, sp) {
  ctx.fillStyle = '#475569';
  ctx.fillRect(sp.x + 8, sp.y + 6, sp.w - 16, sp.h - 6);
  ctx.fillStyle = '#ec4899';
  ctx.beginPath();
  ctx.roundRect(sp.x, sp.y, sp.w, 9, 4);
  ctx.fill();
  ctx.fillStyle = '#fbcfe8';
  ctx.fillRect(sp.x + 6, sp.y + 2, sp.w - 12, 2);
}

function drawSpikes(ctx, sk) {
  const count = Math.max(2, Math.floor(sk.w / 12));
  const step = sk.w / count;
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.moveTo(sk.x + i * step, sk.y + sk.h);
    ctx.lineTo(sk.x + i * step + step / 2, sk.y);
    ctx.lineTo(sk.x + (i + 1) * step, sk.y + sk.h);
    ctx.closePath();
    ctx.fill();

    // Metallic bevel highlight
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(sk.x + i * step, sk.y + sk.h);
    ctx.lineTo(sk.x + i * step + step / 2, sk.y);
    ctx.lineTo(sk.x + i * step + step / 2, sk.y + sk.h);
    ctx.closePath();
    ctx.fill();
  }
}

function drawCheckpoint(ctx, cp, t) {
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(cp.x - 2, cp.y - 56, 4, 56);
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(cp.x, cp.y - 58, 4, 0, Math.PI * 2);
  ctx.fill();

  const wave = cp.active ? Math.sin(t * 6) * 3 : 0;
  ctx.fillStyle = cp.active ? '#22c55e' : '#ef4444';
  ctx.beginPath();
  ctx.moveTo(cp.x + 2, cp.y - 54);
  ctx.lineTo(cp.x + 30, cp.y - 44 + wave);
  ctx.lineTo(cp.x + 2, cp.y - 34);
  ctx.closePath();
  ctx.fill();
}

function drawTransformOrb(ctx, tr, t) {
  const bob = Math.sin(t * 3 + tr.x) * 4;
  const colors = { rubber: '#ef4444', rock: '#94a3b8', beach: '#38bdf8' };
  const color = colors[tr.form] || '#ffffff';

  ctx.save();
  ctx.translate(tr.x, tr.y + bob);

  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 28);
  glow.addColorStop(0, color);
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.globalAlpha = 0.45;
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(tr.form.toUpperCase(), 0, -24);
  ctx.restore();
}

function drawGoldenOrb(ctx, orb, t) {
  const bob = Math.sin(t * 4 + orb.x * 0.05) * 4;
  ctx.save();
  ctx.translate(orb.x, orb.y + bob);

  // Soft outer halo
  const halo = ctx.createRadialGradient(0, 0, 3, 0, 0, 20);
  halo.addColorStop(0, 'rgba(250, 204, 21, 0.55)');
  halo.addColorStop(1, 'rgba(250, 204, 21, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, 20, 0, Math.PI * 2);
  ctx.fill();

  const grad = ctx.createRadialGradient(-3, -3, 1, 0, 0, 11);
  grad.addColorStop(0, '#fef9c3');
  grad.addColorStop(0.6, '#facc15');
  grad.addColorStop(1, '#ca8a04');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, 11, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function drawCannon(ctx, cn, t) {
  ctx.save();
  ctx.translate(cn.x, cn.y);
  ctx.save();
  ctx.rotate(cn.currentAngle);
  // Barrel
  const barrelGrad = ctx.createLinearGradient(0, -14, 0, 14);
  barrelGrad.addColorStop(0, '#475569');
  barrelGrad.addColorStop(0.4, '#1e293b');
  barrelGrad.addColorStop(1, '#0f172a');
  ctx.fillStyle = barrelGrad;
  ctx.beginPath();
  ctx.roundRect(-6, -14, 50, 28, 6);
  ctx.fill();
  // Brass muzzle ring
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.roundRect(38, -16, 9, 32, 3);
  ctx.fill();
  ctx.restore();

  // Base wheel
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.arc(0, 8, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.arc(0, 8, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEnemy(ctx, en, t) {
  ctx.save();
  ctx.translate(en.x, en.y);

  // Purple aura
  const aura = ctx.createRadialGradient(0, 0, 8, 0, 0, en.size);
  aura.addColorStop(0, 'rgba(168, 85, 247, 0.45)');
  aura.addColorStop(1, 'rgba(168, 85, 247, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, en.size, 0, Math.PI * 2);
  ctx.fill();

  const cubeGrad = ctx.createLinearGradient(-en.size / 2, -en.size / 2, en.size / 2, en.size / 2);
  cubeGrad.addColorStop(0, '#9333ea');
  cubeGrad.addColorStop(1, '#581c87');
  ctx.fillStyle = cubeGrad;
  ctx.beginPath();
  ctx.roundRect(-en.size / 2, -en.size / 2, en.size, en.size, 7);
  ctx.fill();
  ctx.strokeStyle = '#e9d5ff';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Hypnotic eyes
  const pulse = 4.5 + Math.sin(t * 8) * 0.8;
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(-7, -4, pulse, 0, Math.PI * 2);
  ctx.arc(7, -4, pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(-7 + Math.sign(en.vx) * 2, -4, 2.2, 0, Math.PI * 2);
  ctx.arc(7 + Math.sign(en.vx) * 2, -4, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGoalPortal(ctx, goal, t) {
  ctx.save();
  ctx.translate(goal.x, goal.y);

  // Outer aura
  const outer = ctx.createRadialGradient(0, 0, 6, 0, 0, goal.r * 1.7);
  outer.addColorStop(0, 'rgba(254, 240, 138, 0.9)');
  outer.addColorStop(0.45, 'rgba(56, 189, 248, 0.6)');
  outer.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = outer;
  ctx.beginPath();
  ctx.arc(0, 0, goal.r * 1.7, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(t * 2.5);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 6]);
  ctx.beginPath();
  ctx.arc(0, 0, goal.r - 4, 0, Math.PI * 2);
  ctx.stroke();

  ctx.rotate(-t * 4.5);
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.arc(0, 0, goal.r * 0.6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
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
    grad.addColorStop(0, '#cbd5e1');
    grad.addColorStop(0.55, '#64748b');
    grad.addColorStop(1, '#1e293b');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-9, -6);
    ctx.lineTo(-2, 1);
    ctx.lineTo(7, -5);
    ctx.stroke();
  } else if (ball.form === 'beach') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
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
    // Classic Glossy Red Rubber Ball
    const grad = ctx.createRadialGradient(-r * 0.35, -r * 0.35, 2, 0, 0, r);
    grad.addColorStop(0, '#fecaca');
    grad.addColorStop(0.35, '#ef4444');
    grad.addColorStop(0.85, '#b91c1c');
    grad.addColorStop(1, '#7f1d1d');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Glossy specular highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.32, -r * 0.35, r * 0.28, r * 0.16, -0.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Expressive Eyes
  const lookX = Math.max(-3, Math.min(3, ball.vx * 0.01));
  const lookY = Math.max(-2, Math.min(2, ball.vy * 0.005));
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-6 + lookX, -3 + lookY, 4.6, 0, Math.PI * 2);
  ctx.arc(6 + lookX, -3 + lookY, 4.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(-5.5 + lookX * 1.3, -3 + lookY * 1.3, 2.3, 0, Math.PI * 2);
  ctx.arc(6.5 + lookX * 1.3, -3 + lookY * 1.3, 2.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawAmbientMotes(ctx, camX, width, height, color, t) {
  ctx.fillStyle = color || 'rgba(255,255,255,0.6)';
  for (let i = 0; i < 18; i++) {
    const x = (((i * 157 - camX * 0.45 + Math.sin(t * 0.7 + i) * 30) % width) + width) % width;
    const y = (((i * 97 + Math.cos(t * 0.9 + i * 2) * 25 - t * 14) % height) + height) % height;
    const alpha = 0.25 + 0.55 * Math.abs(Math.sin(t * 2 + i));
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(x, y, 2 + (i % 2), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
