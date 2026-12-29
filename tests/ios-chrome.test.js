import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

test('installed app draws the meadow behind the status bar with consistent flat launch chrome', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const document = new JSDOM(html).window.document;
  const manifest = JSON.parse(readFileSync(new URL('../public/site.webmanifest', import.meta.url), 'utf8'));
  const meta = (name) => {
    const matches = document.querySelectorAll(`meta[name="${name}"]`);
    assert.equal(matches.length, 1, `${name} must have one unambiguous value`);
    return matches[0].content;
  };

  assert.equal(meta('apple-mobile-web-app-capable'), 'yes');
  assert.equal(meta('apple-mobile-web-app-status-bar-style'), 'black-translucent');
  assert.equal(meta('theme-color'), manifest.theme_color);
  assert.equal(manifest.theme_color, manifest.background_color);
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.scope, './');
  assert.equal(manifest.start_url, './');
  assert.match(meta('viewport'), /viewport-fit=cover/);
  const css = readFileSync(new URL('../src/ui/style.css', import.meta.url), 'utf8');
  assert.match(css, /env\(safe-area-inset-top\)/);
  assert.match(css, /env\(safe-area-inset-bottom\)/);
});

test('pre-bootstrap portrait coverage is scoped to standalone and leaves splash safe areas intact', () => {
  const css = readFileSync(new URL('../src/ui/landscape-viewport.css', import.meta.url), 'utf8');
  const dom = new JSDOM(`<style>${css}</style><body></body>`);
  const rules = [...dom.window.document.styleSheets[0].cssRules];
  const installed = rules.find((rule) => rule.conditionText?.includes('display-mode: standalone'));
  assert.ok(installed.conditionText.includes('aspect-ratio < 1/1'), 'landscape and browser sizing stay unchanged');
  const root = [...installed.cssRules].find((rule) => rule.selectorText === 'html');
  assert.equal(root.style.getPropertyValue('min-height'), '100vh', 'splash root reaches beyond the short iOS window');
  const paint = [...installed.cssRules].find((rule) => rule.selectorText?.replace(/\s/g, '') === 'html,body');
  const manifest = JSON.parse(readFileSync(new URL('../public/site.webmanifest', import.meta.url), 'utf8'));
  assert.ok(paint, 'both root and body receive the pre-token meadow backstop');
  assert.equal(paint.style.background, `var(--meadow, ${manifest.background_color})`);
  const portrait = rules.find((rule) => rule.conditionText === '(aspect-ratio < 1/1)');
  const splash = [...portrait.cssRules].find((rule) => rule.selectorText === 'body > #loading');
  for (const [logical, physical] of [
    ['top', 'right'],
    ['right', 'bottom'],
    ['bottom', 'left'],
    ['left', 'top'],
  ])
    assert.equal(splash.style.getPropertyValue(`--safe-${logical}`), `env(safe-area-inset-${physical}, 0px)`);
  dom.window.close();
});
