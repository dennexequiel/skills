const assert = require('node:assert/strict');
const { readFileSync, mkdtempSync, symlinkSync } = require('node:fs');
const { homedir, tmpdir } = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { spawnSync } = require('node:child_process');
const { createHash } = require('node:crypto');

async function checkFontPicker(page, families) {
  const heading = page.getByRole('combobox', { name: 'Headings' });
  const body = page.getByRole('combobox', { name: 'Body text' });
  const reset = page.locator('#reset-fonts');
  const fonts = page.locator('#fonts');
  const active = page.locator('[data-slide].current');
  const face = locator => locator.evaluate(el => getComputedStyle(el).fontFamily.split(',')[0].replaceAll('"', ''));
  const original = await face(active.locator('h1'));
  await fonts.click();
  for (const field of [heading, body]) {
    assert.deepEqual(await field.evaluate(el => [...el.options].map(option => option.value)), ['', ...families]);
  }
  await heading.selectOption('Source Serif 4');
  await body.selectOption('Source Sans 3');
  await body.press('End');
  assert.equal(await active.getAttribute('data-example'), 'cover', 'Selecting type must not turn pages');
  await body.selectOption('Source Sans 3');
  assert.equal(await face(active.locator('h1')), 'Source Serif 4');
  assert.equal(await face(active.locator('.deck-lead')), 'Source Sans 3');
  assert.equal(await face(page.locator('#meter .thumbnail h1').first()), 'Source Serif 4');
  await page.locator('#browse').click();
  assert.equal(await face(page.locator('#choices .thumbnail h1').first()), 'Source Serif 4');
  await page.locator('#choices').getByRole('button', { name: 'Monochrome Grid', exact: true }).click();
  assert.equal(await face(active.locator('h1')), 'Source Serif 4');
  await body.selectOption('');
  assert.equal(await face(active.locator('.deck-lead')), 'Geist');
  assert.equal(await face(active.locator('h1')), 'Source Serif 4');
  await body.selectOption('Source Sans 3');
  await page.locator('#about').click();
  assert.match(await page.locator('#details .type-note').textContent(), /Source Serif 4.+Source Sans 3/);
  await page.keyboard.press('Escape');

  // Exercise both clipboard outcomes without touching the tester's clipboard.
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
      writeText: async value => { window.copiedPrompt = value; },
    } });
  });
  await page.locator('#copy-prompt').click();
  const prompt = await page.evaluate(() => window.copiedPrompt);
  assert.match(prompt, /Monochrome Grid.+monochrome-grid.+Source Serif 4.+Source Sans 3/);
  await page.evaluate(() => { navigator.clipboard.writeText = async () => { throw new Error('Denied'); }; });
  await page.locator('#copy-prompt').click();
  assert.equal(await page.locator('#prompt textarea').inputValue(), prompt);
  await page.keyboard.press('Escape');
  await heading.selectOption('IBM Plex Mono');
  await body.selectOption('IBM Plex Mono');
  for (const [width, height] of [[320, 640], [391, 820], [571, 680], [667, 375], [708, 720], [1280, 720]]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const clipped = await page.locator('#font-tools button, .font-value, #heading, #toolbar button').evaluateAll(items =>
      items.filter(el => {
        const box = el.getBoundingClientRect();
        return box.left < 0 || box.right > innerWidth || el.scrollWidth > el.clientWidth + 1 ||
          (el.matches('.font-value, #heading') && box.height > 30);
      }).map(el => el.textContent.trim()));
    assert.deepEqual(clipped, [], 'Font controls must fit at ' + width);
  }
  await reset.click();
  assert.equal(await reset.isDisabled(), true);
  assert.equal(await face(active.locator('h1')), 'Geist');
  await page.keyboard.press('Escape');
  assert.equal(await fonts.getAttribute('aria-expanded'), 'false');
  await page.keyboard.press('Home');
  assert.equal(await face(active.locator('h1')), original);
}

