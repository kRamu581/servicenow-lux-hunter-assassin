import {html, css, nothing, isServer} from 'lit';
import {customElement, query, state} from 'lit/decorators.js';
import {classMap} from 'lit/directives/class-map.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {AriaLiveController} from '@servicenow/aiux/aiux-controller-aria-live';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import {i18n} from '@servicenow/aiux/aiux-services';
import {CANVAS_HEIGHT, CANVAS_WIDTH, LEVELS} from './levels.js';
import {HunterAssassinEngine} from './engine.js';
import {soundEngine} from './sound.js';
import './hunter-assassin-hud.js';
import './hunter-assassin-overlays.js';

const INITIAL_HUD = {
  state: 'start',
  levelNumber: 1,
  totalLevels: LEVELS.length,
  unlockedLevel: 1,
  levelNameKey: LEVELS[0].nameKey,
  levelSubtitleKey: LEVELS[0].subtitleKey,
  score: 0,
  displayScore: 0,
  levelScoreEarned: 0,
  bestScore: 0,
  lives: 3,
  maxLives: 3,
  diamondsCollected: 0,
  levelDiamondsCollected: 0,
  remainingEnemies: LEVELS[0].guards.length,
  totalGuards: LEVELS[0].guards.length,
  stealthStatus: 'hidden',
  combo: 1,
  strikeReady: false,
  feedbackKey: '',
  dashReady: true,
  levelTime: 0,
  totalTime: 0,
  levelAlerts: 0,
  levelTakedowns: 0,
  totalTakedowns: 0,
  totalAlerts: 0
};

@customElement('hunter-assassin-game')
export default class HunterAssassinGame extends AIUXElement {
  @state() _hud = INITIAL_HUD;
  @state() _muted = false;
  @state() _showTouchControls = false;
  @state() _joyKnobX = 0;
  @state() _joyKnobY = 0;
  @state() _levelBonus = {timeBonus: 0, ghostBonus: 0};

  @query('#game-canvas') _canvas;

  _live = new AriaLiveController(this);
  _engine = null;
  _rafId = 0;
  _lastFrameTime = 0;
  _motionQuery = null;
  _joyPointerId = null;
  _joyCenter = null;
  _canvasPointerId = null;
  _canvasPointerOrigin = null;
  _canvasMoved = false;

  static styles = css`
    :host {
      display: block;
      width: 100%;
    }

    .stage-wrapper {
      position: relative;
      width: 100%;
      max-width: 760px;
      margin-inline: auto;
      border-radius: var(--radius-xl, 0.75rem);
      overflow: hidden;
      border: 1px solid var(--color-base-300);
      background-color: var(--color-neutral);
    }

    @media (min-width: 640px) {
      .stage-wrapper {
        max-width: min(
          100%,
          760px,
          max(440px, calc((100dvh - 235px) * 800 / 520))
        );
      }
    }

    .game-canvas {
      display: block;
      width: 100%;
      height: auto;
      aspect-ratio: 800 / 520;
      touch-action: none;
      cursor: crosshair;
      background-color: var(--color-neutral);
    }

    .game-canvas:focus-visible {
      outline: 3px solid var(--color-primary);
      outline-offset: -3px;
    }

    .joystick-pad {
      position: relative;
      width: 116px;
      height: 116px;
      border-radius: 9999px;
      border: 2px solid var(--color-base-300);
      background-color: var(--color-base-200);
      touch-action: none;
      user-select: none;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .joystick-knob {
      width: 48px;
      height: 48px;
      border-radius: 9999px;
      background-color: var(--color-primary);
      color: var(--color-primary-content);
      display: flex;
      align-items: center;
      justify-content: center;
      pointer-events: none;
    }

    .touch-btn {
      min-width: 44px;
      min-height: 44px;
      touch-action: none;
      user-select: none;
      transition: transform var(--duration-xs, 150ms) var(--ease-medium-accel, ease);
    }

    .touch-btn:active {
      transform: scale(0.95);
    }

    @media (prefers-reduced-motion: reduce) {
      .touch-btn {
        transition: none;
      }
      .touch-btn:active {
        transform: none;
      }
    }

    @media (forced-colors: active) {
      .stage-wrapper {
        border: 2px solid ButtonBorder;
        background-color: Canvas;
      }

      .game-canvas {
        forced-color-adjust: none;
      }

      .touch-panel,
      .joystick-pad {
        background-color: Canvas;
        color: CanvasText;
        border: 2px solid ButtonBorder;
      }

      .joystick-knob {
        forced-color-adjust: none;
        background-color: Highlight;
        color: HighlightText;
      }

      .touch-btn {
        forced-color-adjust: none;
        background-color: ButtonFace;
        color: ButtonText;
        border: 2px solid ButtonBorder;
      }

      .touch-btn:hover {
        background-color: Highlight;
        color: HighlightText;
        border-color: Highlight;
      }

      .touch-btn:focus-visible {
        outline: 2px solid Highlight;
        outline-offset: 2px;
      }
    }
  `;

