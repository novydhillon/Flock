import { showErrorDialog } from '../ui/error-dialog.js';
import { graphicsUnavailable, requireGraphics } from '../ui/loading.js';
import { CONFIG_CONTRACTS } from '../config/contracts.js';
import settings from '../config/controls.json' with { type: 'json' };
import presentationSettings from '../config/presentation.json' with { type: 'json' };
import { resolveConfig } from '../config/resolve.js';
const CONTROLS = resolveConfig(settings, 'controls', CONFIG_CONTRACTS.controls);
const PRESENTATION = resolveConfig(presentationSettings, 'presentation', CONFIG_CONTRACTS.presentation);

import '../ui/tokens.css';
import '../ui/style.css';
import '../ui/landing-ui.css';
import '../ui/kennel-ui.css';
import '../ui/dog-preview.css';
import '../ui/scroll-strip.css';
import '../ui/meadow-party.css';
import '../ui/meadow-select.css';
import '../ui/tooltip.css';
import '../ui/modal-shell.css';
import '../ui/pause-menu.css';
import '../ui/results.css';
import '../ui/tips.css';
import { hydrateIcons, setIcon, weatherFace } from '../ui/icons.js';
import { mountTooltips } from '../ui/tooltip.js';
import { createModalAccessibility, PAGE_BACKGROUND } from '../ui/modal-accessibility.js';
import {
  balanceLabel,
  boneCount,
  createBackdropDismiss,
  formatBones,
  modalMarkup,
  setModalBalance,
} from '../ui/modal-shell.js';
import { pauseMenuMarkup, syncPauseSound } from '../ui/pause-menu.js';
import { mountMeadowParty } from '../ui/meadow-party.js';
import { prepareMeadowLineup } from '../progression/meadow-lineup.js';
import { mechanicsToTeach, scanNextMeadow } from '../progression/mechanics.js';
import { createTipGuide, cuesFor } from '../ui/tip-guide.js';
import { controlsCardMarkup, cueContent, initialInputKind, inputKindOf } from '../ui/tips.js';
import { mountKennel } from '../ui/kennel-ui.js';
import { newlyAffordable, resultsMarkup, resultsTitle, stillAffordable } from '../ui/results.js';
import { continuation, createShowcase, stepShowcase } from '../ui/landing-ui.js';
import { meadowSelectMarkup, mountMeadowSelect } from '../ui/meadow-select.js';
import '@fontsource/outfit/latin-600.css';
import '@fontsource/outfit/latin-700.css';
import '@fontsource/outfit/latin-900.css';
import '@fontsource/dm-sans/latin-400.css';
import '@fontsource/dm-sans/latin-600.css';
import '@fontsource/dm-sans/latin-700.css';
import { MeadowRenderer } from '../rendering/render.js';
import { weatherForLevel } from '../rendering/weather/weather.js';
import { createGameRenderer } from '../rendering/game-renderer.js';
import { mountDogPreview } from '../rendering/dog-preview.js';
import { loadDogModels } from '../rendering/border-collie.js';
import { FarmAudio } from '../audio/audio.js';
import { createLevel, stepSimulation, stepSavedRoaming } from '../simulation/simulation.js';
import { maximumLevelReward, savedFromDeliveryScore } from '../simulation/delivery.js';
import { defaultProfile, loadProfile, saveProfile, applyLevelReward } from '../progression/profile.js';
import { canOccupy, defaultLevelSeed, levelAnimalCount } from '../world/world.js';
import { createBarkState, stepBark, triggerBark, BARK_COOLDOWN } from '../simulation/bark.js';

const $ = (id) => document.getElementById(id);
hydrateIcons(document);
const tooltips = mountTooltips(document, window);
const modalAccess = createModalAccessibility({
  document,
  window,
  modal: $('modal'),
  card: $('modal-card'),
  background: PAGE_BACKGROUND,
});
const backdrop = createBackdropDismiss($('modal'));
let renderer,
  level,
  dog,
  profile = loadProfile(),
  mode = 'intro',
  previousMode = 'playing',
  inMeadow = false,
  last = performance.now(),
  elapsed = 0,
  barkState = createBarkState(),
  lastTouchBark = -Infinity,
  tipGuide = null,
  controlsCardOpen = false,
  swallowGesture = false,
  toastTimer,
  deliveryPop,
  lastSavedCount = 0,
  modalFocus = null;
let disposeModalContent;
const audio = new FarmAudio(),
  input = { x: 0, z: 0 },
  keys = new Set();
// A mouse can hover and Space is a key, so only then does the Woof tooltip name the shortcut.
const hoverInput = window.matchMedia('(hover: hover) and (pointer: fine)');
// Tips name the input in use: it starts from what the device has and follows the last real play input.
let inputKind = initialInputKind(hoverInput.matches);
const syncBarkTooltip = () => $('bark').setAttribute('data-tooltip', hoverInput.matches ? 'Woof (Space)' : 'Woof');
syncBarkTooltip();
hoverInput.addEventListener('change', syncBarkTooltip);
let pageFocused = true,
  pageWasHidden = document.hidden;
