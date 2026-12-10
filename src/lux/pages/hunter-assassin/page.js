import {html, css} from 'lit';
import {customElement} from 'lit/decorators.js';
import {AIUXElement, decorators} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {setDocumentTitle} from '../../utils/document-title.js';
import './components/hunter-assassin-game.js';

const {global, title} = decorators;

@customElement('x-1956908-campusde-hunter-assassin-page')
@global(false)
@title('Hunter Assassin')
export default class HunterAssassinPage extends AIUXElement {
  static styles = css`
    :host {
      display: block;
      min-height: 100%;
      container-type: inline-size;
    }
  `;

  firstUpdated() {
    setDocumentTitle(i18n.getMessage('Hunter Assassin'));
  }

  render() {
    return html`
      <div class="mx-auto max-w-5xl px-3 py-2 sm:px-5 sm:py-3">
        <header class="mb-2 flex flex-wrap items-baseline justify-between gap-2">
          <div class="flex flex-wrap items-baseline gap-2">
            <h1 class="max-w-full break-words text-xl font-bold text-text-primary sm:text-2xl">
              ${i18n.getMessage('Hunter Assassin')}
            </h1>
            <span class="font-mono text-xs uppercase tracking-wide text-primary">
              ${i18n.getMessage('CampusDemo Tactical Stealth')}
            </span>
          </div>
          <p class="max-w-full break-words text-xs text-text-secondary">
            ${i18n.getMessage(
              'Eliminate guards from behind, collect diamonds, and unlock all 4 missions.'
            )}
          </p>
        </header>

        <hunter-assassin-game></hunter-assassin-game>
      </div>
    `;
  }
}