async function checkCustomization(page, checker, styleCount, expectedPages) {
  const active = page.locator('[data-slide].current');
  const panel = name => page.locator('#panels').getByRole('radio', { name }).check();
  const select = (id, value) => page.locator('#' + id).selectOption(value);
  const reset = page.getByRole('button', { name: 'Reset all choices' });
  assert.equal(await page.evaluate(() => [...document.body.childNodes].some(
    node => node.nodeType === Node.TEXT_NODE && node.textContent.trim())), false);
  await page.getByRole('button', { name: 'Customize', exact: true }).click();
  await select('heading-font', 'Source Serif 4');
  await panel('Colors');
  await select('palette', '#12634f');
  assert.equal(await active.evaluate(el => getComputedStyle(el.querySelector('h1')).color), 'rgb(18, 99, 79)');
  await page.locator('#brand').fill('#91368d');
  assert.equal(await page.locator('#palette').inputValue(), 'custom');
  await panel('Layout');
  await select('visuals', 'diagram');
  await select('density', 'read');
  await select('format', 'document');
  await select('extra', 'architecture');
  await page.locator('#browse').click();
  assert.ok(await page.getByRole('radio', { name: 'Architecture' }).isChecked());
  await page.locator('#choices').getByRole('button', { name: 'Showcase', exact: true }).click();
  assert.equal(await active.getAttribute('data-example'), 'architecture');
  assert.equal(await page.locator('#meter button').count(), 6);
  assert.match(await active.locator('.reading-note').innerText(), /original/);
  assert.match(await active.locator('h1').evaluate(el => getComputedStyle(el).fontFamily), /Source Serif 4/);
  await page.locator('#copy-prompt').click();
  const text = await page.locator('#prompt textarea').inputValue();
  for (const value of ['Showcase', 'Source Serif 4', 'Geist', '#91368D', 'diagrams', 'reading', 'A4', 'Architecture']) {
    assert.ok(text.includes(value), 'Missing prompt choice: ' + value);
  }
  await page.keyboard.press('Escape');
  for (const [width, height] of [[320, 568], [390, 844], [667, 375], [1280, 900]]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const misses = await page.locator('#font-tools button, .fields:not([hidden]) .font-value, #heading, #status, #controls button').evaluateAll(nodes =>
      nodes.filter(node => {
        const box = node.getBoundingClientRect();
        return box.width && (box.right > innerWidth + 1 || box.left < -1 || box.bottom > innerHeight + 1 ||
          node.scrollWidth > node.clientWidth + 1 || (node.matches('.font-value') && box.height > 30));
      }).map(node => node.textContent.trim()));
    assert.deepEqual(misses, [], 'Customized controls must fit at ' + width);
  }
  await page.emulateMedia({ media: 'print' });
  const view = async (format, density, visuals, extra) => {
    await page.evaluate(settings => {
      for (const [id, value] of Object.entries(settings)) document.getElementById(id).value = value;
      document.getElementById('extra').dispatchEvent(new Event('change'));
    }, { format, density, visuals, extra });
    const report = await page.evaluate(checker);
    assert.ok(report.ok, JSON.stringify({ format, density, visuals, extra, issues: report.issues }));
    assert.equal(await active.getAttribute('data-adapted'), extra);
    const stories = page.locator('[data-slide]:is([data-preset="showcase"], [data-preset="field-notes"])');
    assert.doesNotMatch((await stories.allTextContents()).join(' '), /evening|booking/i);
    const lake = page.locator('[data-slide][data-example="lake"]');
    assert.equal(await lake.locator('h1').textContent(), 'Mirror Lake');
    if (visuals === 'photo') assert.equal(await lake.locator('.sample-art span').textContent(), 'Photo placeholder');
    assert.equal(await page.locator('[data-slide][data-adapted="' + extra + '"]').count(), styleCount);
    assert.equal(await page.locator('[data-slide] .sample-art').count() > 0, visuals !== 'type');
    assert.equal(await page.locator('[data-slide] .reading-note').count() > 0, density === 'read');
  };
  for (const settings of [
    ['document', 'read', 'diagram', 'architecture'], ['portrait', 'live', 'type', 'timeline'],
    ['standard', '', 'photo', 'pricing'], ['', 'read', 'illustration', 'testimonial'],
    ['portrait', 'read', 'photo', 'before-after'], ['document', 'live', 'type', 'walkthrough'],
  ]) await view(...settings);
  await page.emulateMedia({ media: 'screen' });
  await reset.click();
  assert.equal(await page.locator('[data-slide]').count(), expectedPages);
  assert.equal(await page.locator('[data-adapted]').count(), 0);
  assert.equal(await page.locator('#meter button').count(), 5);
  assert.equal(await active.getAttribute('data-preset'), 'showcase');
  assert.equal(await active.getAttribute('data-example'), 'walkthrough');
  assert.equal(await page.locator('[data-palette]').count(), 0);
  await panel('Fonts');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Home');
  await page.setViewportSize({ width: 1280, height: 720 });
}