audio.setMuted(!profile.music);
audio.setGameplayPaused(true);
let graphicsFailed = false;
let preparedPartyPreview;
function handleGraphicsLoss() {
  preparedPartyPreview?.dispose();
  preparedPartyPreview = null;
  if (graphicsFailed) return;
  graphicsFailed = true;
  closeModal(false);
  mode = 'error';
  resetInput();
  audio.setGameplayPaused(true);
  audio.pause({ stopEffects: true });
  for (const id of ['controls', 'tip', 'toggle-tip']) visible(id, false);
  // No cue or card may outlive the meadow, and nothing may be scanned for a game that cannot continue.
  tipGuide = null;
  setControlsCard(false);
  showErrorDialog();
}
function activateMusic(gesture = false) {
  return !graphicsFailed && profile.music && !document.hidden && pageFocused
    ? audio.start({ gesture })
    : Promise.resolve(false);
}
function activateFromGesture(event) {
  if (document.hidden) return;
  pageFocused = true;
  if (!event.target?.closest?.('#sound, #menu-sound')) void activateMusic(true);
}
const visible = (id, show) => $(id).classList.toggle('hidden', !show);
let qaSession = false,
  campaignProfile = null;
const persist = () => {
  if (qaSession) return;
  if (!saveProfile(profile))
    toast('Session save only', 'alert', 'Progress is kept for this session; browser storage is unavailable.');
};
function toast(message, icon = 'paw', explanation = '') {
  $('toast-label').textContent = message;
  $('toast-detail').textContent = explanation;
  setIcon($('toast-icon'), icon);
  visible('toast', true);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => visible('toast', false), CONTROLS.feedback.toastMs);
}
function updateWallet() {
  // Only the label and badge change; the Play button's icon is never rewritten.
  const next = continuation(profile);
  $('play').setAttribute('data-tooltip', next.label);
  $('play-badge').textContent = next.badge;
  visible('play-badge', Boolean(next.badge));
  $('points').textContent = formatBones(profile.points);
  $('wallet').setAttribute('aria-label', balanceLabel(profile.points, 'Visit the kennel'));
  $('wallet').setAttribute('data-tooltip', `Dog kennel · ${boneCount(profile.points)}`);
  setIcon($('sound'), profile.music ? 'sound-on' : 'sound-off');
  $('sound').setAttribute('aria-pressed', String(profile.music));
  if ($('menu-sound')) syncPauseSound($('menu-sound'), profile.music);
}
async function toggleSound() {
  profile.music = !profile.music;
  audio.setMuted(!profile.music);
  persist();
  updateWallet();
  if (profile.music) await activateMusic(true);
}
let barkWasCooling = false,
  barkReadyUntil = 0;