  constructor() {
    super();
    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onWindowBlur = this._onWindowBlur.bind(this);
    this._onLoopFrame = this._onLoopFrame.bind(this);
    this._onMotionChange = this._onMotionChange.bind(this);
  }

  connectedCallback() {
    super.connectedCallback();
    if (!isServer) {
      this._initClientEngine();
      this._showTouchControls =
        window.matchMedia('(pointer: coarse)').matches ||
        window.innerWidth < 768;
      window.addEventListener('keydown', this._onKeyDown);
      window.addEventListener('keyup', this._onKeyUp);
      window.addEventListener('blur', this._onWindowBlur);
      this._motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      if (this._engine) {
        this._engine.reducedMotion = this._motionQuery.matches;
      }
      this._motionQuery.addEventListener('change', this._onMotionChange);
    }
  }

  firstUpdated() {
    if (!this._engine) {
      this._initClientEngine();
    }
    this._startRenderLoop();
    this._drawCurrentFrame();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    if (!isServer) {
      soundEngine.stopBackgroundMusic();
      window.removeEventListener('keydown', this._onKeyDown);
      window.removeEventListener('keyup', this._onKeyUp);
      window.removeEventListener('blur', this._onWindowBlur);
      this._motionQuery?.removeEventListener('change', this._onMotionChange);
      if (this._rafId) {
        window.cancelAnimationFrame(this._rafId);
        this._rafId = 0;
      }
    }
  }

  _initClientEngine() {
    if (this._engine) return;
    this._engine = new HunterAssassinEngine({
      onHudUpdate: hud => {
        this._hud = {...hud};
      },
      onStateChange: (eventType, detail) => {
        if (
          typeof detail?.timeBonus === 'number' ||
          typeof detail?.ghostBonus === 'number'
        ) {
          this._levelBonus = {
            timeBonus: detail.timeBonus || 0,
            ghostBonus: detail.ghostBonus || 0
          };
        }
        this._announceState(eventType, detail);
      },
      onAnnounce: (eventType, detail) => {
        this._announceGameplayEvent(eventType, detail);
      }
    });
    this._hud = this._engine.getHudSnapshot();
  }

  _onMotionChange(e) {
    if (this._engine) {
      this._engine.reducedMotion = Boolean(e.matches);
    }
  }

  _startRenderLoop() {
    if (this._rafId || isServer) return;
    this._lastFrameTime = window.performance.now();
    this._rafId = window.requestAnimationFrame(this._onLoopFrame);
  }

  _onLoopFrame(now) {
    const dt = (now - this._lastFrameTime) / 1000;
    this._lastFrameTime = now;

    if (this._engine) {
      this._engine.update(dt);
      this._drawCurrentFrame();

      if (
        this._engine.state !== 'playing' &&
        this._engine.displayScore === this._engine.score
      ) {
        this._rafId = 0;
        return;
      }
    }
    this._rafId = window.requestAnimationFrame(this._onLoopFrame);
  }

  _drawCurrentFrame() {
    const canvas = this._canvas;
    if (!canvas || !this._engine) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    this._engine.render(ctx);
  }

