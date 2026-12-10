import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DIAMOND_SCORE,
  ELIMINATION_SCORE,
  HunterAssassinEngine
} from './engine.js';
import {LEVELS, TILE_SIZE, tileCenter} from './levels.js';
import {soundEngine} from './sound.js';

function positionBehindGuard(engine, guard) {
  const bx = guard.x - Math.cos(guard.angle) * 28;
  const by = guard.y - Math.sin(guard.angle) * 28;
  engine.player.x = bx;
  engine.player.y = by;

  if (
    engine._isObstacleAtPixel(bx, by) ||
    !engine._hasLineOfSight(bx, by, guard.x, guard.y)
  ) {
    const fx = guard.x - Math.sin(guard.angle) * 24;
    const fy = guard.y + Math.cos(guard.angle) * 24;
    if (
      !engine._isObstacleAtPixel(fx, fy) &&
      engine._hasLineOfSight(fx, fy, guard.x, guard.y)
    ) {
      engine.player.x = fx;
      engine.player.y = fy;
    } else {
      engine.player.x = guard.x - Math.cos(guard.angle) * 12;
      engine.player.y = guard.y - Math.sin(guard.angle) * 12;
    }
  }
}

test('1. keyboard + mouse click-to-move and wall/crate collision detection', () => {
  const engine = new HunterAssassinEngine();
  engine.startNewGame(0);

  const startX = engine.player.x;
  const startY = engine.player.y;

  // Keyboard movement
  engine.setInputKey('right', true);
  for (let i = 0; i < 10; i++) engine.update(0.016);
  engine.setInputKey('right', false);
  assert.ok(engine.player.x > startX);

  // Wall collision
  engine.setInputKey('left', true);
  for (let i = 0; i < 60; i++) engine.update(0.016);
  engine.setInputKey('left', false);
  assert.ok(engine.player.x >= TILE_SIZE + engine.player.radius - 1);
  assert.equal(Math.round(engine.player.y), Math.round(startY));

  // Mouse click-to-move steers around obstacles
  const target = tileCenter(2, 3);
  engine.setMoveTarget(target.x, target.y);
  assert.ok(engine.moveTarget !== null);
  for (let i = 0; i < 90; i++) engine.update(0.02);
  assert.ok(Math.hypot(engine.player.x - target.x, engine.player.y - target.y) < 12);

  // Crate collision
  engine.player.x = tileCenter(3, 1).x;
  engine.player.y = tileCenter(3, 1).y;
  engine.setInputKey('right', true);
  for (let i = 0; i < 40; i++) engine.update(0.016);
  engine.setInputKey('right', false);
  assert.ok(engine.player.x <= 4 * TILE_SIZE - engine.player.radius + 1);
});

test('2. stealth elimination failure reasons and combo bonus rewards', () => {
  const engine = new HunterAssassinEngine();
  engine.startNewGame(0);

  assert.equal(engine.triggerAttack().reason, 'no_target');

  const guard = engine.guards[0];
  guard.angle = 0;
  engine.player.attackCooldown = 0;
  engine.player.x = guard.x + 36;
  engine.player.y = guard.y;
  assert.equal(engine.triggerAttack().reason, 'not_behind');

  guard.x = tileCenter(8, 1).x;
  guard.y = tileCenter(8, 1).y;
  guard.aiState = 'chase';
  engine.player.attackCooldown = 0;
  engine.player.x = guard.x - 36;
  engine.player.y = guard.y;
  assert.equal(engine.triggerAttack().reason, 'enemy_alerted');

  guard.aiState = 'patrol';
  guard.x = 5 * TILE_SIZE + 8;
  guard.y = tileCenter(5, 1).y;
  engine.player.attackCooldown = 0;
  engine.player.x = 4 * TILE_SIZE - 8;
  engine.player.y = guard.y;
  assert.equal(engine.triggerAttack().reason, 'blocked_by_wall');

  // Consecutive stealth kills award x1 then x2 combo bonus
  engine.loadLevel(0, true);
  engine.state = 'playing';
  positionBehindGuard(engine, engine.guards[0]);
  assert.equal(engine.triggerAttack().success, true);
  assert.equal(engine.score, ELIMINATION_SCORE * 1);

  engine.player.attackCooldown = 0;
  positionBehindGuard(engine, engine.guards[1]);
  assert.equal(engine.triggerAttack().success, true);
  assert.equal(engine.score, ELIMINATION_SCORE * 1 + ELIMINATION_SCORE * 2);

  // Collecting spawned diamond immediately awards +50
  const d = engine.diamonds[0];
  const beforeDiamond = engine.score;
  engine.player.x = d.x;
  engine.player.y = d.y;
  engine.update(0.016);
  assert.equal(d.collected, true);
  assert.equal(engine.score, beforeDiamond + DIAMOND_SCORE);
});