function updateBark() {
  const cooldown = barkState.remaining > 0;
  if (barkWasCooling && !cooldown && mode === 'playing' && !document.hidden && pageFocused) {
    barkReadyUntil = elapsed + 0.8;
    if ($('bark-ready')) $('bark-ready').textContent = 'Woof ready';
  }
  barkWasCooling = cooldown;
  $('bark').classList.toggle(
    'ready-accent',
    !cooldown && elapsed < barkReadyUntil && mode === 'playing' && !document.hidden && pageFocused,
  );
  if (cooldown && $('bark-ready')) $('bark-ready').textContent = '';
  $('bark').classList.toggle('cooldown', cooldown);
  $('bark').disabled = cooldown;
  $('bark').style.setProperty(
    '--bark-progress',
    String(Math.max(0, Math.min(1, 1 - barkState.remaining / BARK_COOLDOWN))),
  );
  $('bark').setAttribute(
    'aria-label',
    cooldown ? 'Woof recharging' : `Woof · ${barkState.charges} ${barkState.charges === 1 ? 'bark' : 'barks'} ready`,
  );
  $('bark').dataset.charges = String(barkState.charges);
  $('bark').dataset.capacity = String(barkState.capacity);
}
// A short bounce confirms each bark, whatever started it. Reading offsetWidth restarts the animation on a quick repeat.
function bounceBark() {
  $('bark').classList.toggle('bounce', false);
  void $('bark').offsetWidth;
  $('bark').classList.toggle('bounce', true);
}
$('bark').addEventListener('animationend', () => $('bark').classList.toggle('bounce', false));
function updateCountdown(started = false, remaining = 0) {
  visible('countdown', started);
  $('countdown-text').textContent = started ? `${Math.ceil(remaining)}s` : '';
  $('countdown').setAttribute(
    'aria-label',
    started ? `${Math.ceil(remaining)} seconds remaining to deliver the flock` : 'Delivery countdown has not started',
  );
  $('countdown').classList.toggle('running', started);
  $('countdown').classList.toggle('urgent', started && remaining <= CONTROLS.feedback.urgentCountdownSeconds);
}
// The thumb is placed as a fraction of the control's drag range (0 to 1 each way). The stylesheet turns that into
// pixels inside whatever size the ring has, so a smaller ring changes how far the thumb is drawn and never the speed.
function moveStick(x, z) {
  $('stick').style.setProperty('--stick-x', String(x));
  $('stick').style.setProperty('--stick-z', String(z));
}
function resetInput() {
  input.x = input.z = 0;
  const capture = pointer;
  pointer = null;
  if (capture !== null) releaseMovementCapture(capture);
  pointerSurface = null;
  keys.clear();
  lastTap = -Infinity;
  lastTapPosition = null;
  moveStick(0, 0);
  $('joystick').classList.toggle('active', false);
  $('joystick').style.left = '';
  $('joystick').style.top = '';
  barkReadyUntil = 0;
  $('bark').classList.toggle('ready-accent', false);
  $('bark').classList.toggle('bounce', false);
  if ($('bark-ready')) $('bark-ready').textContent = '';
}
function updateLevelIntroduction() {
  const progress = Math.max(0, Math.min(1, elapsed / PRESENTATION.introduction.durationSeconds));
  const opacity = Math.max(
    0,
    Math.min(
      1,
      elapsed / PRESENTATION.introduction.fadeInSeconds,
      (PRESENTATION.introduction.durationSeconds - elapsed) / PRESENTATION.introduction.fadeOutSeconds,
    ),
  );
  $('level-introduction').style.opacity = String(opacity);
  $('level-introduction').style.setProperty(
    '--level-scale',
    String(PRESENTATION.introduction.initialScale + PRESENTATION.introduction.scaleGrowth * (1 - (1 - progress) ** 2)),
  );
  visible('level-introduction', mode === 'playing' && elapsed < PRESENTATION.introduction.durationSeconds);
}
async function begin(index = profile.highestLevel, { draft, isCurrent = () => true, afterStart } = {}) {
  index = Math.max(0, Math.min(99, Math.floor(Number(index) || 0)));
  const nextLevel = createLevel(index);
  const nextDog = {
    ...nextLevel.dog,
    heading:
      nextLevel.dog.heading ?? Math.atan2(nextLevel.spawn.x - nextLevel.dog.x, nextLevel.spawn.z - nextLevel.dog.z),
  };
  prepareMeadowLineup(nextLevel, nextDog, draft ?? profile);
  const pending = loadDogModels([nextDog, ...nextLevel.helpers]);
  if (pending) await pending;
  if (graphicsFailed || !isCurrent()) return;
  if (draft) saveKennel(draft);
  closeModal(false);
  level = nextLevel;
  dog = nextDog;
  elapsed = 0;
  lastReward = 0;
  barkState = createBarkState(dog.trainingEffects.barkCharges);
  barkWasCooling = false;
  lastTouchBark = -Infinity;
  audio.resetLivestock?.(level);
  resetInput();
  renderer.setLevel(level);
  inMeadow = true;
  mode = 'playing';
  document.body.classList.toggle('in-game', true);
  updateBark(performance.now());
  visible('intro', false);
  for (const id of ['mission', 'controls', 'map-box']) visible(id, true);
  $('level-number').textContent = `Level ${index + 1}`;
  updateLevelIntroduction();
  $('mission').setAttribute('aria-label', `Level ${index + 1} · Livestock delivery status`);
  $('total').textContent = level.animals.length;
  deliveryPop?.cancel();
  deliveryPop = null;
  lastSavedCount = 0;
  $('saved').textContent = 0;
  updateCountdown();
  startTips();
  audio.setGameplayPaused(false);
  audio.setMuted(!profile.music);
  afterStart?.();
  await activateMusic();
  updateWallet();
}
// Tips. A cue (one icon and a few words) teaches a mechanic where it first appears, and the Help button opens the
// controls card at any time. The card does not pause play: it is a small panel in the top slot, clear of the thumb
// areas and the centre lane, so a player can keep herding with it open. A tap elsewhere, Escape, Help or a tap on
// the card closes it. That closing press never steers or barks, but Pause and Help still do their own job.
function showCue() {
  const cue = controlsCardOpen ? null : tipGuide?.current();
  visible('tip', Boolean(cue));
  if (!cue) return;
  const { icon, text } = cueContent(cue, inputKind, dog.name);
  setIcon($('tip-icon'), icon);
  $('tip-text').textContent = text;
}
function setControlsCard(open) {
  controlsCardOpen = open;
  $('toggle-tip').setAttribute('aria-expanded', String(open));
  $('toggle-tip').setAttribute('aria-label', open ? 'Hide controls' : 'Show controls');
  // Reveal the card before filling it, so a screen reader announces the new content.
  visible('controls-card', open);
  $('controls-card').innerHTML = open ? controlsCardMarkup(inputKind) : '';
  showCue();
}
function startTips() {
  tipGuide = createTipGuide(cuesFor(mechanicsToTeach(level, profile)), CONTROLS.tips.dwellSeconds);
  visible('toggle-tip', true);
  setControlsCard(false);
}
// A button pressed with a pointer keeps focus, and then Space would press it again instead of barking (Space on a
// focused button is left to the button). Hand focus to the meadow after a pointer press; a keyboard activation
// (`detail` 0) keeps focus where it is, so keyboard users do not lose their place.
function releasePointerFocus(event) {
  if (event?.detail > 0) tooltips.focusQuietly($('world'));
}
// Only input that plays the game counts, so a click on a menu never switches the cue from keys to touch.
function noteInput(event) {
  const kind = inputKindOf(event);
  if (!kind || kind === inputKind) return;
  inputKind = kind;
  if (controlsCardOpen) setControlsCard(true);
  else showCue();
}
function bark() {
  if (mode !== 'playing' || !triggerBark(barkState, dog.trainingEffects.barkCharges)) return;
  updateBark();
  bounceBark();
  audio.play('bark', dog.model);
  renderer.bark();
  if (navigator.vibrate) navigator.vibrate(CONTROLS.feedback.barkVibrationMs);
}
// `onClose` is what the header button, Escape and (with `backdropDismiss`) a tap on the backdrop all do, so the
// three can never disagree. A dialog that needs an explicit choice passes neither a close handler nor the backdrop.
function openModal(html, newMode = 'paused', { onClose, backdropDismiss = false } = {}) {
  tooltips.hide();
  clearModalContent();
  if (controlsCardOpen) setControlsCard(false);
  previousMode = mode === 'playing' ? 'playing' : mode === 'complete' ? 'complete' : 'intro';
  mode = newMode;
  updateLevelIntroduction();
  resetInput();
  audio.setGameplayPaused(true);
  if ($('modal').classList.contains('hidden')) modalFocus = document.activeElement;
  $('modal-card').innerHTML = html;
  if (onClose) $('close').onclick = onClose;
  backdrop.arm(backdropDismiss ? onClose : null);
  visible('modal', true);
  visible('controls', false);
  modalAccess.open();
  setTimeout(() => {
    const card = $('modal-card');
    if (!$('modal').classList.contains('hidden') && !card.contains(document.activeElement)) {
      tooltips.focusQuietly(modalAccess.focusable()[0] ?? card);
    }
  }, CONTROLS.feedback.modalFocusDelayMs);
}
function clearModalContent() {
  disposeModalContent?.();
  disposeModalContent = undefined;
}