  _announceState(eventType, detail) {
    switch (eventType) {
      case 'started':
        this._live.announce(
          i18n.getMessage(
            'Mission started. Sneak behind guards to eliminate them and collect diamonds.'
          )
        );
        break;
      case 'paused':
        this._live.announce(i18n.getMessage('Game paused.'));
        break;
      case 'resumed':
        this._live.announce(i18n.getMessage('Game resumed.'));
        break;
      case 'level_complete':
        this._live.announce(
          i18n.getMessage('Mission {0} completed! Score: {1}.', [
            String(detail?.levelNumber ?? 1),
            String(detail?.score ?? 0)
          ])
        );
        break;
      case 'victory':
        soundEngine.stopBackgroundMusic();
        this._live.announce(
          i18n.getMessage('Campaign completed! Final score {0}.', [
            String(detail?.score ?? 0)
          ])
        );
        break;
      case 'game_over':
        soundEngine.stopBackgroundMusic();
        this._live.announce(
          i18n.getMessage('Mission failed. Final score: {0}.', [
            String(detail?.score ?? 0)
          ])
        );
        break;
      default:
        break;
    }
  }

  _announceGameplayEvent(eventType, detail) {
    switch (eventType) {
      case 'stealth_takedown':
        this._live.announce(
          i18n.getMessage('Guard eliminated! Plus {0} points.', [
            String(detail?.points ?? 100)
          ])
        );
        break;
      case 'diamond_collected':
        this._live.announce(
          i18n.getMessage('Diamond collected! Total diamonds: {0}.', [
            String(detail?.diamonds ?? 1)
          ])
        );
        break;
      case 'guard_alerted':
        this._live.announce(
          i18n.getMessage('Guard alerted and pursuing! Break line of sight.')
        );
        break;
      case 'player_damaged':
        this._live.announce(
          i18n.getMessage('Hit by guard! Lives remaining: {0}.', [
            String(detail?.lives ?? 0)
          ])
        );
        break;
      default:
        break;
    }
  }

  _isInteractiveTarget(target) {
    if (!target || typeof target.closest !== 'function') return false;
    return Boolean(target.closest('button, a, input, select, textarea'));
  }

  _onKeyDown(e) {
    if (!this._engine) return;
    const key = e.key;
    const lower = key.toLowerCase();
    const isPlaying = this._engine.state === 'playing';
    const onControl = this._isInteractiveTarget(
      e.composedPath?.()[0] || e.target
    );

    if (key === 'Escape' || lower === 'p') {
      if (this._engine.state === 'playing' || this._engine.state === 'paused') {
        e.preventDefault();
        this._handlePauseToggle();
      }
      return;
    }

    if (lower === 'r' && !e.ctrlKey && !e.metaKey && !onControl) {
      if (this._engine.state !== 'start') {
        e.preventDefault();
        this._handleRestartLevel();
      }
      return;
    }

    if (!isPlaying) {
      if ((key === 'Enter' || key === ' ') && !onControl) {
        if (this._engine.state === 'start') {
          e.preventDefault();
          this._handleStartGame({detail: {startLevel: 0}});
        } else if (this._engine.state === 'levelComplete') {
          e.preventDefault();
          this._handleNextLevel();
        }
      }
      return;
    }

    let handledMove = true;
    if (key === 'ArrowUp' || lower === 'w') this._engine.setInputKey('up', true);
    else if (key === 'ArrowDown' || lower === 's')
      this._engine.setInputKey('down', true);
    else if (key === 'ArrowLeft' || lower === 'a')
      this._engine.setInputKey('left', true);
    else if (key === 'ArrowRight' || lower === 'd')
      this._engine.setInputKey('right', true);
    else handledMove = false;

    if (handledMove) {
      e.preventDefault();
      return;
    }

    if ((key === ' ' || lower === 'e') && !onControl) {
      e.preventDefault();
      this._engine.triggerAttack();
      return;
    }

    if (key === 'Shift') {
      e.preventDefault();
      this._engine.triggerDash();
    }
  }

  _onKeyUp(e) {
    if (!this._engine) return;
    const key = e.key;
    const lower = key.toLowerCase();
    if (key === 'ArrowUp' || lower === 'w') this._engine.setInputKey('up', false);
    if (key === 'ArrowDown' || lower === 's')
      this._engine.setInputKey('down', false);
    if (key === 'ArrowLeft' || lower === 'a')
      this._engine.setInputKey('left', false);
    if (key === 'ArrowRight' || lower === 'd')
      this._engine.setInputKey('right', false);
  }

