import test from 'node:test';
import { showErrorDialog } from '../src/ui/error-dialog.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { FALLBACK_LABEL, PAGE_BACKGROUND, TITLE_ID, createModalAccessibility } from '../src/ui/modal-accessibility.js';

// jsdom has no layout, so visibility comes from real stylesheet rules (.hidden is display:none, as in style.css)
// and from the `hidden` and `inert` flags. `inert` is a plain property in jsdom, which is all the module reads.
const PAGE = `<!doctype html><style>.hidden{display:none}.ghost{visibility:hidden}</style><body>
  <header class="topbar"><button id="pause">Pause</button><button id="sound">Sound</button></header>
  <div class="hud-status"><section id="mission"><button id="in-mission">Mission</button></section><span id="countdown"></span></div>
  <section id="intro"><button id="play">Play</button><button id="choose-meadow">Choose</button></section>
  <div id="controls" class="hidden"><button id="bark">Woof</button></div>
  <aside id="map-box"></aside><div id="tip"><button id="dismiss">x</button></div><div id="controls-card"><button id="card-close">x</button></div>
  <canvas id="world" tabindex="-1"></canvas>
  <div id="modal" role="dialog" aria-modal="true" aria-label="Game menu"><section id="modal-card"></section></div>
  <div id="outside"><button id="stray">Stray</button></div></body>`;
const BACKGROUND_IDS = ['intro', 'controls', 'map-box', 'tip', 'controls-card', 'world'];

function setup(cardHtml = '<h2>Paused</h2><button id="a">A</button><button id="b">B</button>', options = {}) {
  const dom = new JSDOM(PAGE);
  const { document, KeyboardEvent } = dom.window;
  const el = (id) => document.getElementById(id);
  el('modal-card').innerHTML = cardHtml;
  const access = createModalAccessibility({
    document,
    window: dom.window,
    modal: el('modal'),
    card: el('modal-card'),
    background: PAGE_BACKGROUND,
    ...options,
  });
  const tab = (shiftKey = false, init = {}) => {
    const event = new KeyboardEvent('keydown', { key: 'Tab', shiftKey, cancelable: true, bubbles: true, ...init });
    const handled = access.trapTab(event);
    return { handled, prevented: event.defaultPrevented };
  };
  const background = () => [
    document.querySelector('.topbar'),
    document.querySelector('.hud-status'),
    ...BACKGROUND_IDS.map(el),
  ];
  return { dom, document, el, access, tab, background };
}

test('opening the dialog makes every background container inert and hidden from assistive technology', () => {
  const { access, background } = setup();
  access.open();
  for (const element of background()) {
    assert.equal(element.inert, true, `${element.id || element.className} is inert`);
    assert.equal(element.getAttribute('aria-hidden'), 'true');
  }
  assert.equal(access.isOpen(), true);
});

test('closing restores each container to the state it had, not a blanket reset', () => {
  const { access, document, el, background } = setup();
  el('tip').inert = true; // owned by another module (the loading overlay does this to the whole page)
  el('map-box').setAttribute('aria-hidden', 'true');
  el('intro').setAttribute('aria-hidden', 'false');
  access.open();
  access.close();
  assert.equal(el('tip').inert, true, 'already inert stays inert');
  assert.equal(el('map-box').getAttribute('aria-hidden'), 'true', 'already hidden stays hidden');
  assert.equal(el('intro').getAttribute('aria-hidden'), 'false', 'an explicit false comes back as false');
  assert.equal(el('intro').inert, false);
  assert.equal(document.querySelector('.topbar').hasAttribute('aria-hidden'), false);
  assert.ok(background().every((element) => element.inert === (element.id === 'tip')));
});

test('dialogs replacing each other keep the page shielded, and the original state survives repeated opens', () => {
  const { access, el, background } = setup();
  el('tip').inert = true;
  access.open();
  access.open();
  access.open();
  assert.ok(background().every((element) => element.inert));
  access.close();
  assert.equal(el('tip').inert, true, 'the second open did not record our own shield as the prior state');
  assert.equal(el('intro').inert, false);
  assert.equal(el('intro').hasAttribute('aria-hidden'), false);
});

test('closing a dialog that never opened, or twice, is harmless', () => {
  const { access, el } = setup();
  access.close();
  access.open();
  access.close();
  access.close();
  assert.equal(el('intro').inert, false);
  assert.equal(access.isOpen(), false);
});