test('3. locked missions stay locked until prior mission completes; all 4 missions unlock sequentially', () => {
  const engine = new HunterAssassinEngine();
  assert.equal(engine.unlockedLevel, 1);

  // Attempting to start Mission 3 before unlocking falls back to Mission 1
  const startedIdx = engine.startNewGame(2);
  assert.equal(startedIdx, 0);
  assert.equal(engine.levelIndex, 0);

  const expectedNames = [
    'Warehouse',
    'Military Base',
    'Industrial Compound',
    'Night Operations'
  ];

  for (let lvl = 0; lvl < LEVELS.length; lvl++) {
    assert.equal(engine.levelIndex, lvl);
    assert.equal(LEVELS[lvl].nameKey, expectedNames[lvl]);

    for (let gIdx = 0; gIdx < engine.guards.length; gIdx++) {
      const guard = engine.guards[gIdx];
      engine.player.attackCooldown = 0;
      engine.player.invulnTimer = 2;
      positionBehindGuard(engine, guard);
      assert.equal(engine.triggerAttack().success, true);
    }

    if (lvl < LEVELS.length - 1) {
      assert.equal(engine.state, 'levelComplete');
      assert.equal(engine.unlockedLevel, lvl + 2);
      const scoreBeforeNext = engine.score;
      assert.equal(engine.nextLevel(), true);
      assert.equal(engine.nextLevel(), false);
      assert.equal(engine.score, scoreBeforeNext);
      assert.equal(engine.lives, engine.maxLives);
    } else {
      assert.equal(engine.state, 'victory');
      assert.equal(engine.unlockedLevel, 4);
    }
  }

  assert.equal(engine.diamondsCollected, 4 + 5 + 7 + 9);

  // Play Again starts Mission 1
  engine.startNewGame(0);
  assert.equal(engine.state, 'playing');
  assert.equal(engine.levelIndex, 0);
  assert.equal(engine.score, 0);
  assert.equal(engine.diamondsCollected, 0);
});

test('4. Game Over stops gameplay and Restart Mission restarts current level', () => {
  const engine = new HunterAssassinEngine();
  engine.startNewGame(0);

  // Clear Mission 1 to unlock Mission 2
  for (const g of engine.guards) {
    engine.player.attackCooldown = 0;
    positionBehindGuard(engine, g);
    engine.triggerAttack();
  }
  assert.equal(engine.state, 'levelComplete');
  const enterL2Score = engine.score;
  const enterL2Diamonds = engine.diamondsCollected;
  engine.nextLevel();
  assert.equal(engine.levelIndex, 1);

  // Lose all 3 lives in Mission 2
  const attacker = engine.guards[1];
  for (let i = 0; i < 3; i++) {
    engine.player.invulnTimer = 0;
    engine._fireGuardWeapon(attacker);
  }
  assert.equal(engine.lives, 0);
  assert.equal(engine.state, 'gameOver');

  // Gameplay stopped
  const xFrozen = engine.player.x;
  engine.setInputKey('right', true);
  engine.update(0.05);
  assert.equal(engine.player.x, xFrozen);
  assert.equal(engine.triggerAttack().success, false);
  engine._completeLevel();
  assert.equal(engine.state, 'gameOver');

  // Restart restarts current level (Mission 2)
  engine.restartLevel();
  assert.equal(engine.state, 'playing');
  assert.equal(engine.levelIndex, 1);
  assert.equal(engine.lives, engine.maxLives);
  assert.equal(engine.score, enterL2Score);
  assert.equal(engine.diamondsCollected, enterL2Diamonds);
});

test('5. guard AI chase, attack, return to patrol, and pause/resume', () => {
  const engine = new HunterAssassinEngine();
  engine.startNewGame(0);

  const guard = engine.guards[0];
  guard.angle = 0;
  engine.player.invulnTimer = 0;
  engine.player.x = guard.x + 80;
  engine.player.y = guard.y;

  for (let i = 0; i < 60; i++) {
    engine.update(0.03);
    if (guard.aiState === 'chase' || guard.aiState === 'attack') break;
  }
  assert.ok(guard.aiState === 'chase' || guard.aiState === 'attack');

  engine.player.x = tileCenter(1, 1).x;
  engine.player.y = tileCenter(1, 1).y;
  for (let i = 0; i < 160; i++) {
    engine.update(0.03);
    if (guard.aiState === 'return' || guard.aiState === 'patrol') break;
  }
  assert.ok(guard.aiState === 'return' || guard.aiState === 'patrol');

  engine.togglePause();
  assert.equal(engine.state, 'paused');
  engine.togglePause();
  assert.equal(engine.state, 'playing');
});

test('6. all distinct sound effects including footsteps and knife attack run safely', () => {
  soundEngine.setMuted(false);
  soundEngine.playPlayerFootstep();
  soundEngine.playGuardFootstep();
  soundEngine.playKnifeAttack();
  soundEngine.playElimination();
  soundEngine.playDiamond();
  soundEngine.playAlert();
  soundEngine.playDamage();
  soundEngine.playLevelComplete();
  soundEngine.playVictory();
  soundEngine.playGameOver();
  soundEngine.playClick();
  soundEngine.playDash();
  soundEngine.playDenied();
  soundEngine.startBackgroundMusic();
  soundEngine.stopBackgroundMusic();
  soundEngine.setMuted(true);
  assert.equal(soundEngine.muted, true);
});