  _onWindowBlur() {
    this._joyKnobX = 0;
    this._joyKnobY = 0;
    this._joyPointerId = null;
    this._engine?.clearInputs();
  }

  _handleStartGame = e => {
    const startLevel = e?.detail?.startLevel ?? 0;
    soundEngine.playClick();
    soundEngine.startBackgroundMusic();
    this._engine?.startNewGame(startLevel);
    this._startRenderLoop();
    this._drawCurrentFrame();
    this._canvas?.focus();
  };

  _handleResumeGame = () => {
    soundEngine.playClick();
    soundEngine.startBackgroundMusic();
    this._engine?.togglePause();
    this._startRenderLoop();
    this._canvas?.focus();
  };

  _handlePauseToggle = () => {
    soundEngine.playClick();
    this._engine?.togglePause();
    if (this._engine?.state === 'playing') {
      soundEngine.startBackgroundMusic();
      this._startRenderLoop();
    }
  };

  _handleRestartLevel = () => {
    soundEngine.playClick();
    soundEngine.startBackgroundMusic();
    this._engine?.restartLevel();
    this._startRenderLoop();
    this._drawCurrentFrame();
    this._canvas?.focus();
  };

  _handleNextLevel = () => {
    soundEngine.playClick();
    soundEngine.startBackgroundMusic();
    this._engine?.nextLevel();
    this._startRenderLoop();
    this._drawCurrentFrame();
    this._canvas?.focus();
  };

  _handleMainMenu = () => {
    soundEngine.playClick();
    soundEngine.stopBackgroundMusic();
    this._engine?.returnToTitle();
    this._drawCurrentFrame();
  };

  _handleToggleMute = () => {
    this._muted = !this._muted;
    soundEngine.setMuted(this._muted);
    if (!this._muted) {
      soundEngine.playClick();
      if (this._engine?.state === 'playing') {
        soundEngine.startBackgroundMusic();
      }
    }
  };

  _handleToggleTouchPad = () => {
    soundEngine.playClick();
    this._showTouchControls = !this._showTouchControls;
  };

  _handleAttackAction = e => {
    if (e?.type === 'pointerdown') {
      e.preventDefault();
    }
    this._engine?.triggerAttack();
    this._canvas?.focus();
  };

  _handleDashAction = e => {
    if (e?.type === 'pointerdown') {
      e.preventDefault();
    }
    this._engine?.triggerDash();
    this._canvas?.focus();
  };