async function checkFieldNotes(page) {
  const action = page.locator('#bookmark');
  const current = page.locator('[data-slide].current');
  const marked = page.locator('#meter [data-marked]');
  assert.ok(await action.isHidden());
  await page.locator('#browse').click();
  await page.locator('#choices').getByRole('button', { name: 'Field Notes', exact: true }).click();
  assert.equal(await action.innerText(), 'Open guide');
  await current.locator('.guide-book').click();
  assert.equal(await current.locator('h1').textContent(), 'Cedar Ridge');
  assert.equal(await action.innerText(), 'Bookmark page');
  await action.press('Enter');
  assert.equal(await action.innerText(), 'Remove bookmark');
  assert.equal(await marked.count(), 1);
  assert.equal(await page.locator('#meter button[aria-label$=", bookmarked"]').count(), 1);
  assert.equal(await current.evaluate(el => getComputedStyle(el, '::after').transitionDuration), '0s');
  await page.keyboard.press('ArrowRight');
  assert.equal(await current.locator('h1').textContent(), 'Mirror Lake');
  assert.equal(await action.innerText(), 'Return to page 2');
  await page.setViewportSize({ width: 320, height: 568 });
  assert.ok(await action.evaluate(el => el.getBoundingClientRect().bottom <= innerHeight && el.offsetWidth >= 44));
  await action.press('Enter');
  assert.equal(await current.getAttribute('data-example'), 'evidence');
  await action.press('Space');
  assert.equal(await marked.count(), 0);
  assert.equal(await page.locator('#meter button[aria-label$=", bookmarked"]').count(), 0);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.keyboard.press('ArrowRight');
  await action.click();
  await page.locator('#fonts').click();
  await page.locator('#panels').getByRole('radio', { name: 'Layout' }).check();
  await page.locator('#format').selectOption('document');
  await page.locator('#extra').selectOption('timeline');
  assert.deepEqual(await page.locator('[data-slide][data-preset="field-notes"] .folio').allTextContents(), ['02', '03', '04', '05']);
  assert.equal(await action.innerText(), 'Return to page 4');
  await action.click();
  assert.equal(await current.locator('h1').textContent(), 'Mirror Lake');
  await page.emulateMedia({ media: 'print' });
  assert.ok(await action.isHidden());
  assert.equal(await current.evaluate(el => getComputedStyle(el, '::after').content), 'none');
  await page.emulateMedia({ media: 'screen' });
  await page.locator('#reset-fonts').click();
  await page.locator('#panels').getByRole('radio', { name: 'Fonts' }).check();
  await page.keyboard.press('Escape');
  assert.equal(await action.innerText(), 'Remove bookmark');
  await action.click();
  await action.press('Home');
  assert.ok(await action.isHidden());
  assert.ok(await page.locator('#browse').evaluate(el => el === document.activeElement));
}

const diagrams = readFileSync(path.join(__dirname, 'check-diagrams.js'), 'utf8');

