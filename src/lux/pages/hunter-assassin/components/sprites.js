import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  GRID_COLS,
  GRID_ROWS,
  TILE_SIZE
} from './levels.js';

/**
 * Renders the static 3D-styled environment layer onto an offscreen canvas:
 * continuous textured concrete/tarmac, environmental stencils/vents,
 * angled drop shadows, 3D-extruded walls, and beveled wooden crates.
 */
export function renderStaticEnvironment(sctx, grid, level) {
  const pal = level.palette;
  const levelIndex = level.id - 1;

  // 1. Continuous weathered concrete / tarmac base
  const baseGrad = sctx.createLinearGradient(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  baseGrad.addColorStop(0, pal.floorBase);
  baseGrad.addColorStop(1, pal.floorAccent);
  sctx.fillStyle = baseGrad;
  sctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Mottled weathering patches & surface aggregate (no square grid!)
  for (let i = 0; i < 650; i++) {
    const rx = (i * 197 + levelIndex * 71) % CANVAS_WIDTH;
    const ry = (i * 313 + levelIndex * 113) % CANVAS_HEIGHT;
    const rw = 3 + (i % 18);
    const rh = 2 + ((i * 5) % 14);
    sctx.fillStyle =
      i % 3 === 0 ? 'rgba(255, 255, 255, 0.032)' : 'rgba(15, 23, 42, 0.05)';
    sctx.fillRect(rx, ry, rw, rh);
  }

  // Large concrete pour expansion seams (subtle, wide-spaced, non-grid)
  sctx.strokeStyle = 'rgba(15, 23, 42, 0.14)';
  sctx.lineWidth = 1.5;
  for (let x = 160; x < CANVAS_WIDTH; x += 160) {
    sctx.beginPath();
    sctx.moveTo(x, 0);
    sctx.lineTo(x, CANVAS_HEIGHT);
    sctx.stroke();
  }
  for (let y = 160; y < CANVAS_HEIGHT; y += 160) {
    sctx.beginPath();
    sctx.moveTo(0, y);
    sctx.lineTo(CANVAS_WIDTH, y);
    sctx.stroke();
  }

  // 2. Mission-specific environmental floor details
  drawEnvironmentDetails(sctx, level.theme);

  // 3. Recessed shadow cover zones (subtle stealth overhang & tactical corner ticks)
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      if (grid[r][c] !== 'S') continue;
      const x = c * TILE_SIZE;
      const y = r * TILE_SIZE;
      const cx = x + TILE_SIZE / 2;
      const cy = y + TILE_SIZE / 2;

      const sGrad = sctx.createRadialGradient(cx, cy, 4, cx, cy, TILE_SIZE * 0.75);
      sGrad.addColorStop(0, 'rgba(2, 6, 23, 0.68)');
      sGrad.addColorStop(0.7, 'rgba(15, 23, 42, 0.42)');
      sGrad.addColorStop(1, 'rgba(15, 23, 42, 0.06)');
      sctx.fillStyle = sGrad;
      sctx.fillRect(x - 4, y - 4, TILE_SIZE + 8, TILE_SIZE + 8);

      // Subtle stealth corner brackets
      sctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
      sctx.lineWidth = 1.5;
      const pad = 5;
      const arm = 7;
      sctx.beginPath();
      sctx.moveTo(x + pad, y + pad + arm);
      sctx.lineTo(x + pad, y + pad);
      sctx.lineTo(x + pad + arm, y + pad);
      sctx.moveTo(x + TILE_SIZE - pad - arm, y + TILE_SIZE - pad);
      sctx.lineTo(x + TILE_SIZE - pad, y + TILE_SIZE - pad);
      sctx.lineTo(x + TILE_SIZE - pad, y + TILE_SIZE - pad - arm);
      sctx.stroke();
    }
  }

  // 4. Perspective SE drop shadows cast by all walls & wooden crates
  sctx.fillStyle = 'rgba(2, 6, 23, 0.38)';
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const ch = grid[r][c];
      if (ch !== '#' && ch !== 'W') continue;
      const x = c * TILE_SIZE;
      const y = r * TILE_SIZE;
      sctx.fillRect(x + 7, y + 8, TILE_SIZE, TILE_SIZE);
    }
  }

  // 5. 3D-extruded walls & beveled wooden crates
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const ch = grid[r][c];
      const x = c * TILE_SIZE;
      const y = r * TILE_SIZE;
      if (ch === '#') {
        draw3DConcreteWall(sctx, x, y, pal);
      } else if (ch === 'W') {
        draw3DWoodenCrate(sctx, x, y, pal);
      }
    }
  }

  // 6. Ambient light pools & subtle nocturnal/atmospheric vignette
  if (level.theme === 'night') {
    const vig = sctx.createRadialGradient(
      CANVAS_WIDTH / 2,
      CANVAS_HEIGHT / 2,
      CANVAS_HEIGHT * 0.35,
      CANVAS_WIDTH / 2,
      CANVAS_HEIGHT / 2,
      CANVAS_WIDTH * 0.72
    );
    vig.addColorStop(0, 'rgba(15, 23, 42, 0)');
    vig.addColorStop(1, 'rgba(2, 6, 23, 0.42)');
    sctx.fillStyle = vig;
    sctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }
}

