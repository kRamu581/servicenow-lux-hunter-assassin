import {isServer} from 'lit';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  GRID_COLS,
  GRID_ROWS,
  LEVELS,
  TILE_SIZE,
  tileCenter
} from './levels.js';
import {
  drawDiamond,
  drawGuardCharacter,
  drawHunterAssassin,
  drawMoveTargetMarker,
  renderStaticEnvironment
} from './sprites.js';
import {soundEngine} from './sound.js';

const BEST_SCORE_KEY = 'campusdemo_hunter_assassin_best_score_v1';
const UNLOCKED_LEVEL_KEY = 'campusdemo_hunter_assassin_unlocked_level_v1';

export const STEALTH_STRIKE_RANGE = 72;
export const ELIMINATION_SCORE = 100;
export const DIAMOND_SCORE = 50;

/**
 * Normalizes an angle in radians to [-PI, PI].
 * @param {number} angle
 * @returns {number}
 */
export function normalizeAngle(angle) {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

/**
 * Smoothly rotates angle `from` toward `to` by at most `maxStep` radians.
 * @param {number} from
 * @param {number} to
 * @param {number} maxStep
 * @returns {number}
 */
export function rotateToward(from, to, maxStep) {
  const diff = normalizeAngle(to - from);
  if (Math.abs(diff) <= maxStep) return to;
  return normalizeAngle(from + Math.sign(diff) * maxStep);
}

/**
 * Core 2D stealth game engine and Canvas renderer for Hunter Assassin.
 */
export class HunterAssassinEngine {
  constructor(callbacks = {}) {
    this.callbacks = callbacks;
    this.state = 'start'; // 'start' | 'playing' | 'paused' | 'levelComplete' | 'victory' | 'gameOver'
    this.levelIndex = 0;
    this.unlockedLevel = this._loadUnlockedLevel();
    this.score = 0;
    this.displayScore = 0;
    this.bestScore = this._loadBestScore();
    this.lives = 3;
    this.maxLives = 3;
    this.diamondsCollected = 0;
    this.levelDiamondsCollected = 0;
    this.totalTakedowns = 0;
    this.totalAlerts = 0;
    this.levelAlerts = 0;
    this.levelTakedowns = 0;
    this.levelTime = 0;
    this.totalTime = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.reducedMotion = false;

    this.grid = [];
    this.diamonds = [];
    this.guards = [];
    this.particles = [];
    this.popups = [];
    this.slashes = [];
    this.eliminatedMarks = [];
    this.muzzleFlashes = [];
    this.moveTarget = null;
    this.spawn = {x: 60, y: 60};
    this.palette = LEVELS[0].palette;

    this.player = {
      x: 60,
      y: 60,
      radius: 12,
      angle: 0,
      speed: 178,
      inShadow: false,
      invulnTimer: 0,
      attackCooldown: 0,
      attackAnimTimer: 0,
      dashCooldown: 0,
      dashTimer: 0,
      dashDirX: 1,
      dashDirY: 0,
      walkPhase: 0,
      lastStepIndex: 0,
      isMoving: false
    };

    this.input = {
      up: false,
      down: false,
      left: false,
      right: false,
      touchX: 0,
      touchY: 0
    };

    this._elapsedAnim = 0;
    this._guardStepTimer = 0;
    this._lastDetectionLabel = 'hidden';
    this._staticCanvas = null;
    this._staticLevelKey = -1;
    this._feedbackTimer = 0;
    this._feedbackMessageKey = '';
    this._levelCompleted = false;
    this._advancingLevel = false;
    this._levelStartScore = 0;
    this._levelStartDiamonds = 0;
    this._levelStartTakedowns = 0;
    this._levelStartAlerts = 0;
    this.loadLevel(0, true);
  }

  _loadBestScore() {
    if (isServer) return 0;
    try {
      const raw = globalThis.localStorage?.getItem(BEST_SCORE_KEY);
      const parsed = Number.parseInt(raw || '0', 10);
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    } catch {
      return 0;
    }
  }

  _saveBestScore() {
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      if (!isServer) {
        try {
          globalThis.localStorage?.setItem(
            BEST_SCORE_KEY,
            String(this.bestScore)
          );
        } catch {
          // Ignore storage quota or private-browsing errors
        }
      }
    }
  }

  _loadUnlockedLevel() {
    if (isServer) return 1;
    try {
      const raw = globalThis.localStorage?.getItem(UNLOCKED_LEVEL_KEY);
      const parsed = Number.parseInt(raw || '1', 10);
      if (!Number.isFinite(parsed) || parsed < 1) return 1;
      return Math.min(LEVELS.length, parsed);
    } catch {
      return 1;
    }
  }

  _saveUnlockedLevel() {
    if (isServer) return;
    try {
      globalThis.localStorage?.setItem(
        UNLOCKED_LEVEL_KEY,
        String(this.unlockedLevel)
      );
    } catch {
      // Ignore storage quota errors
    }
  }

  /**
   * Loads a mission by index.
   * @param {number} idx
   * @param {boolean} resetRun
   */
  loadLevel(idx, resetRun = false) {
    const safeIdx = Math.max(0, Math.min(LEVELS.length - 1, idx));
    const level = LEVELS[safeIdx];
    this.levelIndex = safeIdx;
    this.palette = level.palette;
    this.levelAlerts = 0;
    this.levelTakedowns = 0;
    this.levelDiamondsCollected = 0;
    this.levelTime = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.particles = [];
    this.popups = [];
    this.slashes = [];
    this.eliminatedMarks = [];
    this.muzzleFlashes = [];
    this.moveTarget = null;
    this._feedbackTimer = 0;
    this._feedbackMessageKey = '';
    this._staticLevelKey = -1;
    this._levelCompleted = false;
    this._advancingLevel = false;

    if (resetRun) {
      this.score = 0;
      this.displayScore = 0;
      this.lives = this.maxLives;
      this.diamondsCollected = 0;
      this.totalTakedowns = 0;
      this.totalAlerts = 0;
      this.totalTime = 0;
    } else {
      this.lives = this.maxLives;
    }

    this._levelStartScore = this.score;
    this._levelStartDiamonds = this.diamondsCollected;
    this._levelStartTakedowns = this.totalTakedowns;
    this._levelStartAlerts = this.totalAlerts;

    this.diamonds = [];
    this.grid = [];
    let spawnPos = tileCenter(1, 1);

    for (let r = 0; r < GRID_ROWS; r++) {
      const rowStr = level.map[r] || '';
      const rowArr = [];
      for (let c = 0; c < GRID_COLS; c++) {
        const ch = rowStr[c] || '#';
        if (ch === 'P') {
          spawnPos = tileCenter(c, r);
          rowArr.push('.');
        } else {
          rowArr.push(ch);
        }
      }
      this.grid.push(rowArr);
    }

    this.spawn = spawnPos;
    this.player.x = spawnPos.x;
    this.player.y = spawnPos.y;
    this.player.angle = 0;
    this.player.inShadow = false;
    this.player.invulnTimer = 0.75;
    this.player.attackCooldown = 0;
    this.player.attackAnimTimer = 0;
    this.player.dashCooldown = 0;
    this.player.dashTimer = 0;
    this.player.isMoving = false;
    this.player.lastStepIndex = 0;

    this.guards = level.guards.map((gDef, gIdx) => {
      const pts = gDef.waypoints.map(([c, r]) => tileCenter(c, r));
      const start = pts[0];
      let initialAngle = 0;
      if (gDef.type === 'sentry' && gDef.angles?.length) {
        initialAngle = gDef.angles[0];
      } else if (pts.length > 1) {
        initialAngle = Math.atan2(pts[1].y - start.y, pts[1].x - start.x);
      }
      return {
        id: gIdx,
        type: gDef.type,
        tier: gDef.tier || 1,
        x: start.x,
        y: start.y,
        homeX: start.x,
        homeY: start.y,
        angle: initialAngle,
        speed: gDef.speed,
        chaseSpeed: gDef.chaseSpeed || gDef.speed * 1.55,
        visionRange: gDef.visionRange,
        visionHalfAngle: gDef.visionHalfAngle,
        waypoints: pts,
        waypointIndex: pts.length > 1 ? 1 : 0,
        pauseAtEnds: gDef.pauseAtEnds || 0.45,
        pauseTimer: 0,
        angles: gDef.angles || [0, Math.PI],
        angleIndex: 0,
        sweepSpeed: gDef.sweepSpeed || 1.0,
        aiState: 'patrol', // 'patrol' | 'suspicious' | 'chase' | 'attack' | 'return'
        suspicion: 0,
        lostSightTimer: 0,
        attackWindup: 0,
        attackCooldown: 0,
        lastSeenX: start.x,
        lastSeenY: start.y,
        walkPhase: gIdx * 1.1,
        alive: true,
        conePoints: []
      };
    });

    this._updateAllGuardCones();
    this._emitHud();
  }

  /**
   * Starts a campaign from an unlocked mission index.
   * Rejects locked missions unless starting Mission 1 (index 0).
   */
  startNewGame(startLevel = 0) {
    const requestedIdx = Math.max(0, Math.min(LEVELS.length - 1, startLevel));
    const allowedIdx =
      requestedIdx + 1 <= this.unlockedLevel ? requestedIdx : 0;
    this.clearInputs();
    this.loadLevel(allowedIdx, true);
    this.state = 'playing';
    this._emitStateChange('started');
    this._emitHud();
    return allowedIdx;
  }

  nextLevel() {
    if (this.state !== 'levelComplete' || this._advancingLevel) {
      return false;
    }
    this._advancingLevel = true;
    this.clearInputs();

    if (this.levelIndex + 1 < LEVELS.length) {
      this.loadLevel(this.levelIndex + 1, false);
      this.state = 'playing';
      this._emitStateChange('level_start');
      this._emitHud();
      this._advancingLevel = false;
      return true;
    }

    this.state = 'victory';
    this._saveBestScore();
    soundEngine.playVictory();
    this._emitStateChange('victory');
    this._emitHud();
    this._advancingLevel = false;
    return true;
  }

  togglePause() {
    if (this.state === 'playing') {
      this.clearInputs();
      this.state = 'paused';
      this._emitStateChange('paused');
      this._emitHud();
    } else if (this.state === 'paused') {
      this.state = 'playing';
      this._emitStateChange('resumed');
      this._emitHud();
    }
  }

  restartLevel() {
    this.clearInputs();
    if (this.state === 'start' || this.state === 'victory') {
      this.startNewGame(0);
      return;
    }
    this.score = this._levelStartScore;
    this.displayScore = this._levelStartScore;
    this.diamondsCollected = this._levelStartDiamonds;
    this.totalTakedowns = this._levelStartTakedowns;
    this.totalAlerts = this._levelStartAlerts;

    this.loadLevel(this.levelIndex, false);
    this.state = 'playing';
    this._emitStateChange('restarted');
    this._emitHud();
  }

  returnToTitle() {
    this.clearInputs();
    this.loadLevel(0, true);
    this.state = 'start';
    this._emitStateChange('title');
    this._emitHud();
  }

  setInputKey(dir, active) {
    if (dir in this.input) {
      this.input[dir] = active;
      if (active) {
        this.moveTarget = null;
      }
    }
  }

  setTouchVector(x, y) {
    this.input.touchX = x;
    this.input.touchY = y;
    if (x !== 0 || y !== 0) {
      this.moveTarget = null;
    }
  }

  /**
   * Sets a mouse/tap floor destination for Hunter-Assassin-style point-to-move.
   * If clicking directly near a stealth-ready guard, moves in or strikes immediately.
   */
  setMoveTarget(worldX, worldY) {
    if (this.state !== 'playing') return;
    const clampedX = Math.max(
      TILE_SIZE,
      Math.min(CANVAS_WIDTH - TILE_SIZE, worldX)
    );
    const clampedY = Math.max(
      TILE_SIZE,
      Math.min(CANVAS_HEIGHT - TILE_SIZE, worldY)
    );

    // Check if user clicked on a stealth-ready guard within range
    const clickedGuard = this.guards.find(
      g => g.alive && Math.hypot(g.x - clampedX, g.y - clampedY) <= 26
    );
    if (clickedGuard) {
      const strikeEval = this.evaluateStrikeTarget();
      if (strikeEval.canEliminate && strikeEval.targetGuard === clickedGuard) {
        this.moveTarget = null;
        this.triggerAttack();
        return;
      }
    }

    if (!this._isObstacleAtPixel(clampedX, clampedY)) {
      this.moveTarget = {x: clampedX, y: clampedY};
    } else {
      // Snap to nearest walkable tile center if clicked slightly on an obstacle edge
      const col = Math.floor(clampedX / TILE_SIZE);
      const row = Math.floor(clampedY / TILE_SIZE);
      if (!this._isObstacleTile(col, row)) {
        this.moveTarget = tileCenter(col, row);
      }
    }
  }

  clearInputs() {
    this.input.up = false;
    this.input.down = false;
    this.input.left = false;
    this.input.right = false;
    this.input.touchX = 0;
    this.input.touchY = 0;
    this.moveTarget = null;
  }

  /**
   * Evaluates whether a stealth elimination can currently be performed.
   */
  evaluateStrikeTarget() {
    let nearest = null;
    let nearestDist = Infinity;

    for (const guard of this.guards) {
      if (!guard.alive) continue;
      const dist = Math.hypot(guard.x - this.player.x, guard.y - this.player.y);
      if (dist <= STEALTH_STRIKE_RANGE && dist < nearestDist) {
        nearest = guard;
        nearestDist = dist;
      }
    }

    if (!nearest) {
      return {
        canEliminate: false,
        reason: 'no_target',
        targetGuard: null,
        distance: Infinity
      };
    }

    if (
      !this._hasLineOfSight(
        this.player.x,
        this.player.y,
        nearest.x,
        nearest.y
      )
    ) {
      return {
        canEliminate: false,
        reason: 'blocked_by_wall',
        targetGuard: nearest,
        distance: nearestDist
      };
    }

    if (nearest.aiState === 'chase' || nearest.aiState === 'attack') {
      return {
        canEliminate: false,
        reason: 'enemy_alerted',
        targetGuard: nearest,
        distance: nearestDist
      };
    }

    const dxToPlayer = this.player.x - nearest.x;
    const dyToPlayer = this.player.y - nearest.y;
    const len = Math.hypot(dxToPlayer, dyToPlayer) || 1;
    const guardForwardX = Math.cos(nearest.angle);
    const guardForwardY = Math.sin(nearest.angle);
    const dot =
      (guardForwardX * dxToPlayer + guardForwardY * dyToPlayer) / len;
    const frontConeCos = Math.cos(nearest.visionHalfAngle + 0.28);

    if (dot > frontConeCos) {
      return {
        canEliminate: false,
        reason: 'not_behind',
        targetGuard: nearest,
        distance: nearestDist
      };
    }

    return {
      canEliminate: true,
      reason: 'ready',
      targetGuard: nearest,
      distance: nearestDist
    };
  }

  /**
   * Triggers a stealth knife attack on a nearby guard from behind.
   */
  triggerAttack() {
    if (
      this.state !== 'playing' ||
      this.lives <= 0 ||
      this._levelCompleted
    ) {
      return {success: false, reason: 'not_playing'};
    }
    if (this.player.attackCooldown > 0) {
      return {success: false, reason: 'cooldown'};
    }

    this.player.attackCooldown = 0.34;
    this.player.attackAnimTimer = 0.24;
    soundEngine.playKnifeAttack();

    const evaluation = this.evaluateStrikeTarget();

    if (!evaluation.canEliminate || !evaluation.targetGuard) {
      soundEngine.playDenied();
      this.slashes.push({
        x: this.player.x,
        y: this.player.y,
        angle: this.player.angle,
        life: 0.16,
        maxLife: 0.16,
        color: '#94a3b8'
      });

      const feedbackKey = evaluation.reason;
      this._setFeedback(feedbackKey);
      const popupText =
        feedbackKey === 'blocked_by_wall'
          ? 'BLOCKED'
          : feedbackKey === 'not_behind'
            ? 'GET BEHIND'
            : feedbackKey === 'enemy_alerted'
              ? 'ALERTED!'
              : 'TOO FAR';
      this._spawnPopup(this.player.x, this.player.y - 18, popupText, '#fca5a5');
      this._emitHud();
      return {success: false, reason: evaluation.reason};
    }

    const target = evaluation.targetGuard;
    const dx = target.x - this.player.x;
    const dy = target.y - this.player.y;
    const dist = Math.hypot(dx, dy) || 1;
    this.player.angle = Math.atan2(dy, dx);
    this.moveTarget = null;

    const lungeStep = Math.max(0, dist - 20);
    if (lungeStep > 0) {
      this._moveCircleWithCollisions(
        this.player,
        (dx / dist) * lungeStep,
        (dy / dist) * lungeStep
      );
    }

    this.slashes.push({
      x: target.x,
      y: target.y,
      angle: this.player.angle,
      life: 0.28,
      maxLife: 0.28,
      color: '#38bdf8'
    });

    target.alive = false;
    target.conePoints = [];
    this.levelTakedowns += 1;
    this.totalTakedowns += 1;

    // Consecutive stealth elimination combo multiplier
    const activeCombo = this.comboTimer > 0 ? this.combo : 1;
    const points = ELIMINATION_SCORE * activeCombo;
    this.combo = Math.min(4, activeCombo + 1);
    this.comboTimer = 6.0;

    this.score += points;
    this._saveBestScore();

    this.eliminatedMarks.push({
      x: target.x,
      y: target.y,
      angle: target.angle
    });

    // Spawn glowing diamond at the eliminated guard's position
    this.diamonds.push({
      x: target.x,
      y: target.y,
      radius: 12,
      collected: false,
      spawnAnim: 0,
      bobOffset: target.id * 0.9
    });

    soundEngine.playElimination();
    this._spawnParticles(target.x, target.y, '#38bdf8', 14);
    this._spawnParticles(target.x, target.y, '#f8fafc', 8);
    const label =
      activeCombo > 1 ? `x${activeCombo} +${points}` : `+${points}`;
    this._spawnPopup(target.x, target.y - 16, label, '#38bdf8');
    this._setFeedback('eliminated');
    this.callbacks.onAnnounce?.('stealth_takedown', {
      points,
      combo: activeCombo
    });

    // Complete mission immediately once all guards are eliminated
    const remainingGuards = this.guards.filter(g => g.alive).length;
    if (remainingGuards === 0) {
      for (const diamond of this.diamonds) {
        if (!diamond.collected) {
          diamond.collected = true;
          this.diamondsCollected += 1;
          this.levelDiamondsCollected += 1;
          this.score += DIAMOND_SCORE;
          this._spawnParticles(diamond.x, diamond.y, '#38bdf8', 10);
          this._spawnPopup(
            diamond.x,
            diamond.y - 12,
            `+${DIAMOND_SCORE}`,
            '#7dd3fc'
          );
        }
      }
      this._saveBestScore();
      this._completeLevel();
      return {success: true, reason: 'eliminated'};
    }

    this._emitHud();
    return {success: true, reason: 'eliminated'};
  }

  _setFeedback(key) {
    this._feedbackMessageKey = key;
    this._feedbackTimer = 1.8;
  }

  triggerDash() {
    if (this.state !== 'playing') return;
    if (this.player.dashCooldown > 0 || this.player.dashTimer > 0) return;

    const dir = this._getMoveVector();
    const dx = dir.x !== 0 || dir.y !== 0 ? dir.x : Math.cos(this.player.angle);
    const dy = dir.x !== 0 || dir.y !== 0 ? dir.y : Math.sin(this.player.angle);
    const len = Math.hypot(dx, dy) || 1;

    this.player.dashDirX = dx / len;
    this.player.dashDirY = dy / len;
    this.player.dashTimer = 0.16;
    this.player.dashCooldown = 1.5;
    this.moveTarget = null;
    soundEngine.playDash();
    this._spawnParticles(this.player.x, this.player.y, '#a78bfa', 8);
    this._emitHud();
  }

  _getMoveVector() {
    let mx = this.input.touchX;
    let my = this.input.touchY;
    if (this.input.left) mx -= 1;
    if (this.input.right) mx += 1;
    if (this.input.up) my -= 1;
    if (this.input.down) my += 1;

    if (mx === 0 && my === 0 && this.moveTarget) {
      const dist = Math.hypot(
        this.moveTarget.x - this.player.x,
        this.moveTarget.y - this.player.y
      );
      if (dist <= 8) {
        this.moveTarget = null;
      } else {
        const nextHop = this._findNextPathTarget(
          this.player.x,
          this.player.y,
          this.moveTarget.x,
          this.moveTarget.y
        );
        const hx = nextHop.x - this.player.x;
        const hy = nextHop.y - this.player.y;
        const hDist = Math.hypot(hx, hy) || 1;
        mx = hx / hDist;
        my = hy / hDist;
      }
    }

    const mag = Math.hypot(mx, my);
    if (mag > 1) {
      mx /= mag;
      my /= mag;
    }
    return {x: mx, y: my};
  }

  _isObstacleTile(col, row) {
    if (row < 0 || row >= GRID_ROWS || col < 0 || col >= GRID_COLS) return true;
    const ch = this.grid[row][col];
    return ch === '#' || ch === 'W';
  }

  _isObstacleAtPixel(x, y) {
    const col = Math.floor(x / TILE_SIZE);
    const row = Math.floor(y / TILE_SIZE);
    return this._isObstacleTile(col, row);
  }

  _tileAtPixel(x, y) {
    const col = Math.floor(x / TILE_SIZE);
    const row = Math.floor(y / TILE_SIZE);
    if (row < 0 || row >= GRID_ROWS || col < 0 || col >= GRID_COLS) return '#';
    return this.grid[row][col];
  }

  _moveCircleWithCollisions(entity, dx, dy) {
    const r = entity.radius;
    const nextX = entity.x + dx;
    if (!this._collidesWithWalls(nextX, entity.y, r)) {
      entity.x = nextX;
    }
    const nextY = entity.y + dy;
    if (!this._collidesWithWalls(entity.x, nextY, r)) {
      entity.y = nextY;
    }
  }

  _collidesWithWalls(cx, cy, r) {
    const minCol = Math.floor((cx - r) / TILE_SIZE);
    const maxCol = Math.floor((cx + r) / TILE_SIZE);
    const minRow = Math.floor((cy - r) / TILE_SIZE);
    const maxRow = Math.floor((cy + r) / TILE_SIZE);

    for (let row = minRow; row <= maxRow; row++) {
      for (let col = minCol; col <= maxCol; col++) {
        if (!this._isObstacleTile(col, row)) continue;
        const rectLeft = col * TILE_SIZE;
        const rectRight = rectLeft + TILE_SIZE;
        const rectTop = row * TILE_SIZE;
        const rectBottom = rectTop + TILE_SIZE;
        const closestX = Math.max(rectLeft, Math.min(cx, rectRight));
        const closestY = Math.max(rectTop, Math.min(cy, rectBottom));
        const distSq = (cx - closestX) ** 2 + (cy - closestY) ** 2;
        if (distSq < r * r) {
          return true;
        }
      }
    }
    return false;
  }

  _hasLineOfSight(x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    const steps = Math.max(2, Math.ceil(dist / 6));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (this._isObstacleAtPixel(x1 + dx * t, y1 + dy * t)) {
        return false;
      }
    }
    return true;
  }

  _castRay(ox, oy, angle, maxDist) {
    const step = 6;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    for (let d = step; d <= maxDist; d += step) {
      const px = ox + cos * d;
      const py = oy + sin * d;
      if (this._isObstacleAtPixel(px, py)) {
        let lo = d - step;
        let hi = d;
        for (let iter = 0; iter < 4; iter++) {
          const mid = (lo + hi) * 0.5;
          if (this._isObstacleAtPixel(ox + cos * mid, oy + sin * mid)) {
            hi = mid;
          } else {
            lo = mid;
          }
        }
        return {x: ox + cos * lo, y: oy + sin * lo};
      }
    }
    return {x: ox + cos * maxDist, y: oy + sin * maxDist};
  }

  _findNextPathTarget(sx, sy, tx, ty) {
    const startCol = Math.max(
      1,
      Math.min(GRID_COLS - 2, Math.floor(sx / TILE_SIZE))
    );
    const startRow = Math.max(
      1,
      Math.min(GRID_ROWS - 2, Math.floor(sy / TILE_SIZE))
    );
    const goalCol = Math.max(
      1,
      Math.min(GRID_COLS - 2, Math.floor(tx / TILE_SIZE))
    );
    const goalRow = Math.max(
      1,
      Math.min(GRID_ROWS - 2, Math.floor(ty / TILE_SIZE))
    );

    if (startCol === goalCol && startRow === goalRow) {
      return {x: tx, y: ty};
    }

    const total = GRID_COLS * GRID_ROWS;
    const parent = new Int16Array(total).fill(-1);
    const visited = new Uint8Array(total);
    const startIdx = startRow * GRID_COLS + startCol;
    const goalIdx = goalRow * GRID_COLS + goalCol;

    const queue = [startIdx];
    visited[startIdx] = 1;
    let found = false;
    let head = 0;

    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ];

    while (head < queue.length) {
      const curr = queue[head++];
      if (curr === goalIdx) {
        found = true;
        break;
      }
      const cr = Math.floor(curr / GRID_COLS);
      const cc = curr % GRID_COLS;
      for (const [dc, dr] of dirs) {
        const nc = cc + dc;
        const nr = cr + dr;
        if (this._isObstacleTile(nc, nr)) continue;
        const nIdx = nr * GRID_COLS + nc;
        if (visited[nIdx]) continue;
        visited[nIdx] = 1;
        parent[nIdx] = curr;
        queue.push(nIdx);
      }
    }

    if (!found) {
      return {x: tx, y: ty};
    }

    let stepIdx = goalIdx;
    while (parent[stepIdx] !== -1 && parent[stepIdx] !== startIdx) {
      stepIdx = parent[stepIdx];
    }
    const nextRow = Math.floor(stepIdx / GRID_COLS);
    const nextCol = stepIdx % GRID_COLS;
    return tileCenter(nextCol, nextRow);
  }

  _updateAllGuardCones() {
    const rayCount = 28;
    for (const guard of this.guards) {
      if (!guard.alive) {
        guard.conePoints = [];
        continue;
      }
      const pts = [{x: guard.x, y: guard.y}];
      const startAngle = guard.angle - guard.visionHalfAngle;
      const span = guard.visionHalfAngle * 2;
      for (let i = 0; i <= rayCount; i++) {
        const a = startAngle + (span * i) / rayCount;
        pts.push(this._castRay(guard.x, guard.y, a, guard.visionRange));
      }
      guard.conePoints = pts;
    }
  }

  _spawnParticles(x, y, color, count) {
    const actualCount = this.reducedMotion ? Math.min(3, count) : count;
    for (let i = 0; i < actualCount; i++) {
      const angle = (Math.PI * 2 * i) / actualCount + (i % 3) * 0.25;
      const speed = 35 + ((i * 23) % 75);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.45,
        maxLife: 0.45,
        size: 2.5 + (i % 3),
        color
      });
    }
  }

  _spawnPopup(x, y, text, color) {
    this.popups.push({
      x,
      y,
      text,
      color,
      life: 0.95,
      maxLife: 0.95
    });
  }

  update(rawDt) {
    const dt = Math.min(0.05, Math.max(0, rawDt));
    this._elapsedAnim += dt;

    const prevDisplayScore = this.displayScore;
    if (this.displayScore < this.score) {
      const diff = this.score - this.displayScore;
      this.displayScore += Math.max(1, Math.ceil(diff * Math.min(1, dt * 12)));
    } else if (this.displayScore > this.score) {
      this.displayScore = this.score;
    }

    if (this.state !== 'playing') {
      if (this.displayScore !== prevDisplayScore) {
        this._emitHud();
      }
      return;
    }

    this.levelTime += dt;
    this.totalTime += dt;

    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - dt);
      if (this.comboTimer === 0) {
        this.combo = 1;
      }
    }

    if (this._feedbackTimer > 0) {
      this._feedbackTimer = Math.max(0, this._feedbackTimer - dt);
      if (this._feedbackTimer === 0) {
        this._feedbackMessageKey = '';
      }
    }

    if (this.player.invulnTimer > 0) {
      this.player.invulnTimer = Math.max(0, this.player.invulnTimer - dt);
    }
    if (this.player.attackCooldown > 0) {
      this.player.attackCooldown = Math.max(0, this.player.attackCooldown - dt);
    }
    if (this.player.attackAnimTimer > 0) {
      this.player.attackAnimTimer = Math.max(0, this.player.attackAnimTimer - dt);
    }
    if (this.player.dashCooldown > 0) {
      this.player.dashCooldown = Math.max(0, this.player.dashCooldown - dt);
    }

    // Player movement & stealth footstep audio
    if (this.player.dashTimer > 0) {
      this.player.dashTimer = Math.max(0, this.player.dashTimer - dt);
      const dashSpeed = 430;
      this._moveCircleWithCollisions(
        this.player,
        this.player.dashDirX * dashSpeed * dt,
        this.player.dashDirY * dashSpeed * dt
      );
      this.player.isMoving = true;
      if (!this.reducedMotion) {
        this.particles.push({
          x: this.player.x,
          y: this.player.y,
          vx: 0,
          vy: 0,
          life: 0.18,
          maxLife: 0.18,
          size: 7,
          color: 'rgba(56, 189, 248, 0.45)'
        });
      }
    } else {
      const move = this._getMoveVector();
      if (move.x !== 0 || move.y !== 0) {
        const targetAngle = Math.atan2(move.y, move.x);
        this.player.angle = rotateToward(
          this.player.angle,
          targetAngle,
          dt * 18
        );
        this.player.walkPhase += dt * 12;
        const stepIdx = Math.floor(this.player.walkPhase / Math.PI);
        if (stepIdx !== this.player.lastStepIndex) {
          this.player.lastStepIndex = stepIdx;
          soundEngine.playPlayerFootstep();
        }
        this.player.isMoving = true;
        this._moveCircleWithCollisions(
          this.player,
          move.x * this.player.speed * dt,
          move.y * this.player.speed * dt
        );
      } else {
        this.player.isMoving = false;
      }
    }

    this.player.inShadow =
      this._tileAtPixel(this.player.x, this.player.y) === 'S' ||
      this.player.dashTimer > 0;

    // Diamond collection
    let collectedAnyDiamond = false;
    for (const diamond of this.diamonds) {
      if (diamond.collected) continue;
      diamond.spawnAnim = Math.min(1, diamond.spawnAnim + dt * 4);
      const dist = Math.hypot(
        diamond.x - this.player.x,
        diamond.y - this.player.y
      );
      if (dist <= this.player.radius + diamond.radius + 5) {
        diamond.collected = true;
        collectedAnyDiamond = true;
        this.diamondsCollected += 1;
        this.levelDiamondsCollected += 1;
        this.score += DIAMOND_SCORE;
        this._saveBestScore();
        soundEngine.playDiamond();
        this._spawnParticles(diamond.x, diamond.y, '#38bdf8', 12);
        this._spawnPopup(
          diamond.x,
          diamond.y - 12,
          `+${DIAMOND_SCORE}`,
          '#7dd3fc'
        );
        this.callbacks.onAnnounce?.('diamond_collected', {
          diamonds: this.diamondsCollected
        });
      }
    }

    // Update guards AI & footsteps
    let maxSuspicion = 0;
    let anyChasing = false;
    let nearbyMovingGuard = false;

    for (const guard of this.guards) {
      if (!guard.alive) continue;
      if (guard.attackCooldown > 0) {
        guard.attackCooldown = Math.max(0, guard.attackCooldown - dt);
      }

      const pdx = this.player.x - guard.x;
      const pdy = this.player.y - guard.y;
      const pDist = Math.hypot(pdx, pdy);
      const effectiveRange = this.player.inShadow
        ? guard.visionRange * 0.54
        : guard.visionRange;

      let seesPlayer = false;
      if (this.player.invulnTimer <= 0 && pDist <= effectiveRange) {
        const angleToPlayer = Math.atan2(pdy, pdx);
        const angleDiff = Math.abs(normalizeAngle(angleToPlayer - guard.angle));
        const closeChaseDetect =
          (guard.aiState === 'chase' || guard.aiState === 'attack') &&
          pDist < 75;
        if (
          (angleDiff <= guard.visionHalfAngle || closeChaseDetect) &&
          this._hasLineOfSight(guard.x, guard.y, this.player.x, this.player.y)
        ) {
          seesPlayer = true;
        }
      }

      if (seesPlayer) {
        guard.lastSeenX = this.player.x;
        guard.lastSeenY = this.player.y;
        guard.lostSightTimer = 0;

        if (
          guard.aiState === 'patrol' ||
          guard.aiState === 'return' ||
          guard.aiState === 'suspicious'
        ) {
          const closeness = 1 - Math.min(1, pDist / effectiveRange);
          const shadowFactor = this.player.inShadow ? 0.5 : 1.0;
          const rate = (1.35 + closeness * 2.1) * shadowFactor;
          guard.suspicion = Math.min(1, guard.suspicion + rate * dt);

          const angleToPlayer = Math.atan2(pdy, pdx);
          guard.angle = rotateToward(guard.angle, angleToPlayer, dt * 3.5);

          if (guard.suspicion >= 1) {
            guard.aiState = 'chase';
            this.levelAlerts += 1;
            this.totalAlerts += 1;
            this.combo = 1;
            this.comboTimer = 0;
            soundEngine.playAlert();
            this._spawnPopup(guard.x, guard.y - 22, 'ALERT!', '#ef4444');
            this.callbacks.onAnnounce?.('guard_alerted');
          } else if (guard.suspicion >= 0.22) {
            guard.aiState = 'suspicious';
          }
        }
      } else {
        if (guard.aiState === 'chase' || guard.aiState === 'attack') {
          guard.lostSightTimer += dt;
          guard.attackWindup = Math.max(0, guard.attackWindup - dt * 1.5);
          if (guard.lostSightTimer >= 3.2) {
            guard.aiState = 'return';
            guard.suspicion = 0.2;
            this._spawnPopup(guard.x, guard.y - 20, 'LOST', '#fbbf24');
          }
        } else {
          guard.suspicion = Math.max(0, guard.suspicion - 0.6 * dt);
          if (guard.aiState === 'suspicious' && guard.suspicion <= 0.1) {
            guard.aiState = 'patrol';
          }
        }
      }

      if (guard.aiState === 'chase' || guard.aiState === 'attack') {
        anyChasing = true;
        const canFire =
          seesPlayer &&
          pDist <= 118 &&
          this.player.invulnTimer <= 0 &&
          guard.attackCooldown <= 0;

        if (canFire) {
          guard.aiState = 'attack';
          const angleToPlayer = Math.atan2(pdy, pdx);
          guard.angle = rotateToward(guard.angle, angleToPlayer, dt * 10);
          guard.attackWindup += dt;
          if (guard.attackWindup >= 0.55) {
            guard.attackWindup = 0;
            guard.attackCooldown = 1.1;
            this._fireGuardWeapon(guard);
            if (this.state !== 'playing') return;
          }
        } else {
          guard.aiState = 'chase';
          guard.attackWindup = Math.max(0, guard.attackWindup - dt * 2);
          const nextNode = this._findNextPathTarget(
            guard.x,
            guard.y,
            guard.lastSeenX,
            guard.lastSeenY
          );
          this._moveGuardToward(
            guard,
            nextNode.x,
            nextNode.y,
            guard.chaseSpeed,
            dt
          );
          if (pDist < 280) nearbyMovingGuard = true;
        }
      } else if (guard.aiState === 'return') {
        const homePt = guard.waypoints[guard.waypointIndex] || {
          x: guard.homeX,
          y: guard.homeY
        };
        const distHome = Math.hypot(homePt.x - guard.x, homePt.y - guard.y);
        if (distHome < 8) {
          guard.x = homePt.x;
          guard.y = homePt.y;
          guard.aiState = 'patrol';
          guard.suspicion = 0;
        } else {
          const nextNode = this._findNextPathTarget(
            guard.x,
            guard.y,
            homePt.x,
            homePt.y
          );
          this._moveGuardToward(guard, nextNode.x, nextNode.y, guard.speed, dt);
          if (pDist < 240) nearbyMovingGuard = true;
        }
      } else if (guard.aiState === 'patrol') {
        if (guard.type === 'patrol' && guard.waypoints.length > 1) {
          if (guard.pauseTimer > 0) {
            guard.pauseTimer = Math.max(0, guard.pauseTimer - dt);
          } else {
            const target = guard.waypoints[guard.waypointIndex];
            const dx = target.x - guard.x;
            const dy = target.y - guard.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 3) {
              guard.x = target.x;
              guard.y = target.y;
              guard.waypointIndex =
                (guard.waypointIndex + 1) % guard.waypoints.length;
              guard.pauseTimer = guard.pauseAtEnds;
            } else {
              this._moveGuardToward(guard, target.x, target.y, guard.speed, dt);
              if (pDist < 220) nearbyMovingGuard = true;
            }
          }
        } else if (guard.type === 'sentry' && guard.angles.length > 1) {
          const targetAngle = guard.angles[guard.angleIndex];
          const diff = Math.abs(normalizeAngle(targetAngle - guard.angle));
          if (diff < 0.03) {
            guard.pauseTimer += dt;
            if (guard.pauseTimer >= 0.85) {
              guard.pauseTimer = 0;
              guard.angleIndex = (guard.angleIndex + 1) % guard.angles.length;
            }
          } else {
            guard.angle = rotateToward(
              guard.angle,
              targetAngle,
              guard.sweepSpeed * dt
            );
          }
        }
      }

      maxSuspicion = Math.max(maxSuspicion, guard.suspicion);
    }

    if (nearbyMovingGuard) {
      this._guardStepTimer += dt;
      const stepInterval = anyChasing ? 0.3 : 0.44;
      if (this._guardStepTimer >= stepInterval) {
        this._guardStepTimer = 0;
        soundEngine.playGuardFootstep();
      }
    } else {
      this._guardStepTimer = 0;
    }

    this._updateAllGuardCones();

    this.particles = this.particles.filter(p => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      return p.life > 0;
    });
    this.slashes = this.slashes.filter(s => {
      s.life -= dt;
      return s.life > 0;
    });
    this.muzzleFlashes = this.muzzleFlashes.filter(m => {
      m.life -= dt;
      return m.life > 0;
    });
    this.popups = this.popups.filter(pop => {
      pop.y -= 24 * dt;
      pop.life -= dt;
      return pop.life > 0;
    });

    const detectionLabel = anyChasing
      ? 'alert'
      : maxSuspicion >= 0.35
        ? 'caution'
        : this.player.inShadow
          ? 'shadow'
          : 'hidden';

    if (
      detectionLabel !== this._lastDetectionLabel ||
      collectedAnyDiamond ||
      this.displayScore !== this.score ||
      Math.floor(this.levelTime * 4) !== Math.floor((this.levelTime - dt) * 4)
    ) {
      this._lastDetectionLabel = detectionLabel;
      this._emitHud();
    }
  }

  _moveGuardToward(guard, tx, ty, speed, dt) {
    const dx = tx - guard.x;
    const dy = ty - guard.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 1) return;
    const desiredAngle = Math.atan2(dy, dx);
    guard.angle = rotateToward(guard.angle, desiredAngle, dt * 7);
    const step = Math.min(dist, speed * dt);
    const nextX = guard.x + (dx / dist) * step;
    const nextY = guard.y + (dy / dist) * step;
    if (!this._collidesWithWalls(nextX, guard.y, 11)) {
      guard.x = nextX;
    }
    if (!this._collidesWithWalls(guard.x, nextY, 11)) {
      guard.y = nextY;
    }
    guard.walkPhase += dt * (speed * 0.14);
  }

  _fireGuardWeapon(guard) {
    if (
      this.state !== 'playing' ||
      this.lives <= 0 ||
      !guard.alive ||
      this._levelCompleted
    ) {
      return;
    }

    this.muzzleFlashes.push({
      x1: guard.x + Math.cos(guard.angle) * 14,
      y1: guard.y + Math.sin(guard.angle) * 14,
      x2: this.player.x,
      y2: this.player.y,
      life: 0.14,
      maxLife: 0.14
    });

    this.lives = Math.max(0, this.lives - 1);
    soundEngine.playDamage();
    this._spawnParticles(this.player.x, this.player.y, '#ef4444', 16);
    this._spawnPopup(this.player.x, this.player.y - 18, '-1 LIFE', '#ef4444');

    if (this.lives <= 0) {
      this.lives = 0;
      this.state = 'gameOver';
      this.clearInputs();
      this._saveBestScore();
      soundEngine.playGameOver();
      this._emitStateChange('game_over');
      this._emitHud();
      return;
    }

    this.player.invulnTimer = 1.4;
    this.callbacks.onAnnounce?.('player_damaged', {lives: this.lives});
    this._emitHud();
  }

  _completeLevel() {
    if (
      this.lives <= 0 ||
      this.state === 'gameOver' ||
      this._levelCompleted
    ) {
      return;
    }
    this._levelCompleted = true;
    this.clearInputs();

    const timeBonus = Math.max(0, Math.round((110 - this.levelTime) * 4));
    const ghostBonus = this.levelAlerts === 0 ? 300 : 0;
    this.score += timeBonus + ghostBonus;
    this._saveBestScore();

    // Unlock the next mission persistently upon completing current mission
    const nextUnlocked = Math.min(LEVELS.length, this.levelIndex + 2);
    if (nextUnlocked > this.unlockedLevel) {
      this.unlockedLevel = nextUnlocked;
      this._saveUnlockedLevel();
    }

    if (this.levelIndex + 1 >= LEVELS.length) {
      this.state = 'victory';
      soundEngine.playVictory();
      this._emitStateChange('victory', {timeBonus, ghostBonus});
    } else {
      this.state = 'levelComplete';
      soundEngine.playLevelComplete();
      this._emitStateChange('level_complete', {timeBonus, ghostBonus});
    }
    this._emitHud();
  }

  getHudSnapshot() {
    const remainingEnemies = this.guards.filter(g => g.alive).length;
    const maxSuspicion = this.guards.reduce(
      (max, g) => (g.alive ? Math.max(max, g.suspicion) : max),
      0
    );
    const anyChasing = this.guards.some(
      g => g.alive && (g.aiState === 'chase' || g.aiState === 'attack')
    );

    let stealthStatus = 'hidden';
    if (anyChasing) stealthStatus = 'alert';
    else if (maxSuspicion >= 0.35) stealthStatus = 'caution';
    else if (this.player.inShadow) stealthStatus = 'shadow';

    const strikeCheck =
      this.state === 'playing'
        ? this.evaluateStrikeTarget()
        : {canEliminate: false, reason: 'no_target'};

    return {
      state: this.state,
      levelNumber: this.levelIndex + 1,
      totalLevels: LEVELS.length,
      unlockedLevel: this.unlockedLevel,
      levelNameKey: LEVELS[this.levelIndex].nameKey,
      levelSubtitleKey: LEVELS[this.levelIndex].subtitleKey,
      score: this.score,
      displayScore: this.displayScore,
      levelScoreEarned: Math.max(0, this.score - this._levelStartScore),
      bestScore: this.bestScore,
      lives: this.lives,
      maxLives: this.maxLives,
      diamondsCollected: this.diamondsCollected,
      levelDiamondsCollected: this.levelDiamondsCollected,
      remainingEnemies,
      totalGuards: this.guards.length,
      stealthStatus,
      combo: this.comboTimer > 0 ? this.combo : 1,
      strikeReady: strikeCheck.canEliminate,
      feedbackKey: this._feedbackMessageKey,
      dashReady: this.player.dashCooldown <= 0,
      levelTime: Math.floor(this.levelTime),
      totalTime: Math.floor(this.totalTime),
      levelAlerts: this.levelAlerts,
      levelTakedowns: this.levelTakedowns,
      totalTakedowns: this.totalTakedowns,
      totalAlerts: this.totalAlerts
    };
  }

  _emitHud() {
    this.callbacks.onHudUpdate?.(this.getHudSnapshot());
  }

  _emitStateChange(eventType, detail = {}) {
    this.callbacks.onStateChange?.(eventType, {
      ...detail,
      ...this.getHudSnapshot()
    });
  }

  _ensureStaticLayer() {
    if (
      isServer ||
      !globalThis.document ||
      (this._staticCanvas && this._staticLevelKey === this.levelIndex)
    ) {
      return;
    }

    if (!this._staticCanvas) {
      this._staticCanvas = globalThis.document.createElement('canvas');
      this._staticCanvas.width = CANVAS_WIDTH;
      this._staticCanvas.height = CANVAS_HEIGHT;
    }

    const sctx = this._staticCanvas.getContext('2d');
    if (!sctx) return;

    this._staticLevelKey = this.levelIndex;
    renderStaticEnvironment(sctx, this.grid, LEVELS[this.levelIndex]);
  }

  /**
   * Renders the full game world onto a 2D canvas context.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    ctx.save();
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // 1. Pre-rendered 3D-style environment layer
    this._ensureStaticLayer();
    if (this._staticCanvas) {
      ctx.drawImage(this._staticCanvas, 0, 0);
    }

    // 2. Mouse click-to-move destination marker
    drawMoveTargetMarker(ctx, this.moveTarget, this._elapsedAnim);

    // 3. Eliminated guard floor markers
    for (const mark of this.eliminatedMarks) {
      ctx.save();
      ctx.translate(mark.x, mark.y);
      ctx.rotate(mark.angle);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.38)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-5, -5);
      ctx.lineTo(5, 5);
      ctx.moveTo(5, -5);
      ctx.lineTo(-5, 5);
      ctx.stroke();
      ctx.restore();
    }

    // 4. Flashlight Vision Cones
    for (const guard of this.guards) {
      if (!guard.alive || guard.conePoints.length < 3) continue;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(guard.conePoints[0].x, guard.conePoints[0].y);
      for (let i = 1; i < guard.conePoints.length; i++) {
        ctx.lineTo(guard.conePoints[i].x, guard.conePoints[i].y);
      }
      ctx.closePath();

      const grad = ctx.createRadialGradient(
        guard.x,
        guard.y,
        6,
        guard.x,
        guard.y,
        guard.visionRange
      );

      if (guard.aiState === 'chase' || guard.aiState === 'attack') {
        grad.addColorStop(0, 'rgba(239, 68, 68, 0.5)');
        grad.addColorStop(1, 'rgba(239, 68, 68, 0.08)');
      } else if (guard.suspicion >= 0.22 || guard.aiState === 'return') {
        grad.addColorStop(0, 'rgba(251, 191, 36, 0.46)');
        grad.addColorStop(1, 'rgba(251, 191, 36, 0.08)');
      } else {
        grad.addColorStop(0, 'rgba(254, 249, 195, 0.48)');
        grad.addColorStop(0.65, 'rgba(254, 240, 138, 0.22)');
        grad.addColorStop(1, 'rgba(254, 240, 138, 0.03)');
      }
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.restore();
    }

    // 5. Glowing Diamonds
    for (const diamond of this.diamonds) {
      if (!diamond.collected) {
        drawDiamond(ctx, diamond, this._elapsedAnim, this.reducedMotion);
      }
    }

    // 6. Guards
    const strikeEval =
      this.state === 'playing' ? this.evaluateStrikeTarget() : null;

    for (const guard of this.guards) {
      if (!guard.alive) continue;
      const isStealthTarget =
        strikeEval?.canEliminate && strikeEval.targetGuard === guard;
      drawGuardCharacter(ctx, guard, isStealthTarget, this._elapsedAnim);

      if (guard.aiState === 'chase' || guard.aiState === 'attack') {
        this._drawMarker(ctx, guard.x, guard.y - 23, '!', '#ef4444');
      } else if (guard.suspicion >= 0.22 || guard.aiState === 'return') {
        this._drawMarker(ctx, guard.x, guard.y - 23, '?', '#facc15');
      } else if (isStealthTarget) {
        this._drawMarker(ctx, guard.x, guard.y - 23, 'STRIKE', '#fde047');
      }
    }

    // 7. Muzzle flashes
    for (const m of this.muzzleFlashes) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, m.life / m.maxLife);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(m.x1, m.y1);
      ctx.lineTo(m.x2, m.y2);
      ctx.stroke();
      ctx.restore();
    }

    // 8. Human Hunter Assassin character
    drawHunterAssassin(ctx, this.player, this._elapsedAnim);

    // 9. Slash arcs, Particles & Floating Score Popups
    for (const slash of this.slashes) {
      const progress = 1 - slash.life / slash.maxLife;
      ctx.save();
      ctx.translate(slash.x, slash.y);
      ctx.rotate(slash.angle);
      ctx.globalAlpha = Math.max(0, 1 - progress);
      ctx.beginPath();
      ctx.arc(0, 0, 22 + progress * 18, -1.05, 1.05);
      ctx.strokeStyle = slash.color || '#38bdf8';
      ctx.lineWidth = 5 * (1 - progress * 0.55);
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
    }

    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const pop of this.popups) {
      const alpha = Math.max(0, pop.life / pop.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '800 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#020617';
      ctx.fillText(pop.text, pop.x + 1, pop.y + 1);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }

    ctx.restore();
  }

  _drawMarker(ctx, x, y, text, color) {
    ctx.save();
    ctx.font = '800 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#020617';
    ctx.fillText(text, x + 1, y + 1);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
    ctx.restore();
  }
}
