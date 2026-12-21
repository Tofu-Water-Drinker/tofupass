import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { resolve, sep } from 'node:path';
import { chromium } from 'playwright-core';

let browser;
before(async () => {
  browser = await chromium.launch(process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : { channel: 'chrome' });
});
after(async () => browser?.close());

async function openPage(t, path) {
  const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 390, height: 844 } });
  t.after(() => page.close());
  page.setDefaultTimeout(3000);
  // Serve only local build output. Fixtures never touch production lists or the system clipboard.
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    const file = resolve('_site', '.' + url.pathname + (url.pathname.endsWith('/') ? 'index.html' : ''));
    if (url.origin !== 'https://test.invalid' || !file.startsWith(resolve('_site') + sep)) return route.abort();
    if (/\/wordlists(-ar)?\.js$/.test(url.pathname)) {
      return route.fulfill({
        contentType: 'application/javascript',
        body: 'const adjectives = ["لطيف"], nouns = ["بحر2"], specials = ["!"];',
      });
    }
    return route.fulfill({ path: file });
  });
  await page.goto('https://test.invalid' + path);
  await page.evaluate(() => document.fonts.ready);
  return page;
}

test('Arabic digit positions match the guide and clipboard across a word boundary', async t => {
  const page = await openPage(t, '/ar/');
  const result = await page.evaluate(() => {
    // Force the number 45 after the noun بحر2, with the symbol at the start.
    const draws = [0, 0, 35, 0, 0];
    crypto.getRandomValues = array => {
      array[0] = draws.shift();
      return array;
    };
    let copied;
    navigator.clipboard.writeText = async value => { copied = value; };
    document.querySelector('#another').click();
    document.querySelector('#copy').click();
    const output = document.querySelector('#password');
    const digits = [];
    const nodes = document.createTreeWalker(output, NodeFilter.SHOW_TEXT);
    while (nodes.nextNode()) {
      const node = nodes.currentNode;
      for (const match of node.data.matchAll(/\d/g)) {
        const range = new Range();
        range.setStart(node, match.index);
        range.setEnd(node, match.index + 1);
        digits.push([range.getBoundingClientRect().left, match[0]]);
      }
    }
    return {
      visual: digits.sort((a, b) => a[0] - b[0]).map(d => d[1]).join(''),
      guide: [...document.querySelectorAll('#spell b')].map(el => el.textContent).join(''),
      copied,
    };
  });
  assert.equal(result.copied, '!لطيفبحر245');
  assert.equal(result.guide, result.copied);
  assert.equal(result.visual, '245');
});

for (const prefix of ['/', '/ar/']) {
  test(prefix + 'passphrases warns if an earlier clipboard write finishes last', async t => {
    const page = await openPage(t, prefix + 'passphrases/');
    await page.evaluate(() => {
      const writes = [];
      navigator.clipboard.writeText = value => new Promise(resolve => {
        writes.push(() => { window.lastWrite = value; resolve(); });
      });
      window.finish = index => writes[index]();
    });
    const display = page.locator('#passphraseDisplay');
    const panel = page.locator('#passphrasePanel');
    const first = await display.textContent();
    await panel.click();
    await page.locator('[data-count="8"]').click();
    assert.notEqual(await display.textContent(), first);
    await panel.click();
    await page.evaluate(() => window.finish(1));
    assert(await panel.evaluate(el => el.classList.contains('copied')));
    await page.evaluate(() => window.finish(0));
    assert.equal(await page.evaluate(() => window.lastWrite), first);
    assert.equal(await panel.evaluate(el => el.classList.contains('copied')), false);
    const warning = prefix === '/' ? 'Previous passphrase copied.' : 'تم نسخ عبارة المرور السابقة.';
    assert.equal(await page.locator('#passphraseHint').textContent(), warning);
    await page.waitForFunction(msg => document.querySelector('#passphraseStatus').textContent === msg, warning);
  });
}

test('keyboard focus follows the next quiz question', async t => {
  const page = await openPage(t, '/students/');
  await page.locator('#quizStart').click();
  await page.locator('.quiz-option').first().click();
  await page.locator('#quizCheck').click();
  await page.locator('#quizNext').press('Enter');
  await page.keyboard.press('Tab');
  assert(await page.locator('.quiz-option').first().evaluate(el => el === document.activeElement));
});

test('a synchronous clipboard error still offers manual passphrase copying', async t => {
  const page = await openPage(t, '/passphrases/');
  await page.evaluate(() => {
    navigator.clipboard.writeText = () => { throw new Error('Clipboard unavailable'); };
    document.execCommand = () => false;
  });
  await page.locator('#passphrasePanel').click();
  assert.match(await page.locator('#passphraseHint').innerText(), /Copy failed/);
  assert.equal(await page.evaluate(() => getSelection().toString()), await page.locator('#passphraseDisplay').textContent());
});

test('Miso stays clear of footer text and links in both directions', async t => {
  for (const path of ['/', '/ar/']) {
    const page = await openPage(t, path);
    for (const width of [390, 405, 500, 700, 701]) {
      await page.setViewportSize({ width, height: 844 });
      await page.locator('.site-footer').scrollIntoViewIfNeeded();
      const overlaps = await page.locator('.footer-miso').evaluate(async image => {
        await image.decode();
        const box = image.getBoundingClientRect();
        return [...document.querySelectorAll('.site-footer a, .footer-trust, .footer-credit')].some(el => {
          const rect = el.getBoundingClientRect();
          return rect.left < box.right && rect.right > box.left && rect.top < box.bottom && rect.bottom > box.top;
        });
      });
      assert.equal(overlaps, false, path + ' at ' + width + 'px');
    }
  }
});

test('translated quizzes preserve the variables used for questions, answers and scores', async t => {
  const required = {
    passedSummary: ['passed', 'total'],
    progress: ['current', 'total'],
    passInstruction: ['needed', 'total'],
    moduleKickerOf: ['kicker', 'total'],
    questionTitle: ['title', 'number'],
    yourAnswer: ['answer'],
    bestAnswer: ['answer'],
    passedBadge: ['passed', 'total'],
    overallGrade: ['grade'],
    date: ['date'],
  };
  for (const lang of ['ar', 'de', 'es', 'fr', 'hi', 'id', 'ja', 'pt', 'ru', 'zh-cn']) {
    const page = await openPage(t, '/' + lang + '/students/');
    const labels = await page.evaluate(() => window.tofupassStudentTestLocale.text);
    for (const [key, fields] of Object.entries(required)) {
      const actual = Array.from(labels[key].matchAll(/\{([^}]+)\}/g), match => match[1]);
      assert.deepEqual(actual.sort(), [...fields].sort(), lang + ' ' + key);
    }
  }
});