function closeModal(resume = true) {
  tooltips.hide();
  clearModalContent();
  visible('modal', false);
  backdrop.disarm();
  // The page must be live again before focus returns to the control that opened the dialog.
  modalAccess.close();
  if (resume) {
    mode = previousMode;
    visible('controls', mode === 'playing');
    audio.setGameplayPaused(mode !== 'playing');
    void activateMusic();
    tooltips.focusQuietly(modalFocus);
  }
  updateLevelIntroduction();
  resetInput();
}
function kennelProfile(index) {
  // QA purchases follow the meadow under test, even after a backward jump.
  if (typeof __FLOCK_QA__ !== 'undefined' && __FLOCK_QA__ && qaSession)
    return { ...profile, highestLevel: index, completedLevels: [] };
  return profile;
}

function saveKennel(changed) {
  profile.kennel = changed.kennel;
  profile.points = changed.points;
  persist();
  updateWallet();
}

// `close` says where the header button leads: `back` (with a label) returns to the dialog that opened the picker.
function chooseParty(index, onCancel, close = { label: 'Cancel party selection' }) {
  const partyProfile = kennelProfile(index);
  openModal(
    modalMarkup({
      icon: 'flock',
      title: `Meadow ${index + 1} team`,
      balance: partyProfile.points,
      close,
      body: '<div id="party-content"></div>',
    }),
    'party',
    { onClose: onCancel, backdropDismiss: true },
  );
  const content = $('party-content');
  disposeModalContent = mountMeadowParty(content, {
    profile: partyProfile,
    mountPreview: (stage) => {
      if (!preparedPartyPreview) return mountDogPreview(stage);
      const prepared = preparedPartyPreview;
      preparedPartyPreview = null;
      const attached = prepared.preview.attach(stage);
      prepared.stage.remove();
      if (attached) return prepared.preview;
      prepared.dispose();
      return mountDogPreview(stage);
    },
    onBalance: (points) => setModalBalance($('modal-card'), points),
    onKennel: () => kennel({ party: { index, onCancel, close } }),
    onConfirm: (draft) =>
      begin(index, {
        draft,
        isCurrent: () => mode === 'party' && $('party-content') === content && !$('modal').classList.contains('hidden'),
        afterStart: () => $('world').focus(),
      }),
  });
}
function startFromLanding() {
  chooseParty(continuation(profile).index, () => {
    previousMode = 'intro';
    closeModal();
    tooltips.focusQuietly($('play'));
  });
}
function chooseMeadow() {
  const meadowFacts = (index) => {
    const total = levelAnimalCount(index);
    const weather = weatherForLevel({ index, seed: defaultLevelSeed(index) }).kind;
    const best = profile.bestEarnedBolts[index] || 0;
    const saved = best > 0 ? savedFromDeliveryScore(best, maximumLevelReward(index), total) : null;
    return { weather, saved, total };
  };
  const draw = (focusIndex = continuation(profile).index) => {
    openModal(
      modalMarkup({
        icon: 'meadow',
        title: 'Meadows',
        close: { label: 'Close meadow selector' },
        body: meadowSelectMarkup(profile, meadowFacts),
      }),
      'meadows',
      { onClose: () => closeModal(), backdropDismiss: true },
    );
    disposeModalContent = mountMeadowSelect($('modal-card'), {
      focusIndex,
      onPick: (index) => chooseParty(index, () => draw(index), { label: 'Back to meadows', back: true }),
    });
    const target = $('modal-card').querySelector(`[data-level="${focusIndex}"]`);
    if (target) tooltips.focusQuietly(target, { preventScroll: true });
  };
  draw();
}
function menu() {
  // Every dialog but the results screen has a header button that closes it or goes back; Escape does the same.
  if (['party', 'kennel', 'meadows', 'paused'].includes(mode)) {
    $('close').onclick();
    return;
  }
  if (mode === 'complete' || mode === 'intro') return;
  openModal(
    modalMarkup({
      icon: 'pause',
      title: 'Paws for a moment',
      close: { label: 'Close menu' },
      body: pauseMenuMarkup({ points: profile.points, music: profile.music }),
    }),
    'paused',
    { onClose: () => closeModal(), backdropDismiss: true },
  );
  $('resume').onclick = () => closeModal();
  $('menu-sound').onclick = toggleSound;
  $('kennel-menu').onclick = () => kennel();
  if ($('restart'))
    $('restart').onclick = () =>
      chooseParty(
        level.index,
        () => {
          mode = 'playing';
          menu();
          tooltips.focusQuietly($('restart'));
        },
        { label: 'Back to pause menu', back: true },
      );
  if ($('quit')) $('quit').onclick = quitToLanding;
}
function setupShowcase() {
  ({ level, dog } = createShowcase(profile));
  renderer.setLevel(level);
}
function quitToLanding() {
  if (qaSession && campaignProfile) {
    profile = campaignProfile;
    campaignProfile = null;
    qaSession = false;
  }
  showLanding();
}
function showLanding() {
  closeModal(false);
  inMeadow = false;
  mode = previousMode = 'intro';
  resetInput();
  barkState = createBarkState();
  lastTouchBark = -Infinity;
  audio.resetLivestock?.(null);
  elapsed = 0;
  $('countdown-text').textContent = '';
  tipGuide = null;
  setControlsCard(false);
  lastReward = 0;
  resultContext = { newlyAffordable: [], hadBest: false };
  audio.setGameplayPaused(true);
  setupShowcase();
  document.body.classList.toggle('in-game', false);
  for (const id of ['mission', 'controls', 'map-box', 'tip', 'toggle-tip', 'countdown', 'level-introduction'])
    visible(id, false);
  visible('intro', true);
  updateWallet();
  audio.setMuted(!profile.music);
  void activateMusic();
  tooltips.focusQuietly($('play'));
}
// `party` is the team picker whose Kennel shortcut opened this: coming back mounts it again from the saved
// profile, so the unfinished draft is discarded as closing discards it and the balance and dogs are the new ones.
function kennel({ party } = {}) {
  const origin = mode;
  const meadowMode = previousMode;
  const kennelWallet = kennelProfile(party ? party.index : level.index);
  // The header button goes back when another dialog opened the kennel, and closes it when the wallet did.
  const returnsTo = party ? 'Back to team' : { complete: 'Back to results', paused: 'Back to pause menu' }[origin];
  const back = () => {
    if (party) {
      chooseParty(party.index, party.onCancel, party.close);
      tooltips.focusQuietly($('party-kennel'));
      return;
    }
    if (origin === 'complete') {
      complete(false);
      tooltips.focusQuietly($('reward-kennel'));
      return;
    }
    if (origin === 'paused') {
      mode = meadowMode;
      menu();
      tooltips.focusQuietly($('kennel-menu'));
    } else {
      previousMode = origin;
      closeModal();
      tooltips.focusQuietly($('wallet'));
    }
  };
  openModal(
    modalMarkup({
      icon: 'kennel',
      title: 'Dog kennel',
      balance: kennelWallet.points,
      close: returnsTo ? { label: returnsTo, back: true } : { label: 'Close kennel' },
      body: '<div id="kennel-content"></div>',
    }),
    'kennel',
    { onClose: back, backdropDismiss: true },
  );
  disposeModalContent = mountKennel($('kennel-content'), {
    profile: kennelWallet,
    onChange: (changed) => {
      saveKennel(changed);
      setModalBalance($('modal-card'), changed.points);
    },
  });
}
let lastReward = 0;
// What this result changed, kept with it so returning from the kennel never recomputes it from a spent wallet: the
// kennel offers it made affordable, and whether the meadow already had a best before it.
let resultContext = { newlyAffordable: [], hadBest: false };
const walletSnapshot = (wallet) => JSON.parse(JSON.stringify(wallet));
function complete(award = true) {
  if (award) {
    const walletBefore = walletSnapshot(kennelProfile(level.index));
    const hadBest = (profile.bestEarnedBolts?.[level.index] || 0) > 0;
    lastReward = applyLevelReward(profile, level);
    resultContext = { newlyAffordable: newlyAffordable(walletBefore, kennelProfile(level.index)), hadBest };
    persist();
    updateWallet();
    audio.play('completed');
    renderer.celebrate(level.target.x, level.target.z);
  }
  mode = 'complete';
  const saved = level.result?.saved ?? level.animals.filter((a) => a.saved).length,
    total = level.animals.length;
  // No close button and no backdrop dismissal: the player picks what happens next.
  openModal(
    modalMarkup({
      icon: 'star',
      title: resultsTitle(saved, total),
      balance: profile.points,
      body: resultsMarkup({
        saved,
        total,
        seconds: elapsed,
        reward: lastReward,
        hadBest: resultContext.hadBest,
        hasNext: level.index < 99,
        bones: profile.points,
        kennelDot: stillAffordable(resultContext.newlyAffordable, kennelProfile(level.index)),
      }),
    }),
    'complete',
  );
  const selectParty = (index, trigger) =>
    chooseParty(
      index,
      () => {
        complete(false);
        tooltips.focusQuietly($(trigger));
      },
      { label: 'Back to results', back: true },
    );
  // The lead button is Retry or Next, except on the last meadow, where it is Replay.
  if ($('next')) $('next').onclick = () => selectParty(saved === 0 ? level.index : level.index + 1, 'next');
  $('reward-kennel').onclick = () => kennel();
  $('reward-home').onclick = quitToLanding;
  if ($('replay')) $('replay').onclick = () => selectParty(level.index, 'replay');
}