  _handleJoystickDown = e => {
    if (!this._engine || this._engine.state !== 'playing') return;
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    this._joyPointerId = e.pointerId;
    this._joyCenter = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);
    this._updateJoystickFromPoint(e.clientX, e.clientY);
  };

  _handleJoystickMove = e => {
    if (this._joyPointerId !== e.pointerId || !this._joyCenter) return;
    this._updateJoystickFromPoint(e.clientX, e.clientY);
  };

  _handleJoystickUp = e => {
    if (this._joyPointerId !== e.pointerId) return;
    this._joyPointerId = null;
    this._joyCenter = null;
    this._joyKnobX = 0;
    this._joyKnobY = 0;
    this._engine?.setTouchVector(0, 0);
  };

  _updateJoystickFromPoint(clientX, clientY) {
    if (!this._joyCenter || !this._engine) return;
    const maxRadius = 36;
    const dx = clientX - this._joyCenter.x;
    const dy = clientY - this._joyCenter.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 4) {
      this._joyKnobX = 0;
      this._joyKnobY = 0;
      this._engine.setTouchVector(0, 0);
      return;
    }
    const clamped = Math.min(maxRadius, dist);
    const nx = dx / dist;
    const ny = dy / dist;
    this._joyKnobX = Math.round(nx * clamped);
    this._joyKnobY = Math.round(ny * clamped);
    const strength = clamped / maxRadius;
    this._engine.setTouchVector(nx * strength, ny * strength);
  }

  _handleNudgeDir = e => {
    const dir = e.currentTarget?.dataset?.dir;
    if (!dir || !this._engine) return;
    this._engine.setInputKey('up', dir === 'up');
    this._engine.setInputKey('down', dir === 'down');
    this._engine.setInputKey('left', dir === 'left');
    this._engine.setInputKey('right', dir === 'right');
  };

  _handleNudgeRelease = () => {
    if (!this._engine) return;
    this._engine.setInputKey('up', false);
    this._engine.setInputKey('down', false);
    this._engine.setInputKey('left', false);
    this._engine.setInputKey('right', false);
  };

  _handleCanvasPointerDown = e => {
    if (!this._engine || this._engine.state !== 'playing') return;
    this._canvas?.focus();
    this._canvasPointerId = e.pointerId;
    this._canvasPointerOrigin = {x: e.clientX, y: e.clientY};
    this._canvasMoved = false;
  };

  _handleCanvasPointerMove = e => {
    if (
      !this._engine ||
      this._engine.state !== 'playing' ||
      this._canvasPointerId !== e.pointerId ||
      !this._canvasPointerOrigin
    ) {
      return;
    }
    const dx = e.clientX - this._canvasPointerOrigin.x;
    const dy = e.clientY - this._canvasPointerOrigin.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 12) {
      return;
    }
    this._canvasMoved = true;
    const clamped = Math.min(40, dist) / 40;
    this._engine.setTouchVector((dx / dist) * clamped, (dy / dist) * clamped);
  };

  _handleCanvasPointerUp = e => {
    if (this._canvasPointerId !== e.pointerId) return;
    const wasClick = !this._canvasMoved;
    this._canvasPointerId = null;
    this._canvasPointerOrigin = null;
    this._engine?.setTouchVector(0, 0);

    // Click/tap-to-move on floor (classic Hunter Assassin control)
    if (wasClick && this._canvas && this._engine?.state === 'playing') {
      const rect = this._canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const worldX = ((e.clientX - rect.left) / rect.width) * CANVAS_WIDTH;
        const worldY = ((e.clientY - rect.top) / rect.height) * CANVAS_HEIGHT;
        this._engine.setMoveTarget(worldX, worldY);
      }
    }
  };

  _renderTouchControls() {
    if (!this._showTouchControls) return nothing;
    const {dashReady, strikeReady, state} = this._hud;
    const disabled = state !== 'playing';
    const knobStyle = `transform: translate(${this._joyKnobX}px, ${this._joyKnobY}px)`;

    return html`
      <div
        class="touch-panel aiux-card mt-2 border border-base-300 bg-base-100 shadow-sm"
        role="region"
        aria-label=${i18n.getMessage('Mobile Virtual Joystick and Action Controls')}
      >
        <div
          class="aiux-card-body flex flex-col items-center justify-between gap-4 p-3 sm:flex-row"
        >
          <div class="flex items-center gap-3">
            <div
              class="joystick-pad"
              role="application"
              aria-label=${i18n.getMessage('Virtual Movement Joystick')}
              @pointerdown=${this._handleJoystickDown}
              @pointermove=${this._handleJoystickMove}
              @pointerup=${this._handleJoystickUp}
              @pointercancel=${this._handleJoystickUp}
            >
              <div class="joystick-knob shadow-md" style=${knobStyle}>
                ${icon({name: 'bullseye-arrow', size: 'sm'})}
              </div>
            </div>

            <div
              class="grid grid-cols-3 gap-1"
              role="group"
              aria-label=${i18n.getMessage('Directional Buttons')}
            >
              <div></div>
              <button
                type="button"
                class="touch-btn aiux-btn aiux-btn-xs aiux-btn-outline aiux-btn-square"
                data-dir="up"
                ?disabled=${disabled}
                aria-label=${i18n.getMessage('Move Up')}
                @pointerdown=${this._handleNudgeDir}
                @pointerup=${this._handleNudgeRelease}
                @pointercancel=${this._handleNudgeRelease}
                @pointerleave=${this._handleNudgeRelease}
              >
                ${icon({name: 'arrow-up', size: 'xs'})}
              </button>
              <div></div>
              <button
                type="button"
                class="touch-btn aiux-btn aiux-btn-xs aiux-btn-outline aiux-btn-square"
                data-dir="left"
                ?disabled=${disabled}
                aria-label=${i18n.getMessage('Move Left')}
                @pointerdown=${this._handleNudgeDir}
                @pointerup=${this._handleNudgeRelease}
                @pointercancel=${this._handleNudgeRelease}
                @pointerleave=${this._handleNudgeRelease}
              >
                ${icon({name: 'arrow-left', size: 'xs'})}
              </button>
              <button
                type="button"
                class="touch-btn aiux-btn aiux-btn-xs aiux-btn-outline aiux-btn-square"
                data-dir="down"
                ?disabled=${disabled}
                aria-label=${i18n.getMessage('Move Down')}
                @pointerdown=${this._handleNudgeDir}
                @pointerup=${this._handleNudgeRelease}
                @pointercancel=${this._handleNudgeRelease}
                @pointerleave=${this._handleNudgeRelease}
              >
                ${icon({name: 'arrow-down', size: 'xs'})}
              </button>
              <button
                type="button"
                class="touch-btn aiux-btn aiux-btn-xs aiux-btn-outline aiux-btn-square"
                data-dir="right"
                ?disabled=${disabled}
                aria-label=${i18n.getMessage('Move Right')}
                @pointerdown=${this._handleNudgeDir}
                @pointerup=${this._handleNudgeRelease}
                @pointercancel=${this._handleNudgeRelease}
                @pointerleave=${this._handleNudgeRelease}
              >
                ${icon({name: 'arrow-right', size: 'xs'})}
              </button>
            </div>
          </div>

          <div class="flex w-full flex-wrap items-center justify-center gap-3 sm:w-auto">
            <button
              type="button"
              class=${classMap({
                'touch-btn aiux-btn min-w-28 gap-2': true,
                'aiux-btn-warning': strikeReady,
                'aiux-btn-primary': !strikeReady
              })}
              ?disabled=${disabled}
              @pointerdown=${this._handleAttackAction}
              @click=${this._handleAttackAction}
            >
              ${icon({name: 'bullseye-arrow', size: 'sm'})}
              <span>${i18n.getMessage('Strike')}</span>
            </button>

            <button
              type="button"
              class="touch-btn aiux-btn aiux-btn-secondary min-w-28 gap-2"
              ?disabled=${disabled || !dashReady}
              @pointerdown=${this._handleDashAction}
              @click=${this._handleDashAction}
            >
              ${icon({name: 'lightning', size: 'sm'})}
              <span>
                ${dashReady
                  ? i18n.getMessage('Dash')
                  : i18n.getMessage('Recharging')}
              </span>
            </button>
          </div>
        </div>
      </div>
    `;
  }

  render() {
    return html`
      <section
        class="mx-auto max-w-5xl"
        aria-label=${i18n.getMessage('Hunter Assassin Game')}
        @hunter-assassin:start=${this._handleStartGame}
        @hunter-assassin:resume=${this._handleResumeGame}
        @hunter-assassin:pause-toggle=${this._handlePauseToggle}
        @hunter-assassin:restart=${this._handleRestartLevel}
        @hunter-assassin:next-level=${this._handleNextLevel}
        @hunter-assassin:main-menu=${this._handleMainMenu}
        @hunter-assassin:mute-toggle=${this._handleToggleMute}
        @hunter-assassin:touch-toggle=${this._handleToggleTouchPad}
        @hunter-assassin:strike=${this._handleAttackAction}
        @hunter-assassin:dash=${this._handleDashAction}
      >
        <hunter-assassin-hud
          .hud=${this._hud}
          .muted=${this._muted}
          .showTouchControls=${this._showTouchControls}
        ></hunter-assassin-hud>

        <div class="stage-wrapper shadow-lg">
          <canvas
            id="game-canvas"
            class="game-canvas"
            width=${CANVAS_WIDTH}
            height=${CANVAS_HEIGHT}
            tabindex="0"
            role="application"
            aria-label=${i18n.getMessage(
              'Hunter Assassin game board. Click or use WASD or Arrow keys to move, Space or E to eliminate guards from behind, Shift to dash, and Escape to pause.'
            )}
            @pointerdown=${this._handleCanvasPointerDown}
            @pointermove=${this._handleCanvasPointerMove}
            @pointerup=${this._handleCanvasPointerUp}
            @pointercancel=${this._handleCanvasPointerUp}
          ></canvas>

          <hunter-assassin-overlays
            .hud=${this._hud}
            .levelBonus=${this._levelBonus}
          ></hunter-assassin-overlays>
        </div>

        ${this._renderTouchControls()}
      </section>
    `;
  }
}
