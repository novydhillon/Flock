import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import {
  balanceLabel,
  balancePillMarkup,
  boneCount,
  createBackdropDismiss,
  modalMarkup,
  setModalBalance,
} from '../src/ui/modal-shell.js';

function page(markup = '') {
  const dom = new JSDOM(
    `<div id="modal"><section id="card">${markup}</section></div><button id="behind">Behind</button>`,
  );
  const { document } = dom.window;
  return { dom, document, modal: document.getElementById('modal'), card: document.getElementById('card') };
}

test('the header renders an optional icon, a title, an optional balance and one close or back button', () => {
  const { card } = page(
    modalMarkup({
      icon: 'kennel',
      title: 'Dog kennel',
      balance: 1200,
      close: { label: 'Close kennel' },
      body: '<p>Body</p>',
    }),
  );
  const bar = card.querySelector('header.modal-header');
  assert.equal(bar.querySelector('.modal-header-icon svg')?.getAttribute('aria-hidden'), 'true');
  assert.equal(bar.querySelector('h2[data-dialog-title]').textContent, 'Dog kennel');
  assert.equal(bar.querySelector('.balance-pill .balance-amount').textContent, '1,200');
  assert.equal(bar.querySelector('.balance-pill').getAttribute('aria-label'), '1,200 bones');
  assert.ok(bar.querySelector('.balance-pill .currency-bone'));
  const close = bar.querySelectorAll('button');
  assert.equal(close.length, 1);
  assert.equal(close[0].id, 'close');
  assert.equal(close[0].getAttribute('aria-label'), 'Close kennel');
  assert.ok(close[0].hasAttribute('data-tooltip'));
  assert.equal(close[0].type, 'button');
  assert.match(close[0].innerHTML, /m6\.5 6\.5/, 'the cross');
  assert.equal(card.querySelector('.modal-body').textContent, 'Body');
});

test('a back button draws the left chevron, and every part but the title is optional', () => {
  const back = page(modalMarkup({ title: 'Meadow 3 team', close: { label: 'Back to meadows', back: true } })).card;
  assert.match(back.querySelector('#close').innerHTML, /M14\.5 5\.5/, 'the left chevron');
  assert.equal(back.querySelector('.modal-header-icon'), null);
  assert.equal(back.querySelector('[data-modal-balance]'), null);

  const results = page(modalMarkup({ title: 'Everyone’s home', balance: 0 })).card;
  assert.equal(results.querySelector('#close'), null, 'a dialog that needs a choice has no close button');
  assert.equal(results.querySelector('.balance-amount').textContent, '0');
  assert.equal(results.querySelector('.balance-pill').getAttribute('aria-label'), '0 bones');
});

test('a badge sits in the header between the title and the close button', () => {
  const { card } = page(
    modalMarkup({ title: 'Meadows', badge: '<span class="chip">1–20</span>', close: { label: 'Close' } }),
  );
  const kinds = [...card.querySelector('.modal-header').children].map((node) => node.className);
  assert.deepEqual(kinds, ['modal-title', 'chip', 'close-modal']);
  assert.equal(page(modalMarkup({ title: 'Meadows' })).card.querySelector('.chip'), null, 'the badge is optional');
});

test('titles and labels are text, never markup', () => {
  const { card } = page(modalMarkup({ title: '<img src=x onerror=alert(1)>', close: { label: 'a "b" <c>' } }));
  assert.equal(card.querySelector('img'), null);
  assert.equal(card.querySelector('h2').textContent, '<img src=x onerror=alert(1)>');
  assert.equal(card.querySelector('#close').getAttribute('aria-label'), 'a "b" <c>');
});

test('the balance reads one bone, many bones and is updated in place', () => {
  assert.equal(boneCount(1), '1 bone');
  assert.equal(boneCount(0), '0 bones');
  assert.equal(boneCount(12500), '12,500 bones');
  const { card } = page(modalMarkup({ title: 'Pause', balance: 5, close: { label: 'Close' } }));
  const pill = card.querySelector('[data-modal-balance]');
  setModalBalance(card, 1);
  assert.equal(card.querySelector('[data-modal-balance]'), pill, 'the same element is updated');
  assert.equal(pill.querySelector('.balance-amount').textContent, '1');
  assert.equal(pill.getAttribute('aria-label'), '1 bone');
  assert.match(balancePillMarkup(3), /role="img"/);
  assert.doesNotThrow(() => setModalBalance(page(modalMarkup({ title: 'No balance' })).card, 4));
});

test('the dialog heading names the dialog for assistive technology', () => {
  const { card } = page(modalMarkup({ title: 'Choose a meadow', close: { label: 'Close' } }));
  assert.equal(card.querySelector('[data-dialog-title]').tagName, 'H2');
});

function backdrop() {
  const ui = page('<p id="inside">Inside</p>');
  const dismissed = [];
  const shell = createBackdropDismiss(ui.modal);
  const { MouseEvent } = ui.dom.window;
  const fire = (target, type, init = {}) => {
    const event = new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, ...init });
    target.dispatchEvent(event);
    return event;
  };
  const tap = (down = ui.modal, up = ui.modal, target = ui.modal) => {
    fire(down, 'pointerdown');
    fire(up, 'pointerup');
    return fire(target, 'click');
  };
  return { ...ui, shell, dismissed, fire, tap, inside: ui.document.getElementById('inside') };
}

