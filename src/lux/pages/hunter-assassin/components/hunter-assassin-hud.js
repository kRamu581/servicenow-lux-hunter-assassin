import {html, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {classMap} from 'lit/directives/class-map.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import {i18n} from '@servicenow/aiux/aiux-services';

/**
 * Reusable HUD & tactical action bar for Hunter Assassin.
 */
@customElement('hunter-assassin-hud')
export default class HunterAssassinHud extends AIUXElement {
  @property({type: Object}) hud = null;
  @property({type: Boolean}) muted = false;
  @property({type: Boolean}) showTouchControls = false;

  static styles = css`
    :host {
      display: block;
      width: 100%;
    }

    .game-btn {
      min-height: 40px;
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
      .hud-panel,
      .action-bar {
        background-color: Canvas;
        color: CanvasText;
        border: 2px solid ButtonBorder;
      }

      .game-btn,
      .touch-btn {
        forced-color-adjust: none;
        background-color: ButtonFace;
        color: ButtonText;
        border: 2px solid ButtonBorder;
      }

      .game-btn:hover,
      .touch-btn:hover {
        background-color: Highlight;
        color: HighlightText;
        border-color: Highlight;
      }

      .game-btn:focus-visible,
      .touch-btn:focus-visible {
        outline: 2px solid Highlight;
        outline-offset: 2px;
      }

      .game-btn[aria-pressed='true'] {
        background-color: SelectedItem;
        color: SelectedItemText;
        border-color: ButtonBorder;
      }
    }
  `;

  _emit(name) {
    this.dispatchEvent(
      new CustomEvent(name, {bubbles: true, composed: true})
    );
  }

  _onPause = () => this._emit('hunter-assassin:pause-toggle');
  _onRestart = () => this._emit('hunter-assassin:restart');
  _onMute = () => this._emit('hunter-assassin:mute-toggle');
  _onTouchToggle = () => this._emit('hunter-assassin:touch-toggle');

  _onStrike = e => {
    if (e?.type === 'pointerdown') e.preventDefault();
    this._emit('hunter-assassin:strike');
  };

  _onDash = e => {
    if (e?.type === 'pointerdown') e.preventDefault();
    this._emit('hunter-assassin:dash');
  };

  _getLevelName(num) {
    switch (num) {
      case 1:
        return i18n.getMessage('Warehouse');
      case 2:
        return i18n.getMessage('Military Base');
      case 3:
        return i18n.getMessage('Industrial Compound');
      case 4:
        return i18n.getMessage('Night Operations');
      default:
        return i18n.getMessage('Warehouse');
    }
  }

  _getFeedbackText(key, strikeReady) {
    if (key === 'blocked_by_wall') {
      return i18n.getMessage('Attack blocked by wall or crate.');
    }
    if (key === 'not_behind') {
      return i18n.getMessage('Sneak behind the guard to execute a stealth strike!');
    }
    if (key === 'enemy_alerted') {
      return i18n.getMessage('Guard is alerted! Break line of sight behind cover.');
    }
    if (key === 'no_target') {
      return i18n.getMessage('No enemy in strike range. Move closer behind a guard.');
    }
    if (key === 'eliminated') {
      return i18n.getMessage('Enemy eliminated! Collect the dropped diamond.');
    }
    if (strikeReady) {
      return i18n.getMessage('Target in stealth range — press Space, E, or Strike!');
    }
    return '';
  }

  _renderStealthBadge(status) {
    const classes = classMap({
      'aiux-badge aiux-badge-sm gap-1 font-semibold': true,
      'aiux-badge-success aiux-badge-soft': status === 'hidden',
      'aiux-badge-info aiux-badge-soft': status === 'shadow',
      'aiux-badge-warning aiux-badge-soft': status === 'caution',
      'aiux-badge-error aiux-badge-soft': status === 'alert'
    });
    const label =
      status === 'alert'
        ? i18n.getMessage('Pursuit!')
        : status === 'caution'
          ? i18n.getMessage('Spotted')
          : status === 'shadow'
            ? i18n.getMessage('In Shadow')
            : i18n.getMessage('Hidden');

    return html`<span class=${classes} role="status">${label}</span>`;
  }

  render() {
    if (!this.hud) return nothing;
    const {
      levelNumber,
      totalLevels,
      displayScore,
      bestScore,
      diamondsCollected,
      remainingEnemies,
      totalGuards,
      lives,
      maxLives,
      stealthStatus,
      combo,
      strikeReady,
      dashReady,
      feedbackKey,
      state
    } = this.hud;

    const isPlaying = state === 'playing';
    const isPaused = state === 'paused';
    const banner = isPlaying ? this._getFeedbackText(feedbackKey, strikeReady) : '';

    return html`
      <div
        class="hud-panel aiux-card mb-2 border border-base-300 bg-base-100 shadow-sm"
      >
        <div
          class="aiux-card-body flex flex-col gap-2 p-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between"
        >
          <div class="flex flex-wrap items-center gap-2">
            <span class="aiux-badge aiux-badge-primary aiux-badge-sm font-mono">
              ${i18n.getMessage('M{0}/{1}', [
                String(levelNumber),
                String(totalLevels)
              ])}
            </span>
            <span class="max-w-full break-words text-sm font-semibold text-text-primary">
              ${this._getLevelName(levelNumber)}
            </span>
            ${this._renderStealthBadge(stealthStatus)}
            ${combo > 1
              ? html`<span
                  class="aiux-badge aiux-badge-sm aiux-badge-warning font-mono font-bold"
                >
                  x${combo}
                </span>`
              : nothing}
          </div>

          <div class="flex flex-wrap items-center gap-3 text-xs sm:text-sm">
            <div class="flex items-center gap-1 font-mono text-text-primary">
              <span class="text-text-secondary">${i18n.getMessage('Score')}:</span>
              <strong>${displayScore}</strong>
            </div>

            <div class="flex items-center gap-1 font-mono text-info">
              <span class="text-text-secondary">${i18n.getMessage('Diamonds')}:</span>
              <strong>${diamondsCollected}</strong>
            </div>

            <div class="flex items-center gap-1 font-mono text-text-primary">
              <span class="text-text-secondary">${i18n.getMessage('Guards')}:</span>
              <strong>${remainingEnemies}/${totalGuards}</strong>
            </div>

            <div class="flex items-center gap-1 font-mono text-text-primary">
              <span class="text-text-secondary">${i18n.getMessage('Lives')}:</span>
              <strong>${lives}/${maxLives}</strong>
            </div>

            <div class="flex items-center gap-1 font-mono text-text-secondary">
              <span>${i18n.getMessage('Best')}:</span>
              <span>${bestScore}</span>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-1.5">
            ${isPlaying || isPaused
              ? html`
                  <button
                    type="button"
                    class="game-btn aiux-btn aiux-btn-sm aiux-btn-outline gap-1"
                    @click=${this._onPause}
                  >
                    ${icon({
                      name: isPaused ? 'circle-play' : 'circle-pause',
                      size: 'sm'
                    })}
                    <span>
                      ${isPaused
                        ? i18n.getMessage('Resume')
                        : i18n.getMessage('Pause')}
                    </span>
                  </button>
                  <button
                    type="button"
                    class="game-btn aiux-btn aiux-btn-sm aiux-btn-ghost gap-1"
                    @click=${this._onRestart}
                  >
                    ${icon({name: 'arrow-clockwise', size: 'sm'})}
                    <span>${i18n.getMessage('Restart')}</span>
                  </button>
                `
              : nothing}

            <button
              type="button"
              class="game-btn aiux-btn aiux-btn-sm aiux-btn-ghost gap-1"
              aria-pressed=${this.muted ? 'true' : 'false'}
              @click=${this._onMute}
            >
              ${icon({name: 'speaker', size: 'sm'})}
              <span>
                ${this.muted
                  ? i18n.getMessage('Muted')
                  : i18n.getMessage('Audio On')}
              </span>
            </button>

            <button
              type="button"
              class="game-btn aiux-btn aiux-btn-sm aiux-btn-ghost"
              aria-pressed=${this.showTouchControls ? 'true' : 'false'}
              @click=${this._onTouchToggle}
            >
              ${this.showTouchControls
                ? i18n.getMessage('Hide Joystick')
                : i18n.getMessage('Joystick')}
            </button>
          </div>
        </div>
      </div>

      <div
        class="action-bar aiux-card mt-2 border border-base-300 bg-base-100 shadow-sm"
      >
        <div
          class="aiux-card-body flex flex-col gap-2 p-2.5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              class=${classMap({
                'game-btn touch-btn aiux-btn aiux-btn-sm gap-1.5': true,
                'aiux-btn-warning': strikeReady,
                'aiux-btn-primary': !strikeReady
              })}
              ?disabled=${!isPlaying}
              @pointerdown=${this._onStrike}
              @click=${this._onStrike}
            >
              ${icon({name: 'bullseye-arrow', size: 'sm'})}
              <span>${i18n.getMessage('Strike (Space / E)')}</span>
            </button>

            <button
              type="button"
              class="game-btn touch-btn aiux-btn aiux-btn-sm aiux-btn-secondary gap-1.5"
              ?disabled=${!isPlaying || !dashReady}
              @pointerdown=${this._onDash}
              @click=${this._onDash}
            >
              ${icon({name: 'lightning', size: 'sm'})}
              <span>
                ${dashReady
                  ? i18n.getMessage('Dash (Shift)')
                  : i18n.getMessage('Recharging')}
              </span>
            </button>
          </div>

          <div
            class="max-w-full break-words text-xs font-medium text-text-secondary"
            role="status"
          >
            ${banner ||
            i18n.getMessage(
              'Click floor or WASD/Arrows to move • Sneak behind guards to Strike • Esc to Pause'
            )}
          </div>
        </div>
      </div>
    `;
  }
}