function drawEnvironmentDetails(ctx, theme) {
  ctx.save();
  if (theme === 'warehouse') {
    // Yellow warehouse bay guide lines & drainage grates
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 10]);
    ctx.strokeRect(56, 56, CANVAS_WIDTH - 112, CANVAS_HEIGHT - 112);
    ctx.setLineDash([]);

    drawFloorGrate(ctx, 380, 240);
    drawFloorGrate(ctx, 640, 120);
  } else if (theme === 'military') {
    // Tactical tarmac lane chevrons & helipad circle
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.22)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(400, 260, 62, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(226, 232, 240, 0.14)';
    ctx.font = '800 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SECTOR B-2', 400, 266);
  } else if (theme === 'industrial') {
    // Factory caution stripes & floor vents
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.28)';
    ctx.lineWidth = 2;
    ctx.strokeRect(180, 140, 440, 240);
    drawFloorGrate(ctx, 260, 260);
    drawFloorGrate(ctx, 500, 260);
  } else if (theme === 'night') {
    // Moonlight spotlight pools
    const spots = [
      [200, 140, 110],
      [600, 140, 110],
      [400, 380, 130]
    ];
    for (const [sx, sy, sr] of spots) {
      const grad = ctx.createRadialGradient(sx, sy, 8, sx, sy, sr);
      grad.addColorStop(0, 'rgba(148, 163, 184, 0.14)');
      grad.addColorStop(1, 'rgba(148, 163, 184, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawFloorGrate(ctx, x, y) {
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.fillRect(x, y, 28, 28);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, 28, 28);
  for (let i = 5; i < 25; i += 5) {
    ctx.beginPath();
    ctx.moveTo(x + i, y + 3);
    ctx.lineTo(x + i, y + 25);
    ctx.stroke();
  }
  ctx.restore();
}

function draw3DConcreteWall(ctx, x, y, pal) {
  // Outer border
  ctx.fillStyle = pal.wallBorder;
  ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);

  // 3D front bevel lip at bottom (gives top-down depth)
  ctx.fillStyle = pal.wallFront;
  ctx.fillRect(x + 1, y + TILE_SIZE - 8, TILE_SIZE - 2, 7);

  // Raised concrete top face
  ctx.fillStyle = pal.wallTop;
  ctx.fillRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 9);

  // Top & left rim highlight
  ctx.fillStyle = pal.wallTrim;
  ctx.fillRect(x + 2, y + 2, TILE_SIZE - 4, 2);
  ctx.fillRect(x + 2, y + 2, 2, TILE_SIZE - 9);

  // Subtle concrete panel seam & corner bolts
  ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
  ctx.fillRect(x + 6, y + 6, 3, 3);
  ctx.fillRect(x + TILE_SIZE - 9, y + 6, 3, 3);
}

function draw3DWoodenCrate(ctx, x, y, pal) {
  // Outer dark shadow edge
  ctx.fillStyle = pal.crateFrame;
  ctx.fillRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);

  // 3D south wood apron
  ctx.fillStyle = pal.crateFront;
  ctx.fillRect(x + 2, y + TILE_SIZE - 8, TILE_SIZE - 4, 6);

  // Main oak crate top face
  ctx.fillStyle = pal.crateTop;
  ctx.fillRect(x + 3, y + 3, TILE_SIZE - 6, TILE_SIZE - 10);

  // Diagonal timber brace
  ctx.strokeStyle = pal.crateBrace;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + 6, y + TILE_SIZE - 10);
  ctx.lineTo(x + TILE_SIZE - 6, y + 6);
  ctx.stroke();

  // Plank grooves & recessed border
  ctx.strokeStyle = pal.crateFrame;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 4, y + 4, TILE_SIZE - 8, TILE_SIZE - 12);
  ctx.beginPath();
  ctx.moveTo(x + 5, y + (TILE_SIZE - 6) * 0.5);
  ctx.lineTo(x + TILE_SIZE - 5, y + (TILE_SIZE - 6) * 0.5);
  ctx.stroke();

  // Top wood specular edge
  ctx.fillStyle = pal.crateBrace;
  ctx.fillRect(x + 3, y + 3, TILE_SIZE - 6, 2);
}

