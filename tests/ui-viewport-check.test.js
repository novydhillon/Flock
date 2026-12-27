import { gameExpression } from '../scripts/lib/chrome-session.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { exitCodeFor, parseArgs, listMatrix } from '../scripts/ui-viewport-check.mjs';
import {
  IGNORED,
  MIN_TEXT_PX,
  MIN_TOUCH_PX,
  SCREENS,
  TOLERANCE_PX,
  VIEWPORTS,
  analyzeLayout,
  collectLayoutFacts,
  formatReport,
  groupFindings,
} from '../scripts/lib/layout-rules.mjs';

// ---- arguments and the shared matrix --------------------------------------------------------------

test('defaults cover every screen and viewport and write outside the repository', () => {
  const args = parseArgs([]);
  assert.deepEqual(args.screens, SCREENS);
  assert.deepEqual(
    args.viewports,
    VIEWPORTS.map((viewport) => viewport.name),
  );
  assert.match(args.out, /flock-ui-viewport-\d+$/);
});

test('screens and viewports can be limited, and keep matrix order whatever order they are typed', () => {
  const args = parseArgs(['--screens', 'results,landing', '--viewports', 'phone-844x390,phone-568x320']);
  assert.deepEqual(args.screens, ['landing', 'results']);
  assert.deepEqual(args.viewports, ['phone-568x320', 'phone-844x390']);
});

test('arguments reject unknown names, missing values and output inside the repository', () => {
  assert.throws(() => parseArgs(['--screens', 'inventory']), /Unknown screen: inventory.*Valid: landing/);
  assert.throws(() => parseArgs(['--viewports', 'phone-1x1']), /Unknown viewport: phone-1x1/);
  assert.throws(() => parseArgs(['--screens']), /Invalid argument/);
  assert.throws(() => parseArgs(['--screens', '--out', 'x']), /Invalid argument/);
  assert.throws(() => parseArgs(['--levels', '1']), /Invalid argument: --levels/);
  assert.throws(() => parseArgs(['--out', 'shots']), /outside the repository/);
  assert.equal(parseArgs(['--help']).help, true);
  assert.equal(parseArgs(['--list']).list, true);
});

test('the matrix holds every required landscape size, a notch, a tablet and a desktop', () => {
  const has = (width, height, dpr) =>
    VIEWPORTS.some((viewport) => viewport.width === width && viewport.height === height && viewport.dpr === dpr);
  for (const [width, height, dpr] of [
    [568, 320, 2],
    [667, 375, 2],
    [740, 360, 3],
    [844, 390, 3],
    [844, 340, 3],
    [915, 412, 2.625],
    [960, 412, 3.5],
  ])
    assert.ok(has(width, height, dpr), `${width}x${height}@${dpr}`);
  assert.ok(VIEWPORTS.some((viewport) => viewport.insets?.left > 0 && viewport.insets?.right > 0));
  assert.ok(VIEWPORTS.some((viewport) => viewport.desktop));
  assert.ok(VIEWPORTS.some((viewport) => viewport.width >= 1000 && !viewport.desktop));
  assert.ok(
    VIEWPORTS.every((viewport) => viewport.width > viewport.height),
    'every viewport is landscape',
  );
  assert.equal(new Set(VIEWPORTS.map((viewport) => viewport.name)).size, VIEWPORTS.length, 'names are unique');
  assert.ok(Math.max(...VIEWPORTS.map((v) => v.width / v.height)) >= 21 / 9 - 0.02, 'reaches 21:9');
});