test('a focused background control is released before it goes inert and focus can return to it after close', () => {
  const { access, document, el } = setup();
  el('pause').focus();
  assert.equal(document.activeElement, el('pause'));
  access.open();
  assert.notEqual(document.activeElement, el('pause'), 'the opener does not keep focus behind the dialog');
  access.close();
  el('pause').focus();
  assert.equal(document.activeElement, el('pause'), 'un-inert, so the opener takes focus back');
});

test('the dialog is labelled by its own heading and the label follows the next dialog', () => {
  const { access, el } = setup();
  access.open();
  assert.equal(el('modal').getAttribute('aria-labelledby'), TITLE_ID);
  assert.equal(el('modal').hasAttribute('aria-label'), false, 'the fixed "Game menu" name is gone');
  assert.equal(el(TITLE_ID).textContent, 'Paused');
  el('modal-card').innerHTML = '<h2>Dog kennel</h2><button>Back</button>';
  access.open();
  assert.equal(el(TITLE_ID).textContent, 'Dog kennel');
  assert.equal(el('modal').getAttribute('aria-labelledby'), TITLE_ID);
});

test('a heading that has its own id keeps it, and data-dialog-title beats the first heading', () => {
  const { access, el } = setup('<h2 id="own">Plain</h2><p data-dialog-title id="chosen">Chosen</p><button>x</button>');
  access.open();
  assert.equal(el('modal').getAttribute('aria-labelledby'), 'chosen');
  el('modal-card').innerHTML = '<h2 id="own">Plain</h2><button>x</button>';
  access.open();
  assert.equal(el('modal').getAttribute('aria-labelledby'), 'own');
});

test('an icon-only dialog takes an explicit label; one with neither heading nor label gets the generic name', () => {
  const { access, el } = setup('<button aria-label="Close">x</button>');
  access.open({ label: 'Settings' });
  assert.equal(el('modal').getAttribute('aria-label'), 'Settings');
  assert.equal(el('modal').hasAttribute('aria-labelledby'), false);
  access.open();
  assert.equal(el('modal').getAttribute('aria-label'), FALLBACK_LABEL);
  el('modal-card').innerHTML = '<h2>   </h2><button>x</button>';
  access.open();
  assert.equal(el('modal').getAttribute('aria-label'), FALLBACK_LABEL, 'a blank heading names nothing');
});

test('closing clears the dialog name so a hidden dialog does not carry a stale one', () => {
  const { access, el } = setup();
  access.open();
  access.close();
  assert.equal(el('modal').hasAttribute('aria-labelledby'), false);
  assert.equal(el('modal').hasAttribute('aria-label'), false);
});

test('Tab wraps from the last control to the first and Shift+Tab from the first to the last', () => {
  const { access, document, el, tab } = setup();
  access.open();
  el('b').focus();
  assert.deepEqual(tab(), { handled: true, prevented: true });
  assert.equal(document.activeElement, el('a'));
  assert.deepEqual(tab(true), { handled: true, prevented: true });
  assert.equal(document.activeElement, el('b'));
});

test('Tab between controls in the middle is left to the browser', () => {
  const { access, el, tab } = setup(
    '<h2>T</h2><button id="a">A</button><button id="m">M</button><button id="z">Z</button>',
  );
  access.open();
  el('m').focus();
  assert.deepEqual(tab(), { handled: false, prevented: false });
  assert.deepEqual(tab(true), { handled: false, prevented: false });
});

test('a dialog with no focusable control holds focus on the dialog itself', () => {
  const { access, document, el, tab } = setup('<h2>Nothing to press</h2><p>Read me</p>');
  access.open();
  assert.equal(access.focusable().length, 0);
  assert.deepEqual(tab(), { handled: true, prevented: true });
  assert.equal(document.activeElement, el('modal-card'));
  assert.deepEqual(tab(true), { handled: true, prevented: true });
  assert.equal(document.activeElement, el('modal-card'));
});

test('a dialog with one control keeps focus on it in both directions', () => {
  const { access, document, el, tab } = setup('<h2>One</h2><button id="only">Only</button>');
  access.open();
  el('only').focus();
  assert.equal(tab().prevented, true);
  assert.equal(document.activeElement, el('only'));
  assert.equal(tab(true).prevented, true);
  assert.equal(document.activeElement, el('only'));
});