async function checkFontPairs(page, families, checker) {
  // Exercise the same controls used on screen, with all pages visible in print mode.
  for (const heading of families) {
    for (const body of families) {
      await page.evaluate(([heading, body]) => {
        for (const [role, value] of [['heading', heading], ['body', body]]) {
          const control = document.querySelector('#' + role + '-font');
          control.value = value;
          control.dispatchEvent(new Event('change', { bubbles: true }));
        }
      }, [heading, body]);
      const result = await page.evaluate(checker);
      assert.ok(result.ok, JSON.stringify({ heading, body, issues: result.issues }));
      const conflicts = await page.evaluate(() => {
        const failures = [];
        for (const title of document.querySelectorAll('[data-slide] .cover-copy h1')) {
          const slide = title.closest('[data-slide]');
          const lines = Math.round(title.offsetHeight / parseFloat(getComputedStyle(title).lineHeight));
          if (lines !== 1 + title.querySelectorAll('br').length) failures.push(slide.dataset.preset);
          if (slide.dataset.preset === 'bold-story' && title.getBoundingClientRect().right - slide.getBoundingClientRect().left > 720) {
            failures.push('Bold Story title touches the sun');
          }
        }
        return failures;
      });
      assert.deepEqual(conflicts, [], heading + ' with ' + body);
      const geometry = await page.evaluate(diagrams);
      assert.deepEqual(geometry.issues, [], heading + ' with ' + body);
    }
  }
  await page.evaluate(() => document.querySelector('#reset-fonts').click());
}