// Pointer capture means a single thumb can roam without lifting off the glass.
function releaseMovementCapture(id) {
  try {
    pointerSurface?.releasePointerCapture?.(id);
  } catch {
    /* Browser may already have cancelled this pointer. */
  }
}
let pointerSurface = null;
let pointer = null,
  origin = { x: 0, y: 0 },
  lastTap = -Infinity,
  lastTapPosition = null,
  moved = false;
function pointerStart(e) {
  activateFromGesture(e);
  swallowGesture = false;
  // A press anywhere but the card or Help closes the card and neither steers nor barks. Buttons still act on their
  // own click (Pause pauses), and Help closes it itself.
  if (
    controlsCardOpen &&
    mode === 'playing' &&
    e.isPrimary !== false &&
    !e.target.closest('#controls-card, #toggle-tip')
  ) {
    setControlsCard(false);
    swallowGesture = true;
    return;
  }
  if (
    mode !== 'playing' ||
    pointer !== null ||
    e.isPrimary === false ||
    (e.button !== undefined && e.button !== 0) ||
    e.target.closest('button,header,.map-box,.tip,.hud-status')
  )
    return;
  if (e.target !== $('world') && !e.target.closest('#joystick')) return;
  e.preventDefault();
  noteInput(e);
  pointer = e.pointerId;
  origin = { x: e.clientX, y: e.clientY };
  moved = false;
  pointerSurface = e.target;
  $('joystick').classList.toggle('active', true);
  $('joystick').style.left = `${e.clientX}px`;
  $('joystick').style.top = `${e.clientY}px`;
  e.target.setPointerCapture?.(pointer);
}
function pointerMove(e) {
  if (e.pointerId !== pointer) return;
  const dx = e.clientX - origin.x;
  const dy = e.clientY - origin.y;
  const distance = Math.hypot(dx, dy);
  const { joystickRangePixels: radius, joystickFullSpeedFraction, joystickSpeedExponent } = CONTROLS.pointer;
  moved ||= distance > CONTROLS.pointer.tapMovementPixels;

  // Shape radial speed only, preserving direction and a finger-tracking thumb.
  // Saturating at 90% leaves the outer 10% at maximum speed in every direction.
  const travel = Math.min(1, distance / (radius * joystickFullSpeedFraction));
  const speed = travel ** joystickSpeedExponent;
  const directionX = distance > 0 ? dx / distance : 0;
  const directionZ = distance > 0 ? dy / distance : 0;
  input.x = directionX * speed;
  input.z = directionZ * speed;
  const thumbTravel = Math.min(1, distance / radius);
  moveStick(directionX * thumbTravel, directionZ * thumbTravel);
}
function pointerEnd(e) {
  if (e.type === 'pointerup') activateFromGesture(e);
  if (e.pointerId !== pointer) return;
  e.preventDefault();
  if (e.type === 'pointerup' && !moved) {
    const now = performance.now(),
      near =
        lastTapPosition &&
        Math.hypot(e.clientX - lastTapPosition.x, e.clientY - lastTapPosition.y) <
          CONTROLS.pointer.doubleTapDistancePixels;
    if (near && now - lastTap < CONTROLS.pointer.doubleTapMs) {
      bark();
      lastTap = -Infinity;
      lastTapPosition = null;
    } else {
      lastTap = now;
      lastTapPosition = { x: e.clientX, y: e.clientY };
    }
  } else {
    lastTap = -Infinity;
    lastTapPosition = null;
  }
  const capture = pointer;
  pointer = null;
  releaseMovementCapture(capture);
  pointerSurface = null;
  input.x = input.z = 0;
  moveStick(0, 0);
  $('joystick').classList.toggle('active', false);
  $('joystick').style.left = '';
  $('joystick').style.top = '';
}
document.addEventListener('pointerdown', pointerStart, { passive: false });
document.addEventListener('pointermove', pointerMove, { passive: false });
document.addEventListener('pointerup', pointerEnd, { passive: false });
document.addEventListener('pointercancel', pointerEnd, { passive: false });
document.addEventListener('lostpointercapture', pointerEnd, { passive: false });
// Safari can turn a double tap into page zoom even when Pointer Events are
// captured. Block native gestures only on the play surface; menus stay scrollable.
const gameSurface = (target) => target === $('world') || Boolean(target.closest('#controls'));
document.addEventListener(
  'touchstart',
  (e) => {
    if (mode === 'playing' && gameSurface(e.target)) e.preventDefault();
  },
  { passive: false },
);
document.addEventListener(
  'touchend',
  (e) => {
    activateFromGesture(e);
    if (mode === 'playing' && gameSurface(e.target)) {
      e.preventDefault();
      if (e.target.closest('#bark')) {
        lastTouchBark = performance.now();
        if (!swallowGesture) bark();
      }
    }
  },
  { passive: false },
);
document.addEventListener(
  'gesturestart',
  (e) => {
    if (mode === 'playing') e.preventDefault();
  },
  { passive: false },
);
document.addEventListener(
  'gesturechange',
  (e) => {
    if (mode === 'playing') e.preventDefault();
  },
  { passive: false },
);
document.addEventListener(
  'dblclick',
  (e) => {
    if (mode === 'playing' && gameSurface(e.target)) e.preventDefault();
  },
  { passive: false },
);
document.addEventListener('keydown', (e) => {
  activateFromGesture(e);
  swallowGesture = false;
  if (
    mode === 'playing' &&
    ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'w', 'a', 's', 'd', 'W', 'A', 'S', 'D'].includes(e.key) &&
    !e.target.closest('input,textarea,[contenteditable="true"]') &&
    !(e.key === ' ' && e.target.closest('button'))
  ) {
    e.preventDefault();
    noteInput(e);
    if (!e.repeat) {
      keys.add(e.key.toLowerCase());
      if (e.key === ' ') bark();
    }
  }
  if (e.key === 'Escape') {
    e.preventDefault();
    // The controls card closes first; on the landing screen there is nothing to pause, and a dialog or the meadow
    // still answers Escape.
    if (controlsCardOpen) setControlsCard(false);
    else if (mode !== 'intro') menu();
  }
  if (e.key === 'Tab') modalAccess.trapTab(e);
});
document.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
document.addEventListener('click', activateFromGesture, { capture: true });
window.addEventListener('blur', () => {
  pageFocused = false;
  resetInput();
  pointer = null;
  if (mode === 'playing') menu();
  audio.pause();
});
window.addEventListener('focus', () => {
  pageFocused = true;
  void activateMusic();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    resetInput();
    pageWasHidden = true;
    if (mode === 'playing') menu();
    audio.pause();
  } else {
    if (pageWasHidden) pageFocused = true;
    pageWasHidden = false;
    void activateMusic();
  }
});
window.addEventListener('pagehide', () => {
  pageWasHidden = true;
  pageFocused = false;
  resetInput();
  pointer = null;
  if (mode === 'playing') menu();
  audio.pause();
});
window.addEventListener('pageshow', () => {
  if (!document.hidden) {
    pageFocused = true;
    pageWasHidden = false;
    void activateMusic();
  }
});
window.addEventListener('resize', () => {
  resetInput();
  renderer?.resize();
});
$('play').onclick = startFromLanding;
$('choose-meadow').onclick = chooseMeadow;
$('bark').onclick = () => {
  if (!swallowGesture && performance.now() - lastTouchBark > CONTROLS.pointer.compatibilityClickMs) bark();
};
$('pause').onclick = (e) => {
  releasePointerFocus(e);
  menu();
};
$('wallet').onclick = () => kennel();
$('sound').onclick = toggleSound;
$('dismiss-tip').onclick = (e) => {
  releasePointerFocus(e);
  tipGuide?.dismiss();
  showCue();
};
$('toggle-tip').onclick = (e) => {
  releasePointerFocus(e);
  if (mode === 'playing') setControlsCard(!controlsCardOpen);
};
$('controls-card').onclick = () => setControlsCard(false);