test('stray focus (the page body, a control outside, or the dialog itself) is pulled back in', () => {
  const { access, document, el, tab } = setup();
  access.open();
  document.body.focus();
  assert.deepEqual(tab(), { handled: true, prevented: true });
  assert.equal(document.activeElement, el('a'));
  el('stray').focus();
  assert.equal(tab(true).prevented, true);
  assert.equal(document.activeElement, el('b'), 'Shift+Tab from outside lands on the last control');
  el('modal-card').focus();
  tab();
  assert.equal(document.activeElement, el('a'));
});

test('the focus list includes links and tabindex controls and skips disabled, tabindex -1, hidden and inert ones', () => {
  const { access, el } = setup(`<h2>T</h2>
    <a id="link" href="#x">Link</a><a id="bare">No href</a>
    <button id="ok">Ok</button><button id="off" disabled>Off</button><button id="skip" tabindex="-1">Skip</button>
    <div id="div" tabindex="0">Div</div><div id="neg" tabindex="-1">Neg</div>
    <input id="text"><input id="secret" type="hidden"><select id="pick"></select><textarea id="area"></textarea>
    <button id="none" class="hidden">Hidden class</button><button id="attr" hidden>Hidden attr</button>
    <div class="hidden"><button id="nested">In hidden parent</button></div>
    <button id="ghost" class="ghost">Invisible</button>
    <div id="frozen"><button id="under">Under inert</button></div>`);
  el('frozen').inert = true;
  access.open();
  assert.deepEqual(
    access.focusable().map((node) => node.id),
    ['link', 'ok', 'div', 'text', 'pick', 'area'],
  );
});

test('aria-disabled controls stay in the Tab order, because they are still focusable', () => {
  const { access, document, el, tab } = setup(
    '<h2>T</h2><button id="a">A</button><button id="locked" aria-disabled="true">Locked</button>',
  );
  access.open();
  assert.deepEqual(
    access.focusable().map((node) => node.id),
    ['a', 'locked'],
  );
  el('locked').focus();
  tab();
  assert.equal(document.activeElement, el('a'));
});

test('a horizontal strip counts every item, on screen or not, in DOM order', () => {
  const { access, document, el, tab } = setup(
    `<h2>Meadows</h2><button id="close">x</button>
     <div style="overflow-x:auto"><button id="m1">1</button><button id="m2">2</button><button id="m20">20</button></div>
     <button id="back">Back</button>`,
  );
  access.open();
  assert.deepEqual(
    access.focusable().map((node) => node.id),
    ['close', 'm1', 'm2', 'm20', 'back'],
  );
  el('back').focus();
  tab();
  assert.equal(document.activeElement, el('close'));
});

test('content that appears or disappears between presses is read fresh each time', () => {
  const { access, document, el, tab } = setup('<h2>T</h2><button id="a">A</button><button id="b">B</button>');
  access.open();
  el('b').focus();
  el('b').classList.add('hidden');
  tab();
  assert.equal(document.activeElement, el('a'), 'the hidden last control no longer counts');
  el('b').classList.remove('hidden');
  el('modal-card').insertAdjacentHTML('beforeend', '<button id="c">C</button>');
  el('c').focus();
  tab();
  assert.equal(document.activeElement, el('a'));
});

test('the trap ignores keys other than a plain Tab and does nothing while no dialog is open', () => {
  const { access, el, tab } = setup();
  assert.deepEqual(tab(), { handled: false, prevented: false }, 'closed');
  access.open();
  el('b').focus();
  assert.equal(tab(false, { ctrlKey: true }).handled, false);
  assert.equal(tab(false, { altKey: true }).handled, false);
  assert.equal(tab(false, { metaKey: true }).handled, false);
  assert.equal(access.trapTab({ key: 'Enter', preventDefault() {} }), false);
  access.close();
  assert.deepEqual(tab(), { handled: false, prevented: false }, 'closed again');
});

test('the dialog ignores a disabled control or a hidden input even when it carries a tabindex', () => {
  const { access, el } = setup(`<h2>T</h2><button id="ok">Ok</button>
    <button id="off" disabled tabindex="0">Off</button><input id="secret" type="hidden" tabindex="0">
    <fieldset disabled><button id="deep">In disabled fieldset</button><input id="deep-input" tabindex="0"></fieldset>
    <button id="locked" aria-disabled="true" tabindex="0">Locked</button>`);
  access.open();
  assert.deepEqual(
    access.focusable().map((node) => node.id),
    ['ok', 'locked'],
  );
  el('ok').focus();
  assert.equal(access.trapTab({ key: 'Tab', shiftKey: true, preventDefault() {} }), true);
  assert.equal(el('modal-card').ownerDocument.activeElement, el('locked'), 'the wrap target is a real control');
});

