import {html, css, nothing, isServer} from 'lit';
import {customElement, property, query, state} from 'lit/decorators.js';
import {classMap} from 'lit/directives/class-map.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {icon} from '@servicenow/aiux/aiux-directive-icon';
import {i18n} from '@servicenow/aiux/aiux-services';
import {LEVELS} from './levels.js';

/**
 * Reusable modal/stage overlays for Hunter Assassin:
 * Start + Mission Select, Pause, Mission Completed, Campaign Completed, and Game Over.
 */
@customElement('hunter-assassin-overlays')
export default class HunterAssassinOverlays extends AIUXElement {
  @property({type: Object}) hud = null;
  @property({type: Object}) levelBonus = null;
  @state() _selectedMission = 0;

  @query('#logo-canvas') _logoCanvas;

  static styles = css`
    :host {
      display: contents;
    }

    .stage-overlay {
      position: relative;
      padding: 1rem;
      background-color: var(--color-base-200);
      color: var(--color-text-primary);
      border-top: 1px solid var(--color-base-300);
      transition: opacity var(--duration-lg, 300ms) linear;
    }

    @media (min-width: 640px) {
      .stage-overlay {
        position: absolute;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 1.25rem;
        border-top: none;
        background-color: color-mix(in srgb, var(--color-neutral) 78%, transparent);
        backdrop-filter: blur(6px);
      }
    }

    .overlay-card {
      width: 100%;
      max-width: 32rem;
      border-radius: var(--radius-xl, 0.75rem);
      border: 1px solid var(--color-base-300);
      background-color: var(--color-base-100);
      color: var(--color-text-primary);
      padding: 1.125rem;
      animation: overlayFadeIn var(--duration-lg, 300ms) var(--ease-enter, ease-out) both;
    }

    @keyframes overlayFadeIn {
      from {
        opacity: 0;
        transform: scale(0.95) translateY(8px);
      }
      to {
        opacity: 1;
        transform: scale(1) translateY(0);
      }
    }

    .logo-canvas {
      width: 68px;
      height: 68px;
      flex-shrink: 0;
      border-radius: var(--radius-lg, 0.5rem);
    }

    .game-btn {
      min-height: 40px;
    }

    @media (prefers-reduced-motion: reduce) {
      .stage-overlay,
      .overlay-card {
        animation: none;
        transition: none;
      }
    }

    @media (forced-colors: active) {
      .stage-overlay,
      .overlay-card {
        background-color: Canvas;
        color: CanvasText;
        border: 2px solid ButtonBorder;
      }

      .logo-canvas {
        forced-color-adjust: none;
      }

      .game-btn {
        forced-color-adjust: none;
        background-color: ButtonFace;
        color: ButtonText;
        border: 2px solid ButtonBorder;
      }

      .game-btn:hover {
        background-color: Highlight;
        color: HighlightText;
        border-color: Highlight;
      }

      .game-btn:focus-visible {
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

  firstUpdated() {
    if (!isServer && this.hud?.state === 'start') {
      this._drawLogoBadge();
    }
  }

  updated(changed) {
    super.updated(changed);
    if (!isServer && this.hud?.state === 'start') {
      this._drawLogoBadge();
    }
  }

  _drawLogoBadge() {
    const canvas = this._logoCanvas;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#ea580c');
    bg.addColorStop(1, '#dc2626');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);

    ctx.save();
    ctx.translate(w / 2, h / 2 + 2);
    ctx.rotate(-0.45);

    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(3, 5, 22, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.ellipse(0, 0, 15, 21, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = '#16a34a';
    ctx.fillRect(-11, -10, 14, 20);

    ctx.fillStyle = '#e2a885';
    ctx.fillRect(6, 9, 13, 6);
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(19, 9);
    ctx.lineTo(35, 12);
    ctx.lineTo(19, 15);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.arc(2, 0, 11, 0, Math.PI * 2);
    ctx.fillStyle = '#3b2416';
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();
  }

  _emit(name, detail = null) {
    this.dispatchEvent(
      new CustomEvent(name, {detail, bubbles: true, composed: true})
    );
  }

  _onSelectMission = e => {
    const btn = e.currentTarget;
    const idx = Number.parseInt(btn?.dataset?.level || '0', 10);
    const unlocked = this.hud?.unlockedLevel ?? 1;
    if (idx + 1 <= unlocked) {
      this._selectedMission = idx;
    }
  };

  _onStart = () =>
    this._emit('hunter-assassin:start', {startLevel: this._selectedMission});
  _onPlayAgain = () => this._emit('hunter-assassin:start', {startLevel: 0});
  _onResume = () => this._emit('hunter-assassin:resume');
  _onRestart = () => this._emit('hunter-assassin:restart');
  _onNextLevel = () => this._emit('hunter-assassin:next-level');
  _onMainMenu = () => this._emit('hunter-assassin:main-menu');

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

  _getLevelSubtitle(num) {
    switch (num) {
      case 1:
        return i18n.getMessage(
          'Infiltrate the cargo warehouse and eliminate all 4 guards silently.'
        );
      case 2:
        return i18n.getMessage(
          'Breach the fortified tarmac and neutralize 5 patrolling soldiers.'
        );
      case 3:
        return i18n.getMessage(
          'Outmaneuver 7 armored guards through heavy factory corridors.'
        );
      case 4:
        return i18n.getMessage(
          'Strike under moonlight and clear all 9 elite compound guards.'
        );
      default:
        return i18n.getMessage(
          'Infiltrate the cargo warehouse and eliminate all 4 guards silently.'
        );
    }
  }

  _getRankLabel(score) {
    if (score >= 2500) return 'S';
    if (score >= 1700) return 'A';
    if (score >= 1000) return 'B';
    return 'C';
  }

  _formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  render() {
    if (!this.hud || this.hud.state === 'playing') return nothing;

    const {
      state,
      levelNumber,
      totalLevels,
      unlockedLevel = 1,
      displayScore,
      levelScoreEarned,
      bestScore,
      diamondsCollected,
      levelDiamondsCollected,
      levelTime,
      totalTime,
      totalTakedowns,
      totalAlerts,
      levelTakedowns,
      levelAlerts
    } = this.hud;

    if (state === 'start') {
      const selectedIdx =
        this._selectedMission + 1 <= unlockedLevel ? this._selectedMission : 0;

      return html`
        <div
          class="stage-overlay"
          role="region"
          aria-label=${i18n.getMessage('Hunter Assassin Start Menu')}
        >
          <div class="overlay-card shadow-xl">
            <div class="mb-3 flex items-center gap-3">
              <canvas
                id="logo-canvas"
                class="logo-canvas"
                width="92"
                height="92"
                aria-hidden="true"
              ></canvas>
              <div class="min-w-0 flex-1">
                <span class="aiux-badge aiux-badge-primary aiux-badge-sm mb-1">
                  ${i18n.getMessage('Tactical Stealth Action')}
                </span>
                <h2 class="text-xl font-extrabold tracking-tight text-text-primary sm:text-2xl">
                  ${i18n.getMessage('HUNTER ASSASSIN')}
                </h2>
                <p class="font-mono text-xs text-text-secondary">
                  ${i18n.getMessage('Best Score: {0} • Unlocked: {1}/{2}', [
                    String(bestScore),
                    String(unlockedLevel),
                    String(totalLevels)
                  ])}
                </p>
              </div>
            </div>