test('every skipped element states why, and the list is printed', () => {
  assert.ok(IGNORED.length > 0);
  for (const entry of IGNORED) assert.ok(entry.selector && entry.reason.length > 15, entry.selector);
  assert.match(listMatrix(), /phone-568x320: 568x320 @2/);
  assert.match(listMatrix(), /#world: /);
});

// ---- rules over facts, with deliberate failures ----------------------------------------------------

let nextId = 0;
const fact = (overrides = {}) => ({
  id: nextId++,
  name: `#el${nextId}`,
  control: false,
  text: '',
  fontSize: null,
  rect: { width: 100, height: 50 },
  box: { left: 0, top: 0, right: 100, bottom: 50 },
  clipped: { x: 0, y: 0, by: '' },
  outside: { left: 0, right: 0, top: 0, bottom: 0 },
  scrolledOut: false,
  sticky: false,
  overflowY: null,
  parent: null,
  ...overrides,
});
const facts = (...elements) => ({
  viewport: { width: 844, height: 390 },
  page: null,
  modalOpen: false,
  elements: elements.map((element, index) => ({ ...element, id: index })),
});
const rules = (...elements) => analyzeLayout(facts(...elements)).map((finding) => finding.rule);

test('a tidy screen has no findings, and an empty one is fine', () => {
  assert.deepEqual(rules(), []);
  const button = fact({ control: true, fontSize: 16, rect: { width: 120, height: 48 } });
  assert.deepEqual(rules(button), []);
});

test('a control or text past a screen edge is off-screen, but rounding noise is not', () => {
  const found = analyzeLayout(
    facts(fact({ name: '#play', control: true, outside: { left: 0, right: 30, top: 0, bottom: 0 } })),
  );
  assert.deepEqual(
    found.map((finding) => [finding.rule, finding.element]),
    [['offscreen', '#play']],
  );
  assert.match(found[0].detail, /30px past the right edge/);
  assert.deepEqual(rules(fact({ fontSize: 14, outside: { left: 0, right: 0, top: 0, bottom: 12 } })), ['offscreen']);
  assert.deepEqual(rules(fact({ control: true, outside: { left: 0.5, right: 0, top: 0, bottom: TOLERANCE_PX } })), []);
});

const notchFacts = (...elements) => ({
  ...facts(...elements),
  insets: { top: 0, right: 47, bottom: 21, left: 47 },
});
const box = (left, top, right, bottom) => ({ left, top, right, bottom });

test('controls and text under a notch or cutout are reported with the side and depth', () => {
  const under = fact({ name: '#joystick', control: true, box: box(10, 100, 210, 300) });
  const found = analyzeLayout(notchFacts(under));
  assert.deepEqual(
    found.map((finding) => [finding.rule, finding.element]),
    [['safe-area', '#joystick']],
  );
  assert.match(found[0].detail, /37px into the left safe-area inset \(47px\)/);
  const bottom = fact({ name: '#bark', control: true, box: box(700, 300, 790, 380) });
  assert.match(analyzeLayout(notchFacts(bottom))[0].detail, /11px into the bottom safe-area inset \(21px\)/);
  const right = fact({ name: '#pause', fontSize: 14, box: box(760, 10, 840, 40) });
  assert.match(analyzeLayout(notchFacts(right))[0].detail, /right safe-area inset/);
});

test('inside the insets, with no insets, or touching them exactly, is fine, and text is judged by its glyphs', () => {
  const inside = fact({ control: true, box: box(47, 0, 797, 369) });
  assert.deepEqual(analyzeLayout(notchFacts(inside)), []);
  const edge = fact({ control: true, box: box(10, 0, 100, 50) });
  assert.deepEqual(analyzeLayout(facts(edge)), [], 'a phone with no notch has nothing to clear');
  const wideBlock = fact({ fontSize: 14, box: box(0, 0, 844, 20), textBox: box(60, 0, 200, 20) });
  assert.deepEqual(analyzeLayout(notchFacts(wideBlock)), []);
  const scrolled = fact({ control: true, scrolledOut: true, box: box(0, 0, 20, 20) });
  assert.deepEqual(analyzeLayout(notchFacts(scrolled)), []);
});

test('content cut off by a clipping ancestor is reported with the ancestor named', () => {
  const found = analyzeLayout(
    facts(fact({ name: '#card button', control: true, clipped: { x: 0, y: 18, by: '#card' } })),
  );
  assert.deepEqual(
    found.map((finding) => finding.rule),
    ['clipped'],
  );
  assert.match(found[0].detail, /18px hidden by #card/);
});

test('touch targets under 44 px are reported on either side, text-only items are not', () => {
  assert.equal(MIN_TOUCH_PX, 44);
  assert.deepEqual(rules(fact({ control: true, rect: { width: 43, height: 60 } })), ['touch-target']);
  assert.deepEqual(rules(fact({ control: true, rect: { width: 60, height: 40 } })), ['touch-target']);
  assert.deepEqual(rules(fact({ control: true, rect: { width: 44, height: 44 } })), []);
  assert.deepEqual(rules(fact({ control: false, rect: { width: 10, height: 10 } })), []);
});

test('visible text under 12 px is reported, containers without text are not', () => {
  assert.equal(MIN_TEXT_PX, 12);
  const found = analyzeLayout(facts(fact({ name: '#hint', fontSize: 11.5, text: 'Drag to move' })));
  assert.deepEqual(
    found.map((finding) => finding.rule),
    ['small-text'],
  );
  assert.match(found[0].detail, /11\.5px text "Drag to move"/);
  assert.deepEqual(rules(fact({ fontSize: 12 })), []);
  assert.deepEqual(rules(fact({ fontSize: null })), []);
});

test('vertical overflow is reported for scrollable and cut-off elements and for the page', () => {
  const scroller = fact({
    name: '#modal-card',
    overflowY: { mode: 'scrollable', scrollHeight: 482, clientHeight: 296 },
  });
  const clipped = fact({ name: '.pane', overflowY: { mode: 'cut off', scrollHeight: 120, clientHeight: 100 } });
  const found = analyzeLayout(facts(scroller, clipped));
  assert.deepEqual(
    found.map((finding) => finding.element),
    ['#modal-card', '.pane'],
  );
  assert.match(found[0].detail, /482px tall in 296px \(scrollable\)/);
  assert.match(found[1].detail, /\(cut off\)/);
  const page = analyzeLayout({ ...facts(), page: { mode: 'scrollable', scrollHeight: 500, clientHeight: 390 } });
  assert.deepEqual(page, [{ rule: 'vertical-overflow', element: 'page (html)', detail: page[0].detail }]);
});

test('overlapping controls and text are reported once per pair', () => {
  const a = fact({ name: '#a', control: true, box: { left: 0, top: 0, right: 100, bottom: 50 } });
  const b = fact({ name: '#b', control: true, box: { left: 60, top: 20, right: 160, bottom: 70 } });
  const found = analyzeLayout(facts(a, b));
  assert.equal(found.length, 1);
  assert.deepEqual([found[0].rule, found[0].element], ['overlap', '#a']);
  assert.match(found[0].detail, /overlaps #b by 40px x 30px/);
  const text = fact({ name: '#label', fontSize: 14, box: { left: 50, top: 10, right: 90, bottom: 30 } });
  assert.deepEqual(rules(a, text), ['overlap']);
});

test('text overlaps by its glyphs, not by the row its block spans', () => {
  const button = fact({ name: '#wallet', control: true, box: { left: 400, top: 0, right: 500, bottom: 50 } });
  const wideBlock = {
    name: '.eyebrow',
    fontSize: 14,
    box: { left: 0, top: 10, right: 844, bottom: 30 },
    textBox: { left: 0, top: 10, right: 120, bottom: 30 },
  };
  assert.deepEqual(rules(button, fact(wideBlock)), []);
  assert.deepEqual(rules(button, fact({ ...wideBlock, textBox: { ...wideBlock.textBox, right: 450 } })), ['overlap']);
});

test('items that merely touch, nest, scroll away or sit under a sticky bar do not overlap', () => {
  const left = fact({ control: true, box: { left: 0, top: 0, right: 100, bottom: 50 } });
  const touching = fact({ control: true, box: { left: 100, top: 0, right: 200, bottom: 50 } });
  assert.deepEqual(rules(left, touching), []);
  const outer = fact({ control: true, box: { left: 0, top: 0, right: 100, bottom: 50 } });
  const inner = fact({ fontSize: 14, parent: 0, box: { left: 10, top: 10, right: 90, bottom: 40 } });
  assert.deepEqual(rules(outer, inner), []);
  const away = fact({ control: true, scrolledOut: true, box: { left: 0, top: 0, right: 100, bottom: 50 } });
  assert.deepEqual(rules(left, away), []);
  const sticky = fact({ control: true, sticky: true, box: { left: 0, top: 0, right: 100, bottom: 50 } });
  assert.deepEqual(rules(left, sticky), []);
});

// ---- the in-page collector, driven through a substitute layout engine ---------------------------

/**
 * jsdom has no layout, so each element states its own geometry: data-box="left,top,width,height" (no box means
 * not rendered), data-style='{"overflowY":"auto"}' and data-scroll-height. The collector runs unchanged.
 */
function load(body, { width = 844, height = 390, insets = {} } = {}) {
  const { window } = new JSDOM(`<!doctype html><body>${body}</body>`);
  const { document } = window;
  const defaults = {
    display: 'block',
    visibility: 'visible',
    opacity: '1',
    position: 'static',
    overflowX: 'visible',
    overflowY: 'visible',
    fontSize: '16px',
  };
  for (const element of document.querySelectorAll('*')) {
    const [left, top, w, h] = (element.dataset.box ?? '0,0,0,0').split(',').map(Number);
    const scrollHeight = Number(element.dataset.scrollHeight ?? h);
    element.getBoundingClientRect = () => ({ left, top, right: left + w, bottom: top + h, width: w, height: h });
    Object.defineProperties(element, {
      clientLeft: { value: 0, configurable: true },
      clientTop: { value: 0, configurable: true },
      clientWidth: { value: w, configurable: true },
      clientHeight: { value: h, configurable: true },
      scrollHeight: { value: scrollHeight, configurable: true },
    });
  }
  const stub = {
    innerWidth: width,
    innerHeight: height,
    getComputedStyle: (element) =>
      element.id === 'flock-safe-area-probe'
        ? {
            paddingTop: `${insets.top ?? 0}px`,
            paddingRight: `${insets.right ?? 0}px`,
            paddingBottom: `${insets.bottom ?? 0}px`,
            paddingLeft: `${insets.left ?? 0}px`,
          }
        : { ...defaults, ...JSON.parse(element.dataset.style ?? '{}') },
  };
  const run = () => collectLayoutFacts({ document, window: stub, ignored: IGNORED, tolerance: TOLERANCE_PX });
  return { document, run };
}
const names = (collected) => collected.elements.map((element) => element.name);
const findings = (body, size) => analyzeLayout(load(body, size).run());

test('the collector reads the safe-area insets and leaves no probe behind', () => {
  const insets = { top: 0, left: 47, right: 47, bottom: 21 };
  const { document, run } = load('<button id="b" data-box="10,0,100,50">Go</button>', { insets });
  const collected = run();
  assert.deepEqual(collected.insets, insets);
  assert.equal(document.getElementById('flock-safe-area-probe'), null);
  assert.deepEqual(names(collected), ['#b']);
  assert.deepEqual(load('<p>x</p>').run().insets, { top: 0, right: 0, bottom: 0, left: 0 });
});

test('deliberate failure through the collector: a control under the notch fails and one clear of it passes', () => {
  const body = (left) => `<button id="go" data-box="${left},100,100,50">Go</button>`;
  const notch = { insets: { top: 0, left: 47, right: 47, bottom: 21 } };
  const under = analyzeLayout(load(body(10), notch).run());
  assert.deepEqual(
    under.map((finding) => [finding.rule, finding.element]),
    [['safe-area', '#go']],
  );
  assert.deepEqual(analyzeLayout(load(body(50), notch).run()), []);
  assert.deepEqual(analyzeLayout(load(body(10)).run()), []);
});

test('hidden, inert, transparent, zero-size and screen-reader-only elements are ignored', () => {
  const { run } = load(`
    <button id="shown" data-box="0,0,100,50">Go</button>
    <button id="attr" hidden data-box="0,0,10,10">x</button>
    <div aria-hidden="true"><button id="aria" data-box="0,0,10,10">x</button></div>
    <div inert><button id="inert" data-box="0,0,10,10">x</button></div>
    <button id="invisible" data-box="0,0,10,10" data-style='{"visibility":"hidden"}'>x</button>
    <div data-style='{"opacity":"0"}' data-box="0,0,50,50"><button id="faded" data-box="0,0,10,10">x</button></div>
    <button id="zero">x</button>
    <span id="sr" data-box="0,0,1,1">read me</span>`);
  assert.deepEqual(names(run()), ['#shown']);
});

test('the canvas, the loading overlay, the QA overlay and the modal scrim are skipped', () => {
  const { run } = load(`
    <canvas id="world" data-box="0,0,844,390"></canvas>
    <div id="loading" data-box="0,0,844,390"><p data-box="0,0,10,10">Loading</p></div>
    <button class="qa-toggle" data-box="0,0,10,10">qa</button>
    <section id="qa-panel" data-box="0,0,300,300"><button data-box="0,0,10,10">x</button></section>
    <p id="title" data-box="0,0,100,20">Title</p>`);
  assert.deepEqual(names(run()), ['#title']);
});

test('an open modal hides the screen behind it, and a closed one adds nothing', () => {
  const page = `<button id="behind" data-box="0,0,100,50">Behind</button>
    <div id="modal" data-box="0,0,844,390"><section id="card" data-box="100,10,600,370"><button id="front" data-box="120,20,100,50">Front</button></section></div>`;
  const open = load(page).run();
  assert.equal(open.modalOpen, true);
  assert.deepEqual(names(open), ['#card', '#front']);
  const closed = load(page.replace('id="modal" data-box="0,0,844,390"', 'id="modal"')).run();
  assert.equal(closed.modalOpen, false);
  assert.deepEqual(names(closed), ['#behind']);
});

test('deliberate failures: off-screen, clipped, undersized, tiny, overlapping and overflowing', () => {
  const found = findings(
    `<button id="edge" data-box="800,10,100,50">Edge</button>
     <div id="hider" data-box="0,100,200,40" data-style='{"overflowX":"hidden","overflowY":"hidden"}' data-scroll-height="90">
       <button id="cut" data-box="150,100,100,40">Cut</button>
     </div>
     <button id="small" data-box="0,200,40,40">s</button>
     <p id="fine-print" data-box="0,250,200,14" data-style='{"fontSize":"10px"}'>Fine print</p>
     <button id="a" data-box="300,200,100,50">A</button><button id="b" data-box="350,220,100,50">B</button>`,
  );
  const have = (rule, element) =>
    assert.ok(
      found.some((finding) => finding.rule === rule && finding.element.includes(element)),
      `${rule} ${element}: ${JSON.stringify(found)}`,
    );
  have('offscreen', '#edge');
  have('clipped', '#cut');
  have('vertical-overflow', '#hider');
  have('touch-target', '#small');
  have('small-text', '#fine-print');
  have('overlap', '#a');
  assert.match(found.find((finding) => finding.element === '#hider').detail, /cut off/);
});

test('a horizontal strip may scroll sideways, and a vertical scroller is reported once, not per item', () => {
  const strip = findings(`<div id="strip" data-box="0,0,300,60" data-style='{"overflowX":"auto"}'>
    <button id="far" data-box="500,0,100,60">Far</button><button id="near" data-box="10,0,100,60">Near</button></div>`);
  assert.deepEqual(strip, []);
  const list =
    findings(`<div id="list" data-box="0,0,300,100" data-scroll-height="400" data-style='{"overflowY":"auto"}'>
    <button id="first" data-box="0,0,300,50">One</button><button id="late" data-box="0,300,300,50">Two</button></div>`);
  assert.deepEqual(
    list.map((finding) => [finding.rule, finding.element]),
    [['vertical-overflow', '#list']],
  );
  assert.match(list[0].detail, /400px tall in 100px \(scrollable\)/);
});

test('text scrolled or clipped out of its card is measured only where it can be seen', () => {
  const { document, run } = load(
    '<div data-box="0,0,100,40" data-style=\'{"overflowY":"hidden","overflowX":"hidden"}\' data-scroll-height="80"><p data-box="0,30,100,40">Late</p></div>',
  );
  document.createRange = () => ({
    selectNodeContents() {},
    getClientRects: () => [{ left: 0, top: 30, right: 150, bottom: 70 }],
  });
  const text = run().elements.find((element) => element.text === 'Late');
  assert.deepEqual(text.textBox, { left: 0, top: 30, right: 100, bottom: 40 });
});

test('the collector measures text glyphs when the browser can, and falls back to the box when it cannot', () => {
  const { document, run } = load(
    '<p id="line" data-box="0,0,800,20">Hello</p><button data-box="0,40,100,50">Go</button>',
  );
  assert.equal(run().elements[0].textBox, null);
  document.createRange = () => ({
    selectNodeContents() {},
    getClientRects: () => [
      { left: 0, top: 2, right: 30, bottom: 10 },
      { left: 0, top: 10, right: 45, bottom: 18 },
    ],
  });
  const [line, button] = run().elements;
  assert.deepEqual(line.textBox, { left: 0, top: 2, right: 45, bottom: 18 });
  assert.equal(button.textBox, null, 'controls are measured by their whole box');
});

test('fixed and absolute elements escape ancestors that do not contain them', () => {
  const found = findings(`<div id="box" data-box="0,0,100,100" data-style='{"overflowX":"hidden","overflowY":"hidden"}'>
    <button id="pinned" data-box="400,0,100,50" data-style='{"position":"fixed"}'>Pinned</button>
    <div data-box="0,0,300,300" data-style='{"position":"static"}'>
      <button id="floating" data-box="400,50,100,50" data-style='{"position":"absolute"}'>Floating</button></div></div>`);
  assert.deepEqual(found, []);
});

test('the page itself scrolling or being cut off is reported', () => {
  const tall = (style) => {
    const { document, run } = load('<p id="p" data-box="0,0,100,20">x</p>');
    const root = document.documentElement;
    if (style) root.dataset.style = JSON.stringify(style);
    Object.defineProperties(document, { scrollingElement: { value: root } });
    Object.defineProperties(root, { scrollHeight: { value: 700 }, clientHeight: { value: 390 } });
    return run().page;
  };
  assert.deepEqual(tall(), { mode: 'scrollable', scrollHeight: 700, clientHeight: 390 });
  assert.equal(tall({ overflowY: 'hidden' }).mode, 'cut off');
  assert.equal(load('<p>x</p>').run().page, null);
});

test('the exit code is 0 when clean, 1 on findings and 2 when the tool could not run', () => {
  const clean = { screen: 'landing', viewport: 'a', findings: [] };
  const dirty = { screen: 'kennel', viewport: 'a', findings: [{ rule: 'small-text', element: '#x', detail: 'd' }] };
  assert.equal(exitCodeFor({ results: [clean, clean] }), 0);
  assert.equal(exitCodeFor({ results: [] }), 0);
  assert.equal(exitCodeFor({ results: [clean, dirty] }), 1);
  assert.equal(exitCodeFor({ error: Error('Chrome not found') }), 2);
  assert.equal(
    exitCodeFor({ error: Error('boom'), results: [dirty] }),
    2,
    'a failed run is never reported as findings',
  );
});

// ---- reporting ------------------------------------------------------------------------------------------------

test('the report groups one entry per element, lists each viewport once and flags missing inset emulation', () => {
  const finding = { rule: 'small-text', element: '#hint', detail: '9px text "Hint"; needs at least 12px' };
  const results = [
    { screen: 'landing', viewport: 'a', findings: [finding, finding] },
    { screen: 'landing', viewport: 'b', findings: [finding] },
    { screen: 'kennel', viewport: 'a', findings: [] },
  ];
  const groups = groupFindings(results);
  assert.equal(groups.length, 1);
  assert.deepEqual(
    groups[0].viewports.map((entry) => entry.viewport),
    ['a', 'b'],
  );
  const report = formatReport(results);
  assert.match(report, /Captured 3 screen\/viewport pairs; 3 findings\./);
  assert.match(report, /\| small-text \| 3 \| - \|/);
  assert.match(report, /landing · small-text · #hint\n {2}9px text/);
  assert.ok(!report.includes('WARNING'));
  assert.match(formatReport(results, { insetsSupported: false }), /cannot emulate safe-area insets/);
  assert.match(formatReport([]), /Captured 0 screen\/viewport pairs; 0 findings\./);
});

test('viewport fact collection evaluates against logical child dimensions and DOM', () => {
  const dom = new JSDOM('<iframe id="landscape-game"></iframe>', { runScripts: 'outside-only' });
  const win = dom.window.document.querySelector('iframe').contentWindow;
  win.innerWidth = 800;
  win.innerHeight = 400;
  win.document.body.innerHTML = '<button id="child-button">Play</button>';
  win.getComputedStyle = () => ({
    visibility: 'visible',
    opacity: '1',
    position: 'static',
    overflowX: 'visible',
    overflowY: 'visible',
    fontSize: '16px',
    paddingTop: '0px',
    paddingRight: '0px',
    paddingBottom: '0px',
    paddingLeft: '0px',
  });
  win.document.getElementById('child-button').getBoundingClientRect = () => ({
    left: 10,
    top: 10,
    right: 90,
    bottom: 54,
    width: 80,
    height: 44,
  });
  const facts = dom.window.eval(
    gameExpression(`(${collectLayoutFacts})({ document, window, ignored: [], tolerance: 1 })`),
  );
  assert.ok(JSON.stringify(facts).includes('child-button'));
  assert.ok(!JSON.stringify(facts).includes('landscape-game'));
  dom.window.close();
});