let mapTick = 0,
  qaFrame;
function frame(now) {
  if (graphicsFailed) return;
  let frameStart, simEnd;
  if (typeof __FLOCK_QA__ !== 'undefined' && __FLOCK_QA__) frameStart = performance.now();
  requestAnimationFrame(frame);
  const dt = Math.min((now - last) / 1000, CONTROLS.frame.maxDeltaSeconds);
  last = now;
  if (!renderer || !level) return;
  if (mode === 'playing') {
    elapsed += dt;
    stepBark(barkState, dt, dog.trainingEffects.barkCharges);
    const ix = keys.has('arrowright') || keys.has('d') ? 1 : keys.has('arrowleft') || keys.has('a') ? -1 : input.x;
    const iz = keys.has('arrowdown') || keys.has('s') ? 1 : keys.has('arrowup') || keys.has('w') ? -1 : input.z;
    const result = stepSimulation(
      level,
      dog,
      {
        x: ix,
        z: iz,
        bark: barkState.burstRemaining > 0,
        allowIdleWander: pointer === null && !document.hidden && pageFocused,
      },
      dt,
      profile.upgrades,
    );
    if (result.saved > lastSavedCount) {
      deliveryPop?.cancel();
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
        deliveryPop = $('mission').animate?.(
          [{ transform: 'scale(1)' }, { transform: 'scale(1.06)' }, { transform: 'scale(1)' }],
          { duration: 180, easing: 'ease-out' },
        );
    }
    lastSavedCount = result.saved;
    $('saved').textContent = result.saved;
    updateCountdown(result.countdownStarted, result.remaining);
    for (const event of result.events) {
      if (event.type === 'animalSaved') audio.play('saved');
      else if (event.type === 'buddyBark') {
        audio.play('bark', event.model ?? 'buddy');
        renderer.bark(event);
      } else if (event.type === 'gateToggled')
        toast(
          event.open ? 'Gate open' : 'Gate closed',
          'gate',
          event.open ? 'Guide the flock through.' : 'Touch a switch to open it again.',
        );
      else if (event.type === 'gateBlocked') toast('Gate blocked', 'alert', 'Let everyone clear the gate first.');
    }
    updateBark(now);
    if (tipGuide?.current()) {
      const actions = [];
      if (Math.hypot(ix, iz) > 0.2 && Math.hypot(dog.vx, dog.vz) > 0.1) actions.push('move');
      if (level.animals.some((animal) => animal.pushed && !animal.saved)) actions.push('pushing');
      if (barkState.burstRemaining > 0) actions.push('bark');
      if (result.events.some((event) => event.type === 'gateToggled')) actions.push('gate');
      if (tipGuide.step(dt, actions)) showCue();
    }
    if (result.justCompleted) complete();
  } else if (mode === 'complete' && !document.hidden) stepSavedRoaming(level, dt);
  if (mode === 'intro' && !document.hidden && pageFocused) stepShowcase(level, dog, dt);
  if (typeof __FLOCK_QA__ !== 'undefined' && __FLOCK_QA__) simEnd = performance.now();
  updateLevelIntroduction();
  renderer.update(
    level,
    dog,
    !document.hidden && (mode === 'playing' || (mode === 'intro' && pageFocused) || mode === 'complete') ? dt : 0,
    !inMeadow,
  );
  if (graphicsFailed) return;
  if (typeof __FLOCK_QA__ !== 'undefined' && __FLOCK_QA__)
    qaFrame?.({ start: frameStart, simEnd, updateEnd: performance.now() });
  const weather = renderer.nature?.weather || level.weather;
  if (weather) {
    const { icon, label } = weatherFace(weather);
    setIcon($('weather-status'), icon);
    $('weather-status').setAttribute('aria-label', label);
  }
  if (mode === 'playing') audio.updateLivestock?.(dt, { animals: level.animals, listener: dog, level });
  if (mode === 'playing')
    audio.updateAmbience?.(dt, {
      weather: renderer.nature?.weather || level.weather || 'sun',
      level: level.index + 1,
      time: level.time,
      dog,
      animals: level.animals,
    });
  mapTick += dt;
  if (mapTick > CONTROLS.frame.mapIntervalSeconds) {
    mapTick = 0;
    renderer.drawMap($('map'), level, dog);
  }
}
// Which meadow first uses each tip mechanic comes from generating meadows (a few ms each). Do it a meadow per timer
// tick. It starts when the landing screen first shows and runs to completion in these short steps (a meadow that
// starts first does not stop it), so starting meadow 6 or 20 never has to scan; a meadow started sooner finishes only
// the part of the scan it needs. A graphics loss stops the chain.
function warmTipMechanics() {
  if (!graphicsFailed && scanNextMeadow()) setTimeout(warmTipMechanics, 0);
}
export async function initializeMeadow(loading) {
  const paint = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  loading.stage('Opening the 3D meadow...');
  await paint();
  const forceWebGL = await developmentForceWebGL();
  requireGraphics($('world'), { forceWebGL });
  // navigator.gpu can exist without a usable adapter; if neither backend starts, say so.
  let started = false,
    startupLoss;
  const created = await createGameRenderer($('world'), {
    forceWebGL,
    onDeviceLost: (info) => {
      if (started) handleGraphicsLoss();
      else startupLoss = info;
    },
  }).catch((cause) => {
    throw graphicsUnavailable(cause);
  });
  renderer = new MeadowRenderer(created);
  // Start only the saved lineup, alongside the remaining splash work. Reuse this renderer
  // on first opening rather than allocating a throwaway GPU context for warmup.
  const stage = document.createElement('div');
  stage.className = 'dog-preview dog-preview-preload';
  stage.setAttribute('aria-hidden', 'true');
  document.body.append(stage);
  const preview = mountDogPreview(stage, {
    suspended: true,
    onDispose() {
      stage.remove();
      if (preparedPartyPreview?.preview === preview) preparedPartyPreview = null;
    },
  });
  preparedPartyPreview = {
    stage,
    preview,
    dispose() {
      preview.dispose();
      stage.remove();
    },
  };
  const assigned = profile.kennel.lineup.filter(Boolean).map((id) => profile.kennel.dogs.find((dog) => dog.id === id));
  const previewReady = preview
    .prepare(assigned)
    .then((prepared) => {
      if (!prepared) {
        preparedPartyPreview?.dispose();
        preparedPartyPreview = null;
      }
    })
    .catch(() => {
      preparedPartyPreview?.dispose();
      preparedPartyPreview = null;
    });
  try {
    loading.stage('Preparing the dogs and flock...');
    await paint();
    setupShowcase();
    updateWallet();
    loading.stage('Drawing the first meadow view...');
    await paint();
    if (startupLoss) throw graphicsUnavailable();
    renderer.update(level, dog, 0, true);
    renderer.drawMap($('map'), level, dog);
    // Keep input blocked until the first usable frame has painted and reveal finishes.
    await paint();
    await initializeDevelopmentQA();
    if (startupLoss) throw graphicsUnavailable();
    await previewReady;
    await loading.ready();
    started = true;
    if (startupLoss) {
      handleGraphicsLoss();
      return;
    }
    last = performance.now();
    requestAnimationFrame(frame);
    void activateMusic();
    warmTipMechanics();
  } catch (error) {
    preparedPartyPreview?.dispose();
    preparedPartyPreview = null;
    throw error;
  }
}