/**
 * Draws the detailed top-down human Hunter Assassin character.
 */
export function drawHunterAssassin(ctx, player, elapsed) {
  ctx.save();
  ctx.translate(player.x, player.y);

  if (player.invulnTimer > 0 && Math.floor(player.invulnTimer * 12) % 2 === 0) {
    ctx.globalAlpha = 0.55;
  } else if (player.inShadow) {
    ctx.globalAlpha = 0.8;
  }

  // Stealth shadow cloak ring
  if (player.inShadow) {
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(2, 6, 23, 0.52)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // Soft elliptical drop shadow
  ctx.fillStyle = 'rgba(2, 6, 23, 0.46)';
  ctx.beginPath();
  ctx.ellipse(3, 4, 13, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(player.angle);

  // Subtle crouch/breathing scale when sneaking
  const crouchScale = player.inShadow ? 0.94 : 1;
  ctx.scale(crouchScale, crouchScale);

  // Articulated legs & combat boots
  const stride = player.isMoving ? Math.sin(player.walkPhase) * 4.5 : 0;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-4 + stride, -10, 7, 4.5);
  ctx.fillRect(-4 - stride, 5.5, 7, 4.5);

  // Left & right skin-toned forearms + black tactical gloves
  const armSwing = player.isMoving ? Math.sin(player.walkPhase) * 2 : 0;
  const lungeOffset = player.attackAnimTimer > 0 ? 8 : 0;

  // Left balancing arm
  ctx.fillStyle = '#d99b78';
  ctx.beginPath();
  ctx.roundRect(1 - armSwing, -12, 8, 4, 2);
  ctx.fill();
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.arc(9 - armSwing, -10, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Right knife arm (extends on strike)
  ctx.fillStyle = '#d99b78';
  ctx.beginPath();
  ctx.roundRect(2 + lungeOffset, 6.5, 9, 4.2, 2);
  ctx.fill();
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.arc(11 + lungeOffset, 8.5, 2.6, 0, Math.PI * 2);
  ctx.fill();

  // Combat knife blade + crossguard
  ctx.fillStyle = '#334155';
  ctx.fillRect(10 + lungeOffset, 7, 3, 3);
  ctx.fillStyle = '#f1f5f9';
  ctx.beginPath();
  ctx.moveTo(13 + lungeOffset, 6.8);
  ctx.lineTo(24 + lungeOffset, 8.5);
  ctx.lineTo(13 + lungeOffset, 10.2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 0.8;
  ctx.stroke();

  // Broad tactical shoulders & dark shirt
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.ellipse(0, 0, 8.5, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#020617';
  ctx.stroke();

  // Green tactical vest & backpack straps (signature Hunter Assassin look)
  ctx.fillStyle = '#16a34a';
  ctx.beginPath();
  ctx.roundRect(-8, -7, 10, 14, 3);
  ctx.fill();
  ctx.strokeStyle = '#14532d';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Pack straps
  ctx.fillStyle = '#15803d';
  ctx.fillRect(-3, -8, 4, 3);
  ctx.fillRect(-3, 5, 4, 3);

  // Assassin head + hood/hair + subtle rim light
  ctx.beginPath();
  ctx.arc(1.5, 0, 6.8, 0, Math.PI * 2);
  ctx.fillStyle = '#3b2416';
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#0f172a';
  ctx.stroke();

  // Subtle hood/brow highlight
  const pulse = Math.sin(elapsed * 4) * 0.05 + 0.35;
  ctx.beginPath();
  ctx.arc(3, -1.5, 3, 0, Math.PI);
  ctx.strokeStyle = `rgba(255, 255, 255, ${pulse})`;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.restore();
}

/**
 * Draws a detailed top-down human enemy guard with uniform, beret/helmet, and rifle.
 */
export function drawGuardCharacter(ctx, guard, isStealthTarget, elapsed) {
  ctx.save();
  ctx.translate(guard.x, guard.y);

  // Tactical target lock reticle when in stealth elimination range
  if (isStealthTarget) {
    const pulseR = 19 + Math.sin(elapsed * 8) * 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, pulseR, 0, Math.PI * 2);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 3]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Aiming red laser line when winding up shot
  if (guard.aiState === 'attack' && guard.attackWindup > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(guard.angle) * 124, Math.sin(guard.angle) * 124);
    ctx.stroke();
    ctx.restore();
  }

  // Suspicion arc gauge
  if (
    guard.suspicion > 0.05 &&
    guard.aiState !== 'chase' &&
    guard.aiState !== 'attack'
  ) {
    ctx.beginPath();
    ctx.arc(
      0,
      0,
      17,
      -Math.PI / 2,
      -Math.PI / 2 + Math.PI * 2 * guard.suspicion
    );
    ctx.strokeStyle = guard.suspicion >= 0.5 ? '#ef4444' : '#facc15';
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  // Elliptical ground drop shadow
  ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
  ctx.beginPath();
  ctx.ellipse(3, 4, 13, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(guard.angle);

  // Animated patrol/chase boots
  const stride = Math.sin(guard.walkPhase) * 3.8;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-4 + stride, -9.5, 6.5, 4);
  ctx.fillRect(-4 - stride, 5.5, 6.5, 4);

  // Blue military uniform shoulders & torso (darker tactical vest for tier 2)
  ctx.fillStyle = guard.tier === 2 ? '#1e3a8a' : '#1d4ed8';
  ctx.beginPath();
  ctx.ellipse(0, 0, 8.8, 12.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#0f172a';
  ctx.stroke();

  // Tactical armor vest & shoulder pads
  ctx.fillStyle = guard.tier === 2 ? '#334155' : '#1e40af';
  ctx.fillRect(-6, -8, 9, 16);

  // Arms gripping rifle
  ctx.fillStyle = '#d9a47e';
  ctx.fillRect(3, 4.5, 8, 3.8);
  ctx.fillRect(4, -7.5, 8, 3.8);

  // Assault carbine / rifle & mounted flashlight
  ctx.fillStyle = '#111827';
  ctx.fillRect(4, -2, 19, 4);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(19, -1.3, 5, 2.6);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(16, 1.5, 3, 2); // Flashlight lens

  // Red tactical beret / helmet
  ctx.beginPath();
  ctx.arc(0.5, 0, 6.6, 0, Math.PI * 2);
  ctx.fillStyle =
    guard.aiState === 'chase' || guard.aiState === 'attack'
      ? '#ef4444'
      : '#dc2626';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#7f1d1d';
  ctx.stroke();

  // Tactical visor / goggles strip
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(4, -4, 3, 8);

  ctx.restore();
}

/**
 * Draws a glowing animated diamond reward.
 */
export function drawDiamond(ctx, diamond, elapsed, reducedMotion) {
  const scale = 0.4 + diamond.spawnAnim * 0.6;
  const bob = reducedMotion
    ? 0
    : Math.sin(elapsed * 4.5 + diamond.bobOffset) * 3;
  const cy = diamond.y + bob;

  ctx.save();
  ctx.translate(diamond.x, cy);
  ctx.scale(scale, scale);

  // Glowing cyan halo
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 20);
  glow.addColorStop(0, 'rgba(56, 189, 248, 0.72)');
  glow.addColorStop(0.6, 'rgba(56, 189, 248, 0.24)');
  glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 20, 0, Math.PI * 2);
  ctx.fill();

  // Crystal diamond body
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.lineTo(10, -2);
  ctx.lineTo(0, 12);
  ctx.lineTo(-10, -2);
  ctx.closePath();
  ctx.fillStyle = '#0ea5e9';
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = '#e0f2fe';
  ctx.stroke();

  // Upper crown facet
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.lineTo(5.5, -2);
  ctx.lineTo(-5.5, -2);
  ctx.closePath();
  ctx.fillStyle = '#bae6fd';
  ctx.fill();

  ctx.restore();
}

/**
 * Draws the pulsing floor destination marker for mouse click-to-move.
 */
export function drawMoveTargetMarker(ctx, target, elapsed) {
  if (!target) return;
  const r = 10 + Math.sin(elapsed * 8) * 2.5;
  ctx.save();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(target.x, target.y, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(56, 189, 248, 0.5)';
  ctx.beginPath();
  ctx.arc(target.x, target.y, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