test('a whole tap on the backdrop dismisses once and the click goes no further', () => {
  const ui = backdrop();
  ui.shell.arm(() => ui.dismissed.push('closed'));
  const reached = [];
  ui.document.addEventListener('click', () => reached.push('document'));
  const click = ui.tap();
  assert.deepEqual(ui.dismissed, ['closed']);
  assert.equal(click.defaultPrevented, true);
  assert.deepEqual(reached, [], 'the release is not seen by anything behind the dialog');
  ui.tap();
  assert.deepEqual(
    ui.dismissed,
    ['closed', 'closed'],
    'each whole tap dismisses, and the controller re-arms per dialog',
  );
});

test('a press or release inside the card never dismisses', () => {
  const ui = backdrop();
  ui.shell.arm(() => ui.dismissed.push('closed'));
  ui.tap(ui.inside, ui.modal);
  ui.tap(ui.modal, ui.inside);
  ui.tap(ui.inside, ui.inside, ui.inside);
  ui.tap(ui.inside, ui.inside, ui.card);
  assert.deepEqual(ui.dismissed, []);
});

test('a touch release that is reported on the backdrop but ends over the card does not dismiss', () => {
  const ui = backdrop();
  ui.shell.arm(() => ui.dismissed.push('closed'));
  let under = ui.card;
  ui.document.elementFromPoint = () => under;
  ui.tap();
  assert.deepEqual(ui.dismissed, [], 'captured touch: the finger is over the card');
  under = ui.modal;
  ui.tap();
  assert.deepEqual(ui.dismissed, ['closed']);
});

test('a lone click, a cancelled press, a secondary button and a non-primary pointer do not dismiss', () => {
  const ui = backdrop();
  ui.shell.arm(() => ui.dismissed.push('closed'));
  ui.fire(ui.modal, 'click');
  ui.fire(ui.modal, 'pointerdown');
  ui.fire(ui.modal, 'pointerup');
  ui.fire(ui.modal, 'pointercancel');
  ui.fire(ui.modal, 'click');
  ui.fire(ui.modal, 'pointerdown', { button: 2 });
  ui.fire(ui.modal, 'pointerup', { button: 2 });
  ui.fire(ui.modal, 'click');
  assert.deepEqual(ui.dismissed, []);
});

test('a blocking dialog is never dismissed, and arming again forgets an earlier press', () => {
  const ui = backdrop();
  ui.shell.arm(null);
  ui.tap();
  ui.shell.arm(() => ui.dismissed.push('closed'));
  ui.shell.disarm();
  ui.tap();
  assert.deepEqual(ui.dismissed, []);

  ui.shell.arm(() => ui.dismissed.push('first'));
  ui.fire(ui.modal, 'pointerdown');
  ui.fire(ui.modal, 'pointerup');
  ui.shell.arm(() => ui.dismissed.push('second'));
  ui.fire(ui.modal, 'click');
  assert.deepEqual(ui.dismissed, [], 'a press made before the dialog was armed does not count');
});

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('the balance label says the unit, and what a balance button does', () => {
  assert.equal(balanceLabel(12, 'Visit the kennel'), '12 bones. Visit the kennel');
  assert.equal(balanceLabel(1, 'Visit the kennel'), '1 bone. Visit the kennel');
  assert.equal(balanceLabel(12345), '12,345 bones');
});

test('every place that shows the balance uses the one pill: the landing kennel button and each dialog header', () => {
  const shared = new JSDOM(balancePillMarkup(0)).window.document.querySelector('.balance-pill');
  const parts = (pill) => [...pill.children].map((child) => child.className);
  assert.deepEqual(parts(shared), ['currency-bone', 'balance-amount']);

  const landing = new JSDOM(read('index.html')).window.document.getElementById('wallet');
  assert.equal(landing.tagName, 'BUTTON', 'the landing wallet is the button that opens the kennel');
  assert.ok(landing.querySelector('[data-icon="kennel"]'), 'with a kennel icon beside the balance');
  const pill = landing.querySelector('.balance-pill');
  assert.deepEqual(parts(pill), parts(shared), 'the balance is the same pill: the same icon and number, nothing else');
  assert.equal(pill.textContent, '0', 'no spelled-out unit beside the number');
  assert.equal(landing.querySelectorAll('.balance-pill').length, 1);
  assert.match(landing.getAttribute('data-tooltip'), /^Dog kennel · 0 bones$/);
  assert.match(landing.getAttribute('aria-label'), /bones?\. Visit the kennel$/);

  // No screen draws its own balance any more.
  for (const [path, gone] of [
    ['index.html', /currency-label|desktop-label" id|class="coin/],
    ['src/ui/kennel-ui.js', /kennel-wallet/],
    ['src/ui/meadow-party.js', /party-balance|Balance ·/],
    ['src/app/main.js', /currency-label|boneUnit/],
  ])
    assert.doesNotMatch(read(path), gone, path);
  const passed = read('src/app/main.js').match(/balance: [\w.]*points/g) ?? [];
  assert.equal(
    passed.length,
    3,
    'kennel, team picker and results pass their balance to the shell; pause shows it on its kennel tile',
  );
});