async function main() {
  const [playwrightPath, browserPath] = process.argv.slice(2);
  if (!playwrightPath || !browserPath) throw new Error('Usage: node verify-presets.cjs <playwright-path> <browser-path>');
  const skill = path.resolve(__dirname, '../../skills/prep-that-deck');
  const catalog = JSON.parse(readFileSync(path.join(skill, 'assets/presets.json'), 'utf8'));
  const fontManifest = JSON.parse(readFileSync(path.join(skill, 'assets/fonts/manifest.json'), 'utf8'));
  for (const asset of [...fontManifest.faces, ...fontManifest.licenses]) {
    const bytes = readFileSync(path.join(skill, 'assets/fonts', asset.file));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), asset.sha256, `Font provenance mismatch: ${asset.file}`);
  }
  const iconSources = JSON.parse(readFileSync(path.join(skill, 'assets/icons/phosphor/sources.json'), 'utf8'));
  for (const asset of iconSources) {
    const bytes = readFileSync(path.join(skill, 'assets/icons/phosphor', asset.file));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), asset.sha256, `Icon provenance mismatch: ${asset.file}`);
  }
  const minimumContrast = 4.5;
  const luminance = hex => {
    const channels = hex.slice(1).match(/../g).map(value => parseInt(value, 16) / 255)
      .map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
    return channels.reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
  };
  const contrast = (first, second) => {
    const values = [luminance(first), luminance(second)].sort((a, b) => b - a);
    return (values[0] + 0.05) / (values[1] + 0.05);
  };
  const extendedColorPairs = [];
  for (const preset of catalog.presets) {
    for (const foreground of ['ink', 'muted', 'accent']) {
      for (const background of ['surface', 'tint']) {
        assert.ok(contrast(preset.colors[foreground], preset.colors[background]) >= minimumContrast,
          `${preset.id}: ${foreground} on ${background} must meet ${minimumContrast}:1`);
      }
    }
  }
  for (const preset of catalog.presets) {
    for (const [foreground, background] of preset.contrastPairs || []) {
      const ratio = contrast(preset.colors[foreground], preset.colors[background]);
      assert.ok(ratio >= minimumContrast, `${preset.id}: ${foreground} on ${background} must meet ${minimumContrast}:1`);
      extendedColorPairs.push({ preset: preset.id, foreground, background, ratio });
    }
  }
  const expectedPages = catalog.presets.reduce((total, preset) => total + (preset.previewPages?.length || 3), 0);
  const outputDirectory = mkdtempSync(path.join(tmpdir(), 'presentation-presets-'));
  const generate = args => spawnSync(process.execPath, [path.join(skill, 'scripts/preview-presets.mjs'), ...args], { encoding: 'utf8' });
  const output = path.join(outputDirectory, 'all.html');
  const result = generate(['--output', output]);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).pages, expectedPages);
  const previewHtml = readFileSync(output, 'utf8');
  for (const prefix of ['file://', skill, outputDirectory, homedir() + path.sep]) {
    assert.ok(!previewHtml.includes(prefix), 'Standalone previews must omit machine-specific paths and local file references');
  }
  const alias = path.join(outputDirectory, 'linked.html');
  symlinkSync(output, alias);
  for (const destination of [output, alias]) {
    const collision = generate(['--output', destination, '--presets', 'signal']);
    assert.notEqual(collision.status, 0);
    assert.match(collision.stderr, /already exists/);
    assert.equal(readFileSync(output, 'utf8'), previewHtml);
    assert.ok(!collision.stderr.includes(outputDirectory));
  }
  assert.ok(!result.stdout.includes(outputDirectory) && !result.stdout.includes(skill));
  const subset = generate(['--output', path.join(outputDirectory, 'subset.html'), '--presets', 'technical-notes,editorial-review']);
  assert.equal(subset.status, 0, subset.stderr);
  assert.deepEqual(JSON.parse(subset.stdout).presets, ['technical-notes', 'editorial-review']);
  const extendedSubset = generate(['--output', path.join(outputDirectory, 'signal.html'), '--presets', 'signal']);
  assert.equal(extendedSubset.status, 0, extendedSubset.stderr);
  assert.equal(JSON.parse(extendedSubset.stdout).pages, 5);
  const invalid = generate(['--output', path.join(outputDirectory, 'invalid.html'), '--presets', 'unknown']);
  assert.notEqual(invalid.status, 0);
  assert.match(invalid.stderr, /Unknown presentation preset/);
  assert.notEqual(generate([]).status, 0);
  const { chromium } = require(path.resolve(playwrightPath));
  const browser = await chromium.launch({ executablePath: path.resolve(browserPath), headless: true });
  try {
    const page = await browser.newPage({ offline: true, reducedMotion: 'reduce', viewport: { width: 1280, height: 720 } });
    const externalRequests = [];
    const pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.message));
    await page.route(/^https?:/, route => {
      externalRequests.push(route.request().url());
      return route.abort();
    });

    await page.goto(pathToFileURL(output).href);
    const current = page.locator('[data-slide].current');
    const overview = page.locator('#overview');
    async function checkTiles() {
      const overflow = await overview.locator('#choices button').evaluateAll(tiles =>
        tiles.filter(tile => tile.scrollHeight > tile.clientHeight + 1).map(tile => tile.getAttribute('aria-label')));
      assert.deepEqual(overflow, [], 'The grid must give each preview and its label a full row');
    }
    await current.waitFor({ timeout: 5000 });
    const families = [...new Set(fontManifest.faces.map(face => face.family))].sort();
    const checker = readFileSync(path.join(skill, 'scripts/check-layout.js'), 'utf8');
    await checkFontPicker(page, families);
    await checkCustomization(page, checker, catalog.presets.length, expectedPages);
    await checkFieldNotes(page);
    assert.equal(await current.getAttribute('data-example'), 'cover');
    assert.equal(await current.evaluate(element => getComputedStyle(element).animationName), 'none');
    assert.equal(await page.locator('#previous').isDisabled(), true);
    await page.keyboard.press('ArrowRight');
    assert.equal(await current.getAttribute('data-example'), 'evidence');
    await page.locator('#next').click();
    assert.equal(await current.getAttribute('data-example'), 'decision');
    await page.keyboard.press('End');
    assert.equal(await page.locator('#next').isDisabled(), true);
    await page.keyboard.press('Home');
    assert.equal(await page.locator('#previous').isDisabled(), true);
    await page.locator('#browse').click();
    assert.equal(await overview.isVisible(), true);
    await checkTiles();
    assert.equal(await overview.locator('.thumbnail').count(), catalog.presets.length);
    await overview.getByRole('button', { name: 'Signal', exact: true }).click();
    assert.equal(await current.getAttribute('data-preset'), 'signal');
    await page.locator('#next').click();
    await page.locator('#browse').click();
    assert.equal(await overview.getByRole('radio', { name: 'Evidence' }).isChecked(), true);
    await overview.getByRole('radio', { name: 'Evidence' }).press('ArrowRight');
    assert.equal(await overview.getByRole('radio', { name: 'Decisions' }).isChecked(), true);
    await overview.getByRole('button', { name: 'Signal', exact: true }).click();
    assert.equal(await current.getAttribute('data-example'), 'decision-map');
    await page.locator('#about').click();
    assert.equal(await page.locator('#details .copy h2').textContent(), 'Signal');
    const credits = page.locator('#details .credits');
    await credits.locator(':scope > summary').click();
    const licenses = fontManifest.licenses.map(({ family, file }) => [family, path.join('fonts', file)]);
    licenses.push(['Phosphor Icons', 'icons/phosphor/LICENSE.txt']);
    for (const [name, file] of licenses) {
      const item = credits.locator('details').filter({ has: page.getByText(name, { exact: true }) });
      const source = readFileSync(path.join(skill, 'assets', file), 'utf8');
      assert.equal(await item.locator('pre').textContent(), source.replaceAll('\r\n', '\n'));
    }
    await credits.locator(':scope > summary').click();
    await page.keyboard.press('ArrowRight');
    assert.equal(await current.getAttribute('data-example'), 'decision-map');
    await page.locator('#details form button').click();
    assert.equal(await page.locator('#details').isVisible(), false);
    await page.locator('#meter button').last().click();
    assert.equal(await current.getAttribute('data-example'), 'issues-and-actions');
    await page.keyboard.press('ArrowLeft');
    assert.equal(await page.locator('#meter [aria-current]:focus').count(), 1);
    await page.keyboard.press('ArrowRight');
    const browse = page.locator('#browse');
    for (const [width, height] of [[320, 640], [390, 844], [620, 660], [621, 660], [667, 375], [708, 720], [1280, 720]]) {
      const viewport = { width, height };
      await page.setViewportSize(viewport);
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const slide = await current.boundingBox();
      const top = await page.locator('#toolbar').boundingBox();
      const bottom = await page.locator('#controls').boundingBox();
      assert.ok(slide.width > 0 && slide.x >= -1 && slide.x + slide.width <= viewport.width + 1);
      assert.ok(slide.y >= top.y + top.height - 1 && slide.y + slide.height <= bottom.y + 1);
      const clipped = await page.locator('#toolbar button, #controls button, #status').evaluateAll(controls =>
        controls.filter(control => {
          const rect = control.getBoundingClientRect();
          if (!rect.width) return false;
          const outside = rect.left < 0 || rect.right > innerWidth || rect.top < 0 || rect.bottom > innerHeight;
          const tooSmall = control.matches('button') && (rect.width < 44 || rect.height < 44);
          return outside || tooSmall || control.scrollWidth > control.clientWidth + 1;
        }).map(control => control.id || control.title));
      assert.deepEqual(clipped, [], 'Clipped controls at ' + width);
      if (width === 708) {
        assert.equal(await page.locator('#toolbar strong').isVisible(), true);
        assert.ok(Math.abs(slide.x - top.x) < 1);
        assert.ok(Math.abs(slide.x + slide.width - bottom.x - bottom.width) < 1);
      }
      if (width === 320 || width === 708) {
        await browse.click();
        assert.equal(await overview.getByRole('radio', { name: 'Covers' }).isChecked(), true);
        assert.equal(await overview.evaluate(el => el.scrollWidth <= el.clientWidth), true);
        await checkTiles();
        const grid = overview.locator('#choices');
        const scroll = await grid.evaluate(el => el.scrollTop);
        assert.ok(scroll > 0, 'The selected style should be in view');
        await overview.getByRole('radio', { name: 'Evidence' }).check();
        assert.equal(await grid.evaluate(el => el.scrollTop), scroll);
        await page.keyboard.press('Escape');
        assert.equal(await browse.evaluate(el => el === document.activeElement), true);
      }
    }
    await browse.click();
    await overview.getByRole('button', { name: catalog.presets[1].name, exact: true }).click();
    assert.equal(await current.getAttribute('data-preset'), catalog.presets[1].id);
    assert.equal(await current.getAttribute('data-example'), 'cover');
    assert.equal(await page.locator('#heading').textContent(), catalog.presets[1].name);
    assert.equal(await page.locator('#meter .thumbnail').count(), 3);
    await page.emulateMedia({ media: 'print' });
    await page.evaluate(async faces => {
      await Promise.all(faces.map(face => document.fonts.load(`${face.weight} 24px "${face.family}"`)));
      await document.fonts.ready;
    }, fontManifest.faces);
    await checkFontPairs(page, families, checker);
    const report = await page.evaluate(checker);
    assert.equal(report.pages, expectedPages);
    assert.equal(report.ok, true, JSON.stringify(report));
    assert.deepEqual(externalRequests, [], 'Preview must render without external asset requests');
    const signalExamples = await page.locator('[data-slide][data-preset="signal"]').evaluateAll(slides => slides.map(slide => slide.dataset.example));
    assert.deepEqual(signalExamples, catalog.presets.find(preset => preset.id === 'signal').previewPages);
    const iconChecks = await page.evaluate(() => [...new Set([...document.querySelectorAll('[data-slide]')].map(slide => slide.dataset.preset))].map(preset => {
      const icons = [...document.querySelectorAll(`[data-slide][data-preset="${preset}"] svg[data-icon]`)];
      return { preset, icons: icons.map(icon => {
        const rect = icon.getBoundingClientRect();
        return { name: icon.dataset.icon, width: rect.width, height: rect.height, hiddenFromAssistiveTech: icon.getAttribute('aria-hidden') === 'true' };
      }) };
    }));
    for (const preset of iconChecks) {
      assert.ok(preset.icons.length > 0, `${preset.preset}: sample must demonstrate a contextual Phosphor icon`);
      for (const icon of preset.icons) {
        assert.ok(icon.name.startsWith('phosphor:'), `${preset.preset}: unexpected preview icon family`);
        assert.ok(icon.width >= 16 && icon.height >= 16, `${preset.preset}: icon is too small or invisible`);
        assert.ok(icon.hiddenFromAssistiveTech, `${preset.preset}: redundant icon must not duplicate its adjacent text label`);
      }
    }
    const { issues, stepperGeometry } = await page.evaluate(diagrams);
    assert.deepEqual(issues, []);

    const cdp = await page.context().newCDPSession(page);
    await cdp.send('DOM.enable');
    await cdp.send('CSS.enable');
    const { root } = await cdp.send('DOM.getDocument');
    const fontChecks = [];
    for (const preset of catalog.presets) {
      const selectedFamilies = [preset.fonts.heading[0], preset.fonts.body[0]];
      const selectedFaces = fontManifest.faces.filter(face => selectedFamilies.includes(face.family));
      const allowed = new Set(selectedFaces.flatMap(face => face.platformFamilies));
      const selector = `[data-slide][data-preset="${preset.id}"] :is(h1,h2,p,li)`;
      const { nodeIds } = await cdp.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector });
      assert.ok(nodeIds.length > 0, `Missing sample typography: ${preset.id}`);
      const observed = new Set();
      for (const nodeId of nodeIds) {
        const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId });
        for (const font of fonts.filter(item => item.glyphCount > 0)) {
          assert.ok(font.isCustomFont, `${preset.id}: fallback font ${font.familyName}`);
          assert.ok(allowed.has(font.familyName), `${preset.id}: unexpected font ${font.familyName}`);
          observed.add(font.familyName);
        }
      }
      const headingNames = selectedFaces.filter(face => face.family === preset.fonts.heading[0]).flatMap(face => face.platformFamilies);
      assert.ok(headingNames.some(name => observed.has(name)), `Heading font is not rendered: ${preset.id}`);
      fontChecks.push({ preset: preset.id, renderedFamilies: [...observed] });
    }
    await cdp.detach();
    const pdfPath = path.join(outputDirectory, 'presets.pdf');
    await page.pdf({ path: pdfPath, preferCSSPageSize: true, printBackground: true, displayHeaderFooter: false, tagged: true });
    const pdfInfo = spawnSync('pdfinfo', [pdfPath], { encoding: 'utf8' });
    assert.equal(pdfInfo.status, 0, `PDF pagination check requires existing pdfinfo: ${pdfInfo.error?.message ?? pdfInfo.stderr}`);
    const pdfPages = Number(pdfInfo.stdout.match(/^Pages:\s+(\d+)/m)?.[1]);
    assert.equal(pdfPages, report.pages, 'Exported PDF page count must match the intended slides');
    await page.screenshot({ path: path.join(outputDirectory, 'presets.png'), fullPage: true });
    assert.deepEqual(pageErrors, []);
    assert.deepEqual(externalRequests, []);
    console.log(JSON.stringify({ outputDirectory, fontPairs: families.length ** 2, colorPairs: catalog.presets.length * 6, extendedColorPairs, layout: report, pdfPages, fontChecks, iconChecks, externalRequests, stepperGeometry }));
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