test('on the real page every control outside the dialog is inert or inside an inert container while it is open', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const { document } = new JSDOM(html).window;
  const modal = document.getElementById('modal');
  const card = document.getElementById('modal-card');
  const isInert = (node) => {
    for (let n = node; n; n = n.parentElement) if (n.inert === true) return true;
    return false;
  };
  const access = createModalAccessibility({ document, window: document.defaultView, modal, card });
  access.open();
  // Named containers, so the check still means something if a story regroups the HUD (FLOCK-79 wraps the
  // mission and the countdown in one status group): each element must itself be inert or sit under an inert one.
  for (const selector of ['.topbar', '#mission', '#countdown', '#intro', '#controls', '#map-box', '#tip', '#world']) {
    const element = document.querySelector(selector);
    assert.ok(element, `${selector} exists`);
    assert.equal(isInert(element), true, `${selector} is inert`);
    assert.equal(
      element.closest('[aria-hidden="true"]') !== null,
      true,
      `${selector} is hidden from assistive technology`,
    );
  }
  // Every interactive element in the page, except the dialog and the overlays that manage themselves.
  const own = '#modal, #loading, #error, #rotate-device, #toast, #flock-tooltip';
  const stray = [...document.querySelectorAll('button, a[href], input, select, textarea, [tabindex]')]
    .filter((element) => !element.closest(own))
    .filter((element) => !isInert(element));
  assert.deepEqual(
    stray.map((element) => element.id || element.className),
    [],
    'nothing interactive stays live behind the dialog',
  );
  assert.equal(isInert(modal), false);
  assert.equal(isInert(card), false);
  assert.equal(card.getAttribute('tabindex'), '-1', 'the dialog can hold focus');
  access.close();
  assert.equal(isInert(document.querySelector('#intro')), false, 'closing releases the page');
});

test('the controller shields the shared constant, not a private copy', () => {
  const main = readFileSync(new URL('../src/app/main.js', import.meta.url), 'utf8');
  assert.match(main, /import \{[^}]*\bPAGE_BACKGROUND\b[^}]*\} from '\.\.\/ui\/modal-accessibility\.js'/);
  assert.match(main, /background: PAGE_BACKGROUND,/);
});

test('runtime error dialog names itself, shields the page, traps focus and reloads once', () => {
  const dom = new JSDOM(readFileSync(new URL('../index.html', import.meta.url), 'utf8'));
  const doc = dom.window.document;
  let reloads = 0,
    pageKeys = 0;
  doc.addEventListener('keydown', () => pageKeys++);
  doc.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Escape' }));
  assert.equal(pageKeys, 1, 'no key interception before the dialog is shown');
  const access = showErrorDialog({ document: doc, window: dom.window, reload: () => reloads++ });
  doc.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Escape' }));
  assert.equal(pageKeys, 1, 'error keys cannot reach the controller');
  const error = doc.getElementById('error');
  assert.equal(error.getAttribute('role'), 'alertdialog');
  assert.equal(error.getAttribute('aria-modal'), 'true');
  assert.ok(doc.getElementById(error.getAttribute('aria-labelledby')).textContent.trim());
  assert.ok(error.querySelector('#' + error.getAttribute('aria-describedby')).textContent.trim());
  assert.equal(doc.getElementById('intro').inert, true);
  assert.equal(doc.getElementById('modal').inert, true);
  // Help sits inside a shielded container, so it is covered through that ancestor.
  const shielded = (node) => node.inert === true || (node.parentElement ? shielded(node.parentElement) : false);
  for (const id of ['tip', 'controls-card', 'toggle-tip']) assert.ok(shielded(doc.getElementById(id)), id);
  const retry = doc.getElementById('error-retry');
  assert.equal(doc.activeElement, retry);
  let prevented = false;
  access.trapTab({
    key: 'Tab',
    preventDefault() {
      prevented = true;
    },
  });
  assert.equal(prevented, true);
  assert.equal(doc.activeElement, retry);
  retry.click();
  retry.click();
  assert.equal(reloads, 1);
  dom.window.close();
});
