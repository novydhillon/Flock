// The pause menu body: a prominent Resume button and a row of four icon tiles (kennel, restart, home, sound). It
// builds markup only; main.js wires the buttons, which keep the ids the controller and the viewport check use.
// It only opens during play: the landing screen has its own Kennel, Meadows and sound buttons and no Pause.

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

export function pauseMenuMarkup({ points, music }) {
  const tiles = [
    tile({
      id: 'kennel-menu',
      icon: 'kennel',
      label: 'Kennel',
      tooltip: 'Visit the kennel',
      ariaLabel: `Kennel, ${balanceLabel(points)}`,
      badge: kennelBadge(points),
    }),
    tile({ id: 'restart', icon: 'restart', label: 'Restart', tooltip: 'Restart this meadow' }),
    tile({ id: 'quit', icon: 'home', label: 'Home', tooltip: 'Quit to the landing page' }),
    tile({
      id: 'menu-sound',
      icon: music ? 'sound-on' : 'sound-off',
      label: soundLabel(music),
      tooltip: SOUND_TOOLTIP,
      pressed: music,
    }),
  ].join('');
  return `<div class="pause-menu"><button type="button" class="primary pause-resume" id="resume" data-tooltip="Keep herding"><span class="pause-resume-icon" aria-hidden="true">${iconMarkup('play')}</span>Resume</button><div class="pause-tiles">${tiles}</div></div>`;
}

/** Brings the sound tile in step with the setting in place, so toggling never rebuilds the dialog or moves focus. */
export function syncPauseSound(button, music) {
  setIcon(button.querySelector('.icon-tile-icon'), music ? 'sound-on' : 'sound-off');
  button.querySelector('.icon-tile-label').textContent = soundLabel(music);
  button.setAttribute('aria-pressed', String(music));
}
