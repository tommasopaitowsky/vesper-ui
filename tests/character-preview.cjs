const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { mkdirSync } = require('node:fs');

const base = process.env.VESPER_TEST_URL || 'http://127.0.0.1:3000';
const route = `${base}/preview/character/`;
const snapshot = page => page.evaluate(() => window.vesperCharacterDemo.snapshot());

(async () => {
  mkdirSync('artifacts', { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.VESPER_CHROMIUM || '/usr/bin/chromium',
    headless: true, args: ['--no-sandbox']
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1080 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    page.on('response', response => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
    await page.goto(route);
    await page.locator('#character-name').waitFor();
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await page.locator('.inspiration').getAttribute('aria-pressed'), 'true');
    const bounds = await page.locator('.name-line').evaluate(node => {
      const name = node.querySelector('h1').getBoundingClientRect();
      const star = node.querySelector('button').getBoundingClientRect();
      return { nameRight: name.right, starLeft: star.left, difference: Math.abs(name.y - star.y) };
    });
    assert(bounds.starLeft > bounds.nameRight && bounds.difference < 30, 'Inspiration is beside the name');
    assert.equal(await page.locator('.hero [data-derived="initiative"]').textContent(), '+4');
    assert.equal(await page.locator('.resource-footer .initiative-badge').count(), 0);
    await page.locator('#quick-hp').fill('28');
    await page.locator('#quick-hp').press('Enter');
    assert.equal((await snapshot(page)).character.hp.value, 28);
    assert.equal((await snapshot(page)).editing, false);
    assert.equal(await page.locator('.hp-line [data-hp-fill]').evaluate(node => Math.round(parseFloat(node.style.width))), 64);
    await page.reload();
    assert.equal(await page.locator('#quick-hp').inputValue(), '28');
    for (const invalid of ['', '-1', '45', '3.5']) {
      await page.locator('#quick-hp').fill(invalid);
      await page.locator('#quick-hp').press('Enter');
      assert.equal((await snapshot(page)).character.hp.value, 28, `Reject invalid quick HP: ${invalid}`);
      assert.equal(await page.locator('#quick-hp').inputValue(), '28');
    }
    await page.locator('#quick-hp').fill('10');
    await page.locator('#quick-hp').press('Escape');
    assert.equal((await snapshot(page)).character.hp.value, 28);
    await page.locator('#quick-hp').fill('36');
    await page.locator('[data-tab="spells"]').click();
    assert.equal((await snapshot(page)).character.hp.value, 36);
    assert.equal((await snapshot(page)).tab, 'spells', 'Saving HP on blur does not swallow the next click');
    assert.equal(await page.locator('.hero .initiative-badge').isVisible(), true);
    await page.locator('[data-tab="character"]').click();
    await page.locator('.inspiration').click();
    await page.reload();
    assert.equal(await page.locator('.inspiration').getAttribute('aria-pressed'), 'false');
    await page.locator('.inspiration').click();

    await page.locator('[data-action="edit"]').click();
    await page.locator('[data-field="name"]').fill('Elara dei sentieri');
    await page.locator('[data-field="scores.dex"]').fill('20');
    assert.equal(await page.locator('[data-derived="ac"]').textContent(), '17');
    assert.equal(await page.locator('.hero [data-derived="initiative"]').textContent(), '+5');
    assert.equal(await page.locator('[data-skill-output="stealth"]').textContent(), '+8');
    await page.locator('[data-action="save"]').click();
    await page.reload();
    assert.equal(await page.locator('#character-name').textContent(), 'Elara dei sentieri');
    assert.equal((await snapshot(page)).character.scores.dex, 20);
    assert.equal(await page.locator('.hero [data-derived="initiative"]').textContent(), '+5');

    await page.locator('[data-action="edit"]').click();
    await page.locator('[data-field="name"]').fill('Bozza non salvata');
    await page.locator('.inspiration').click();
    await page.locator('[data-action="cancel-edit"]').click();
    await page.locator('#confirm button[value="stay"]').click();
    assert.equal((await snapshot(page)).editing, true);
    await page.locator('[data-action="cancel-edit"]').click();
    await page.locator('#confirm button[value="discard"]').click();
    assert.equal((await snapshot(page)).character.name, 'Elara dei sentieri');
    assert.equal((await snapshot(page)).character.inspiration, true);

    await page.locator('[data-action="edit"]').click();
    await page.locator('[data-tab="resources"]').click();
    await page.locator('[data-field="hp.value"]').fill('99');
    await page.locator('[data-action="save"]').click();
    assert.match(await page.locator('#form-error').textContent(), /massimo/);
    assert.equal((await snapshot(page)).editing, true);
    await page.locator('[data-field="hp.value"]').fill('40');
    await page.locator('[data-field="slots.1"]').fill('5');
    await page.locator('[data-action="save"]').click();
    assert.match(await page.locator('#form-error').textContent(), /slot/);
    await page.locator('[data-field="slots.1"]').fill('3');
    await page.locator('[data-tab="story"]').click();
    await page.locator('[data-field="biography"]').fill('<img src=x onerror="window.demoXss=true">');
    await page.locator('[data-action="save"]').click();
    await page.locator('[data-tab="story"]').click();
    assert.match(await page.locator('.story-text').textContent(), /<img/);
    assert.equal(await page.locator('.story-text img').count(), 0);
    assert.equal(await page.evaluate(() => window.demoXss), undefined);

    await page.locator('[data-tab="spells"]').click();
    await page.locator('#spell-query').fill('cure');
    assert.equal(await page.locator('#spell-results [data-spell]').count(), 0);
    await page.locator('#spell-query').fill('cura');
    assert.equal(await page.locator('#spell-results [data-spell]').count(), 1);
    await page.locator('[data-spell="cure"]').click();
    await page.locator('#detail-actions button').filter({ hasText: 'Usa uno slot' }).click();
    assert.equal((await snapshot(page)).character.slots[1], 2);
    await page.locator('#spell-query').fill('');
    await page.locator('[data-spell-level="2"]').click();
    assert.equal(await page.locator('#spell-results [data-spell]').count(), 2);

    await page.locator('[data-tab="character"]').click();
    await page.locator('[data-attack="bow"]').click();
    assert.match(await page.locator('#detail-body').textContent(), /Tiro dimostrativo/);
    await page.locator('#detail-actions button').filter({ hasText: 'Tira danni' }).click();
    assert.equal(await page.locator('#detail-title').textContent(), 'Danni dimostrativi');
    await page.locator('#detail [data-close-dialog]').click();

    await page.locator('[data-tab="equipment"]').click();
    await page.locator('[data-equip="armor"]').click();
    await page.locator('[data-tab="character"]').click();
    assert.equal(await page.locator('.core-stats .stat-value').first().textContent(), '15');
    await page.locator('#settings-button').click();
    await page.locator('#world-enabled').uncheck();
    assert.equal(await page.locator('.legacy-sheet').count(), 1);
    assert.equal(await page.locator('[data-preference="vesper"]').isDisabled(), true);
    assert.equal((await snapshot(page)).settings.preference, 'vesper');
    await page.locator('#world-enabled').check();
    await page.locator('[data-preference="legacy"]').click();
    assert.equal(await page.locator('.legacy-sheet').count(), 1);
    await page.locator('[data-preference="vesper"]').click();
    await page.locator('[data-settings-page="demo"]').click();
    await page.locator('#demo-role').selectOption('observer');
    await page.locator('[data-settings-page="sheets"]').click();
    assert.equal(await page.locator('#world-enabled').isDisabled(), true);
    await page.locator('#settings .dialog-footer [data-close-dialog]').click();
    assert.equal(await page.locator('[data-action="edit"]').isDisabled(), true);
    assert.equal(await page.locator('.inspiration').isDisabled(), true);
    assert.equal(await page.locator('#quick-hp').isEditable(), false);
    assert.equal(await page.locator('[data-action="long-rest"]').count(), 0);
    await page.locator('#settings-button').click();
    await page.locator('[data-settings-page="demo"]').click();
    await page.locator('#demo-role').selectOption('player');
    await page.locator('#settings .dialog-footer [data-close-dialog]').click();
    assert.equal(await page.locator('[data-action="edit"]').isEnabled(), true);
    assert.equal(await page.locator('#quick-hp').isEditable(), true);

    // Restore the original example before recording the layouts.
    await page.locator('#settings-button').click();
    await page.locator('#reset-demo').click();
    await page.screenshot({ path: 'artifacts/character-demo-desktop.png', fullPage: true });
    await page.locator('[data-action="edit"]').click();
    await page.screenshot({ path: 'artifacts/character-demo-edit.png', fullPage: true });
    await page.locator('[data-action="cancel-edit"]').click();
    for (const [label, width, height] of [['laptop', 1024, 768], ['tablet', 768, 1024], ['phone', 390, 844], ['landscape', 1024, 600]]) {
      await page.setViewportSize({ width, height });
      const overflow = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth, viewport: innerWidth, panel: document.querySelector('.sheet-body').scrollWidth, panelWidth: document.querySelector('.sheet-body').clientWidth }));
      assert(overflow.doc <= overflow.viewport && overflow.panel <= overflow.panelWidth + 1, `${label}: no horizontal overflow ${JSON.stringify(overflow)}`);
      assert(await page.locator('.inspiration').isVisible(), `${label}: inspiration visible`);
      const initiative = await page.locator('.hero .initiative-badge').boundingBox();
      const sheetTabs = await page.locator('.sheet-tabs').boundingBox();
      assert(initiative.y >= 0 && initiative.y + initiative.height <= sheetTabs.y, `${label}: initiative remains above tabs`);
      await page.screenshot({ path: `artifacts/character-demo-${label}.png`, fullPage: true });
      await page.locator('[data-action="edit"]').click();
      await page.locator('[data-field="name"]').fill('Prova tablet');
      await page.locator('[data-action="save"]').click();
      assert.equal(await page.locator('#character-name').textContent(), 'Prova tablet');
    }
    const fonts = await page.evaluate(() => ({ body: getComputedStyle(document.body).fontFamily, heading: getComputedStyle(document.querySelector('h1')).fontFamily }));
    assert.match(fonts.body, /Vesper Sans/);
    assert.match(fonts.heading, /Vesper Serif/);
    assert.deepEqual(errors, []);
    const touch = await browser.newContext({ viewport: { width: 768, height: 1024 }, hasTouch: true, isMobile: true });
    const tablet = await touch.newPage();
    await tablet.goto(route);
    await tablet.locator('.inspiration').tap();
    assert.equal(await tablet.locator('.inspiration').getAttribute('aria-pressed'), 'false');
    await tablet.locator('#quick-hp').tap();
    await tablet.locator('#quick-hp').fill('18');
    await tablet.locator('[data-tab="spells"]').tap();
    assert.equal((await snapshot(tablet)).character.hp.value, 18);
    assert.equal((await snapshot(tablet)).editing, false);
    assert.equal((await snapshot(tablet)).tab, 'spells');
    assert.equal(await tablet.locator('.hero .initiative-badge').isVisible(), true);
    await tablet.locator('[data-action="edit"]').tap();
    await tablet.locator('[data-field="name"]').fill('Elara · prova touch');
    await tablet.locator('[data-action="save"]').tap();
    assert.equal((await snapshot(tablet)).character.name, 'Elara · prova touch');
    await touch.close();
    console.log('Character demo: quick HP, initiative header, navigation, persistence, drafts, validation, permissions, inspiration, rolls, touch and 5 layouts passed.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