            <div class="mb-3">
              <div class="mb-1.5 text-xs font-semibold text-text-secondary">
                ${i18n.getMessage('Select Mission')}
              </div>
              <div class="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                ${LEVELS.map((lvl, idx) => {
                  const isUnlocked = idx + 1 <= unlockedLevel;
                  const isSelected = idx === selectedIdx;
                  return html`
                    <button
                      type="button"
                      class=${classMap({
                        'aiux-btn aiux-btn-xs justify-start gap-1 text-left': true,
                        'aiux-btn-primary': isSelected && isUnlocked,
                        'aiux-btn-outline': !isSelected && isUnlocked
                      })}
                      data-level=${idx}
                      aria-pressed=${isSelected ? 'true' : 'false'}
                      ?disabled=${!isUnlocked}
                      @click=${this._onSelectMission}
                    >
                      ${icon({
                        name: isUnlocked ? 'bullseye-arrow' : 'lock',
                        size: 'xs'
                      })}
                      <span class="truncate">
                        ${this._getLevelName(lvl.id)}
                      </span>
                    </button>
                  `;
                })}
              </div>
            </div>

            <ul class="mb-3 space-y-1 rounded border border-base-300 bg-base-200 p-2.5 text-xs text-text-secondary">
              <li>
                <strong class="text-text-primary">${i18n.getMessage('Move')}:</strong>
                ${i18n.getMessage('Click floor, WASD / Arrows, or Joystick')}
              </li>
              <li>
                <strong class="text-text-primary">${i18n.getMessage('Eliminate')}:</strong>
                ${i18n.getMessage('Sneak behind guards & press Space, E, or Strike')}
              </li>
              <li>
                <strong class="text-text-primary">${i18n.getMessage('Rewards')}:</strong>
                ${i18n.getMessage('Chain stealth kills for x2–x4 combos + Diamonds')}
              </li>
            </ul>

            <button
              type="button"
              class="game-btn aiux-btn aiux-btn-primary aiux-btn-lg w-full gap-2"
              @click=${this._onStart}
            >
              ${icon({name: 'circle-play', size: 'sm'})}
              <span>
                ${i18n.getMessage('Start Mission {0}: {1}', [
                  String(selectedIdx + 1),
                  this._getLevelName(selectedIdx + 1)
                ])}
              </span>
            </button>
          </div>
        </div>
      `;
    }

    if (state === 'paused') {
      return html`
        <div
          class="stage-overlay"
          role="region"
          aria-label=${i18n.getMessage('Game Paused')}
        >
          <div class="overlay-card text-center shadow-xl">
            <h2 class="mb-1 text-xl font-bold text-text-primary">
              ${i18n.getMessage('MISSION PAUSED')}
            </h2>
            <p class="mb-4 text-sm text-text-secondary">
              ${this._getLevelName(levelNumber)}
            </p>
            <div class="flex flex-col gap-2">
              <button
                type="button"
                class="game-btn aiux-btn aiux-btn-primary w-full gap-2"
                @click=${this._onResume}
              >
                ${icon({name: 'circle-play', size: 'sm'})}
                <span>${i18n.getMessage('Resume Mission')}</span>
              </button>
              <button
                type="button"
                class="game-btn aiux-btn aiux-btn-outline w-full gap-2"
                @click=${this._onRestart}
              >
                ${icon({name: 'arrow-clockwise', size: 'sm'})}
                <span>${i18n.getMessage('Restart Mission')}</span>
              </button>
              <button
                type="button"
                class="game-btn aiux-btn aiux-btn-ghost w-full"
                @click=${this._onMainMenu}
              >
                ${i18n.getMessage('Main Menu')}
              </button>
            </div>
          </div>
        </div>
      `;
    }

    if (state === 'levelComplete') {
      const timeBonus = this.levelBonus?.timeBonus || 0;
      const ghostBonus = levelAlerts === 0 ? this.levelBonus?.ghostBonus || 0 : 0;

      return html`
        <div
          class="stage-overlay"
          role="region"
          aria-label=${i18n.getMessage('Mission Completed')}
        >
          <div class="overlay-card shadow-xl">
            <span class="aiux-badge aiux-badge-success aiux-badge-sm mb-2">
              ${i18n.getMessage('Mission {0} of {1} Cleared', [
                String(levelNumber),
                String(totalLevels)
              ])}
            </span>
            <h2 class="mb-1 text-2xl font-extrabold tracking-tight text-text-primary">
              ${i18n.getMessage('MISSION COMPLETED!')}
            </h2>
            <p class="mb-3 text-xs text-text-secondary">
              ${this._getLevelName(levelNumber)} — ${this._getLevelSubtitle(levelNumber)}
            </p>
            <div class="mb-4 grid grid-cols-2 gap-2 text-xs text-text-primary">
              <div class="rounded border border-base-300 bg-base-200 p-2.5">
                <div class="text-text-secondary">${i18n.getMessage('Score Earned')}</div>
                <div class="font-mono text-lg font-bold text-primary">
                  +${levelScoreEarned}
                </div>
                <div class="font-mono text-[11px] text-text-tertiary">
                  ${i18n.getMessage('Total: {0}', [String(displayScore)])}
                </div>
              </div>
              <div class="rounded border border-base-300 bg-base-200 p-2.5">
                <div class="text-text-secondary">${i18n.getMessage('Diamonds')}</div>
                <div class="font-mono text-lg font-bold text-info">
                  +${levelDiamondsCollected}
                </div>
                <div class="font-mono text-[11px] text-text-tertiary">
                  ${i18n.getMessage('Total: {0}', [String(diamondsCollected)])}
                </div>
              </div>
              <div class="rounded border border-base-300 bg-base-200 p-2">
                <div class="text-text-secondary">${i18n.getMessage('Time Taken')}</div>
                <div class="font-mono text-base font-bold">
                  ${this._formatTime(levelTime)}
                </div>
              </div>
              <div class="rounded border border-base-300 bg-base-200 p-2">
                <div class="text-text-secondary">${i18n.getMessage('Eliminations / Bonus')}</div>
                <div class="font-mono text-base font-bold">
                  ${levelTakedowns} (+${timeBonus + ghostBonus})
                </div>
              </div>
            </div>
            <div class="flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                class="game-btn aiux-btn aiux-btn-primary aiux-btn-lg flex-1 gap-2"
                @click=${this._onNextLevel}
              >
                ${icon({name: 'circle-play', size: 'sm'})}
                <span>${i18n.getMessage('Next Mission')}</span>
              </button>
              <button
                type="button"
                class="game-btn aiux-btn aiux-btn-outline aiux-btn-lg"
                @click=${this._onRestart}
              >
                ${i18n.getMessage('Replay')}
              </button>
            </div>
          </div>
        </div>
      `;
    }

    if (state === 'victory') {
      const rank = this._getRankLabel(displayScore);
      return html`
        <div
          class="stage-overlay"
          role="region"
          aria-label=${i18n.getMessage('Campaign Completed')}
        >
          <div class="overlay-card text-center shadow-xl">
            <span class="aiux-badge aiux-badge-success aiux-badge-sm mb-2">
              ${i18n.getMessage('Master Hunter Assassin')}
            </span>
            <h2 class="mb-1 text-2xl font-extrabold tracking-tight text-text-primary">
              ${i18n.getMessage('CAMPAIGN COMPLETED')}
            </h2>
            <p class="mb-3 text-sm text-text-secondary">
              ${i18n.getMessage(
                'All {0} missions cleared in {1}.',
                [String(totalLevels), this._formatTime(totalTime)]
              )}
            </p>
            <div class="mb-3 grid grid-cols-3 gap-2 text-xs text-text-primary">
              <div class="rounded border border-base-300 bg-base-200 p-2.5">
                <div class="text-text-secondary">${i18n.getMessage('Total Score')}</div>
                <div class="font-mono text-lg font-bold text-primary">${displayScore}</div>
              </div>
              <div class="rounded border border-base-300 bg-base-200 p-2.5">
                <div class="text-text-secondary">${i18n.getMessage('Diamonds')}</div>
                <div class="font-mono text-lg font-bold text-info">${diamondsCollected}</div>
              </div>
              <div class="rounded border border-base-300 bg-base-200 p-2.5">
                <div class="text-text-secondary">${i18n.getMessage('Rank')}</div>
                <div class="font-mono text-lg font-bold">${rank}</div>
              </div>
            </div>
            <p class="mb-4 text-xs text-text-secondary">
              ${i18n.getMessage('Eliminations: {0} | Alerts: {1} | Best: {2}', [
                String(totalTakedowns),
                String(totalAlerts),
                String(bestScore)
              ])}
            </p>
            <div class="flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                class="game-btn aiux-btn aiux-btn-primary aiux-btn-lg flex-1 gap-2"
                @click=${this._onPlayAgain}
              >
                ${icon({name: 'arrow-clockwise', size: 'sm'})}
                <span>${i18n.getMessage('Play Again')}</span>
              </button>
              <button
                type="button"
                class="game-btn aiux-btn aiux-btn-outline aiux-btn-lg flex-1"
                @click=${this._onMainMenu}
              >
                ${i18n.getMessage('Main Menu')}
              </button>
            </div>
          </div>
        </div>
      `;
    }

    return html`
      <div
        class="stage-overlay"
        role="region"
        aria-label=${i18n.getMessage('Game Over')}
      >
        <div class="overlay-card text-center shadow-xl">
          <span class="aiux-badge aiux-badge-error aiux-badge-sm mb-2">
            ${i18n.getMessage('Game Over • Lives Depleted')}
          </span>
          <h2 class="mb-1 text-2xl font-extrabold tracking-tight text-error">
            ${i18n.getMessage('MISSION FAILED')}
          </h2>
          <p class="mb-3 text-sm text-text-secondary">
            ${i18n.getMessage('Mission {0}/{1}: {2}', [
              String(levelNumber),
              String(totalLevels),
              this._getLevelName(levelNumber)
            ])}
          </p>
          <div class="mb-4 grid grid-cols-3 gap-2 text-xs text-text-primary">
            <div class="rounded border border-base-300 bg-base-200 p-2.5">
              <div class="text-text-secondary">${i18n.getMessage('Final Score')}</div>
              <div class="font-mono text-lg font-bold">${displayScore}</div>
            </div>
            <div class="rounded border border-base-300 bg-base-200 p-2.5">
              <div class="text-text-secondary">${i18n.getMessage('Diamonds')}</div>
              <div class="font-mono text-lg font-bold text-info">${diamondsCollected}</div>
            </div>
            <div class="rounded border border-base-300 bg-base-200 p-2.5">
              <div class="text-text-secondary">${i18n.getMessage('Best Score')}</div>
              <div class="font-mono text-lg font-bold text-primary">${bestScore}</div>
            </div>
          </div>
          <div class="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              class="game-btn aiux-btn aiux-btn-primary aiux-btn-lg flex-1 gap-2"
              @click=${this._onRestart}
            >
              ${icon({name: 'arrow-clockwise', size: 'sm'})}
              <span>${i18n.getMessage('Restart Mission')}</span>
            </button>
            <button
              type="button"
              class="game-btn aiux-btn aiux-btn-outline aiux-btn-lg flex-1"
              @click=${this._onMainMenu}
            >
              ${i18n.getMessage('Main Menu')}
            </button>
          </div>
        </div>
      </div>
    `;
  }
}