// Vite removes this entire branch and its module from production builds, so players always get
// WebGPURenderer's automatic backend choice. QA can pin the WebGL 2 backend from the page address.
async function developmentForceWebGL() {
  if (typeof __FLOCK_QA__ !== 'undefined' && __FLOCK_QA__) {
    const { parseRendererFlags } = await import('../qa/renderer-switch.js');
    return parseRendererFlags(globalThis.location?.search).forceWebGL;
  }
  return false;
}

// Vite removes this entire branch and its module from production builds.
async function initializeDevelopmentQA() {
  if (typeof __FLOCK_QA__ !== 'undefined' && __FLOCK_QA__) {
    return import('../qa/qa.js').then(({ installQA }) => {
      const pause = () => {
        mode = 'qa';
        resetInput();
        audio.setGameplayPaused(true);
        closeModal(false);
        visible('controls', false);
      };
      // Start the isolated test profile on demand so opening QA on landing leaves the normal game untouched.
      const ensureSession = () => {
        if (qaSession) return false;
        campaignProfile = profile;
        qaSession = true;
        profile = { ...defaultProfile(), music: campaignProfile.music };
        updateWallet();
        return true;
      };
      const jump = async (index) => {
        ensureSession();
        pause();
        await begin(index, { isCurrent: () => mode === 'qa', afterStart: pause });
      };
      const qa = installQA({
        getRenderer: () => renderer,
        getMode: () => mode,
        inMeadow: () => inMeadow,
        inSession: () => qaSession,
        getState: () => ({ level, dog, profile, elapsed }),
        ensureSession,
        pause,
        isPaused: () => mode === 'qa',
        resume: () => {
          if (!inMeadow) {
            mode = previousMode = 'intro';
            resetInput();
            visible('controls', false);
            visible('intro', true);
            audio.setGameplayPaused(true);
            void activateMusic();
            return;
          }
          if (level.completed) {
            complete(false);
            return;
          }
          mode = 'playing';
          resetInput();
          visible('controls', true);
          audio.setGameplayPaused(false);
          void activateMusic();
        },
        jump,
        resetSession: async () => {
          ensureSession();
          profile = { ...defaultProfile(), music: profile.music };
          lastReward = 0;
          if (inMeadow) await jump(0);
          else {
            setupShowcase();
            updateWallet();
          }
        },
        resetGame: () => {
          const music = (qaSession && campaignProfile ? campaignProfile : profile).music;
          const fresh = { ...defaultProfile(), music };
          const saved = saveProfile(fresh);
          // A live run must not record its reward in the erased save.
          if (inMeadow) ensureSession();
          if (qaSession) {
            campaignProfile = fresh;
          } else {
            profile = fresh;
            setupShowcase();
            updateWallet();
          }
          return { saved, qaSession };
        },
        canOccupy,
        updateWallet,
      });
      qaFrame = (marks) => qa.update(marks);
    });
  }
}
