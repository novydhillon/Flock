// The pause menu body: a prominent Resume button, a row of icon tiles (kennel, meadows, restart, home, sound) and
// the whole-game reset as a small labelled button in a separated footer, so it is never next to a frequently used tile. It
// builds markup only; main.js wires the buttons, which keep the ids the controller and the viewport check use.
// The landing screen's variant has no meadow to restart or leave, so it shows fewer tiles.

import { iconMarkup, setIcon } from './icons.js';
import { balanceLabel, formatBones } from './modal-shell.js';

// "Sound on" and its icon change together; the tooltip is the same for both states so an open one never goes stale.
const soundLabel = (music) => `Sound ${music ? 'on' : 'off'}`;
const SOUND_TOOLTIP = 'Turn sound on or off';

function tile({ id, icon, label, tooltip, ariaLabel, pressed, badge = '' }) {
  const state = pressed === undefined ? '' : ` aria-pressed="${pressed}"`;
  const name = ariaLabel ? ` aria-label="${ariaLabel}"` : '';
  return `<button type="button" class="icon-tile" id="${id}"${name}${state} data-tooltip="${tooltip}"><span class="icon-tile-icon" data-icon="${icon}" aria-hidden="true">${iconMarkup(icon)}</span><span class="icon-tile-label">${label}</span>${badge}</button>`;
}

/** The kennel's bone count as a badge on its tile. The pause header carries no balance, so it shows once. */
const kennelBadge = (points) =>
  `<span class="balance-pill icon-tile-badge" aria-hidden="true"><span class="currency-bone"></span><span class="balance-amount">${formatBones(points)}</span></span>`;

/**
 * `variant` is `'game'` (paused in a meadow: restart and home apply) or `'landing'` (the landing screen's Pause).
 */
export function pauseMenuMarkup({ variant, points, music }) {
  const game = variant === 'game';
  const resumeTooltip = game ? 'Keep herding' : 'Back to the meadow';
  const tiles = [
    tile({
      id: 'kennel-menu',
      icon: 'kennel',
      label: 'Kennel',
      tooltip: 'Visit the kennel',
      ariaLabel: `Kennel, ${balanceLabel(points)}`,
      badge: kennelBadge(points),
    }),
    tile({ id: 'choose-meadow-menu', icon: 'flock', label: 'Meadows', tooltip: 'Choose a meadow' }),
    game ? tile({ id: 'restart', icon: 'restart', label: 'Restart', tooltip: 'Restart this meadow' }) : '',
    game ? tile({ id: 'quit', icon: 'home', label: 'Home', tooltip: 'Quit to the landing page' }) : '',
    tile({
      id: 'menu-sound',
      icon: music ? 'sound-on' : 'sound-off',
      label: soundLabel(music),
      tooltip: SOUND_TOOLTIP,
      pressed: music,
    }),
  ].join('');
  return `<div class="pause-menu"><button type="button" class="primary pause-resume" id="resume" data-tooltip="${resumeTooltip}"><span class="pause-resume-icon" aria-hidden="true">${iconMarkup('play')}</span>Resume</button><div class="pause-tiles">${tiles}</div><div class="pause-footer"><button type="button" class="pause-reset" id="restart-game-menu" data-tooltip="Start over and erase all progress"><span class="pause-reset-icon" aria-hidden="true">${iconMarkup('trash')}</span>Reset game</button></div></div>`;
}

/** Brings the sound tile in step with the setting in place, so toggling never rebuilds the dialog or moves focus. */
export function syncPauseSound(button, music) {
  setIcon(button.querySelector('.icon-tile-icon'), music ? 'sound-on' : 'sound-off');
  button.querySelector('.icon-tile-label').textContent = soundLabel(music);
  button.setAttribute('aria-pressed', String(music));
}
