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
        body: 'const adjectives = ["لطيف", "bonny"], nouns = ["بحر2", "alpaca"], specials = ["!"];',
      });
    }
    return route.fulfill({ path: file });
  });
  await page.goto('https://test.invalid' + path);
  await page.evaluate(() => document.fonts.ready);
  return page;
}

test('Arabic, Latin and mixed passwords follow the visual order of the copied string', async t => {
  const page = await openPage(t, '/ar/');
  await page.setViewportSize({ width: 1440, height: 900 });
  const cases = await page.evaluate(async () => {
    // Compare glyph positions with plain text using the browser's bidi algorithm.
    function visualOrder(el) {
      const glyphs = [];
      const nodes = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      while (nodes.nextNode()) {
        const node = nodes.currentNode;
        for (let i = 0; i < node.length; i++) {
          const range = new Range();
          range.setStart(node, i);
          range.setEnd(node, i + 1);
          glyphs.push([range.getBoundingClientRect().left, node.data[i]]);
        }
      }
      return glyphs.sort((a, b) => a[0] - b[0]).map(g => g[1]).join('');
    }
    const output = document.querySelector('#password');
    const plain = document.createElement('div');
    plain.dir = 'auto';
    document.body.append(plain);
    let copied;
    navigator.clipboard.writeText = async value => { copied = value; };
    const results = [];
    for (const [adjective, noun] of [[1, 1], [0, 1], [1, 0], [0, 0]]) {
      for (const position of [3, 0, 1, 2]) {
        const draws = [adjective, noun, 35, 0, position];
        crypto.getRandomValues = array => {
          array[0] = draws.shift() ?? 1;
          return array;
        };
        document.querySelector('#another').click();
        await document.querySelector('#copy').onclick();
        plain.textContent = copied;
        results.push({
          copied,
          guide: [...document.querySelectorAll('#spell b')].map(el => el.textContent).join(''),
          visual: visualOrder(output),
          expected: visualOrder(plain),
        });
      }
    }
    return results;
  });
  assert.equal(cases[0].copied, 'BonnyAlpaca45!');
  assert.equal(cases[13].copied, '!لطيفبحر245');
  for (const item of cases) {
    assert.equal(item.guide, item.copied);
    assert.equal(item.visual, item.expected, item.copied);
  }
});

test('RTL keeps adjacent digits on one line when the password wraps', async t => {
  const page = await openPage(t, '/ar/');
  const number = await page.evaluate(() => {
    const draws = [0, 0, 35, 0, 0];
    crypto.getRandomValues = array => {
      array[0] = draws.shift();
      return array;
    };
    document.querySelector('#another').click();
    const output = document.querySelector('#password');
    output.style.width = '5ch';
    const digits = output.querySelector('.number');
    return { text: digits.textContent, lines: digits.getClientRects().length };
  });
  assert.deepEqual(number, { text: '245', lines: 1 });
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

test('keyboard selection of a module leads to its Start button', async t => {
  const page = await openPage(t, '/students/');
  await page.locator('.module-card').nth(4).press('Enter');
  assert(await page.locator('#quizStart').evaluate(el => el === document.activeElement));
});

test('keyboard focus follows the next quiz question with its scenario', async t => {
  const page = await openPage(t, '/students/');
  await page.locator('.module-card').nth(4).click();
  await page.locator('#quizStart').click();
  await page.locator('.quiz-option').first().click();
  await page.locator('#quizCheck').click();
  await page.locator('#quizNext').press('Enter');
  const question = page.locator('#quizQuestion');
  assert(await question.evaluate(el => el === document.activeElement));
  assert.equal(await question.getAttribute('aria-describedby'), 'quizScenario');
  assert((await page.locator('#quizScenario').innerText()).trim());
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

test('the sitemap includes every localized Why page and privacy notices name both providers', async t => {
  const page = await openPage(t, '/privacy/');
  const urls = await page.evaluate(async () => {
    const response = await fetch('/sitemap.xml');
    const xml = new DOMParser().parseFromString(await response.text(), 'application/xml');
    if (xml.querySelector('parsererror')) throw new Error('Invalid sitemap XML');
    return [...xml.querySelectorAll('url > loc')].map(el => el.textContent);
  });
  assert.equal(urls.length, new Set(urls).size);
  for (const lang of ['', 'ar', 'de', 'es', 'fr', 'hi', 'id', 'ja', 'pt', 'ru', 'zh-cn']) {
    const root = lang ? '/' + lang + '/' : '/';
    assert(urls.includes('https://tofupass.com' + root + 'why/'), root);
    if (lang) await page.goto('https://test.invalid' + root + 'privacy/');
    assert.match(await page.locator('a[href^="https://haveibeenpwned.com/API/"]').innerText(), /Have I Been Pwned/);
    assert.equal(await page.locator('a[href="https://www.cloudflare.com/"]').innerText(), 'Cloudflare');
  }
});

test('the language menu exposes each visible language name and marks the current selection', async t => {
  const page = await openPage(t, '/ar/');
  await page.locator('[data-language-button]').click();
  const options = page.getByRole('option');
  assert.equal(await options.count(), 11);
  for (const option of await options.all()) {
    const name = await option.locator('.language-option-name').innerText();
    assert.equal(await page.getByRole('option', { name, exact: true }).count(), 1);
    assert.equal(await option.getAttribute('lang'), await option.getAttribute('data-language-code'));
  }
  assert.equal(await page.getByRole('option', { selected: true }).getAttribute('lang'), 'ar');
});

test('stress tester uses local time units and names the breach provider in every language', async t => {
  const page = await openPage(t, '/stresstest/');
  for (const lang of ['', 'ar', 'de', 'es', 'fr', 'hi', 'id', 'ja', 'pt', 'ru', 'zh-cn']) {
    if (lang) await page.goto('https://test.invalid/' + lang + '/stresstest/');
    assert.match(await page.locator('#breachHelp').textContent(), /Have I Been Pwned/);
    assert.match(await page.locator('.stress-privacy p').textContent(), /Have I Been Pwned/);
    const result = await page.evaluate(() => {
      renderResults(2 * 86400, false, 0);
      const time = document.getElementById('time-display').textContent;
      renderResults(0, true, 42);
      return { time, breach: document.getElementById('breach-text').textContent };
    });
    if (lang === 'ar') assert.equal(result.time, 'يومان');
    if (lang === 'ru') assert.equal(result.time, '2 дня');
    assert.notEqual(result.time, '2 d');
    assert(result.breach.includes((42).toLocaleString(await page.locator('html').getAttribute('lang'))));
    assert.doesNotMatch(result.breach, /Found in .* breaches/);
  }
});

test('a revealed Latin password reads left to right on the Arabic stress tester', async t => {
  const page = await openPage(t, '/ar/stresstest/');
  const input = page.locator('#password');
  await input.fill('BonnyAlpaca45!');
  await page.locator('#visBtn').click();
  assert.equal(await input.evaluate(el => getComputedStyle(el).direction), 'ltr');
  assert.equal(await input.inputValue(), 'BonnyAlpaca45!');
  await input.fill('مثال45!');
  assert.equal(await input.evaluate(el => getComputedStyle(el).direction), 'rtl');
});
