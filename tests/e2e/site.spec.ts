import { expect, test, type Page } from '@playwright/test';

declare global { interface Window { frms: number } }

const hub = 'https://github.com/x6x3';

async function setl(page: Page) {
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => document.fonts.ready);
}

const focd = (page: Page) => page.evaluate(() => {
  const el = document.activeElement;
  return el?.id ? `#${el.id}` : `${el?.getAttribute('href') ?? el?.tagName} ${el?.textContent}`;
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the whole page can be read', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ali Al-Sharif');
    for (const id of ['#main', '#about', '#languages', '#practice', '#work']) await expect(page.locator(id)).toBeVisible();
    const pars = page.locator('main p');
    expect(await pars.count()).toBeGreaterThan(5);
    for (const p of await pars.all()) await expect(p).toBeVisible();
    await expect(page.locator(`a[href="${hub}"]`).first()).toBeVisible();
    await expect(page.locator('.hero picture img')).toBeVisible();
    await expect(page.locator('#languages pre')).not.toHaveCount(0);
    await expect(page.locator('canvas')).toHaveCount(0);
  });
});

test('the first Tab reaches the skip link, which moves into the content', async ({ page }) => {
  await page.goto('/');
  await setl(page);
  await page.keyboard.press('Tab');
  const skip = page.locator('.skip-link');
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#main$/);
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => !!document.activeElement?.closest('main'))).toBe(true);
});

test('Tab follows reading order and Shift+Tab returns', async ({ page }) => {
  await page.goto('/');
  await setl(page);
  const tot = await page.locator('a[href]:visible, button:visible').count();
  const tops: number[] = [], seen: string[] = [];
  for (let i = 0; i < tot; i++) {
    await page.keyboard.press('Tab');
    seen.push(await focd(page));
    const ring = await page.evaluate(() => {
      const el = document.activeElement!, box = el.getBoundingClientRect(), s = getComputedStyle(el);
      return { top: box.top + scrollY, fxd: !!el.closest('.site-header, .skip-link'), path: s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2 };
    });
    expect(ring.path, `focus ring on ${seen.at(-1)}`).toBe(true);
    if (!ring.fxd) tops.push(ring.top);
  }
  expect(tops).toEqual(tops.toSorted((a, b) => a - b));
  for (const want of seen.slice(0, -1).reverse()) {
    await page.keyboard.press('Shift+Tab');
    expect(await focd(page)).toBe(want);
  }
});

test('the opening leads to the work', async ({ page }) => {
  await page.goto('/');
  await setl(page);
  await page.locator('.hero a[href="#work"]').click();
  await expect(page).toHaveURL(/#work$/);
  await expect(page.locator('#work h2')).toBeInViewport();
});

test('anchors keep the address and history', async ({ page }) => {
  await page.goto('/');
  await setl(page);
  const link = page.locator('.hero a[href="#languages"]');
  await link.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#languages$/);
  await expect(page.locator('#languages h2')).toBeInViewport();
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toBeInViewport();
  await page.goForward();
  await expect(page.locator('#languages h2')).toBeInViewport();
});

for (const w of [390, 1440]) {
  test(`a fresh visit to #practice shows its heading at ${w}px`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: 844 });
    await page.goto('/#practice');
    await setl(page);
    const head = page.locator('#practice h2');
    await expect(head).toBeInViewport({ ratio: 0.98 });
    const covd = await head.evaluate(el => {
      const r = el.getBoundingClientRect();
      const top = document.elementFromPoint(r.left + 10, r.top + r.height / 2);
      return !(top && (el.contains(top) || top.contains(el)));
    });
    expect(covd).toBe(false);
  });
}

for (const w of [320, 390, 768, 1024, 1440]) {
  test(`nothing overflows at ${w}px`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: 800 });
    await page.goto('/');
    await setl(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(w);
    const away = await page.locator('main :is(h1, h2, h3, p, a, button), .site-header a, .site-footer a').evaluateAll(els => els
      .filter(el => { for (let e: Element | null = el; e; e = e.parentElement) if (+getComputedStyle(e).opacity < 0.02) return false; return !el.closest('[aria-hidden=true], .found-name'); })
      .filter(el => { const r = el.getBoundingClientRect(); return r.width > 0 && (r.left < 0 || r.right > innerWidth + 0.5); })
      .map(el => el.textContent));
    expect(away).toEqual([]);
  });
}

test('reduced motion keeps the content and a still page', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#practice');
  await setl(page);
  await expect(page.locator('#practice h2')).toBeInViewport();
  await page.waitForTimeout(400);
  const prev = await page.screenshot();
  await page.waitForTimeout(400);
  expect((await page.screenshot()).equals(prev)).toBe(true);
  expect(await page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').length)).toBe(0);
  await expect(page.locator('.hero canvas')).toHaveCount(0);
});

test('forced colors keep text, links and focus visible', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto('/');
  await setl(page);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const link = page.locator('.hero a').first();
  await link.focus();
  const sty = await link.evaluate(el => {
    const s = getComputedStyle(el), body = getComputedStyle(document.body);
    return { text: s.color, back: body.backgroundColor, path: s.outlineStyle };
  });
  expect(sty.text).not.toBe(sty.back);
  expect(sty.path).not.toBe('none');
});

test('the page is quiet: no errors, same-origin requests, one canvas', async ({ page, baseURL: base }) => {
  const bads: string[] = [], cnvs: number[] = [];
  page.on('console', m => { if (['error', 'warning'].includes(m.type())) bads.push(m.text()); });
  page.on('pageerror', e => bads.push(e.message));
  page.on('response', r => { if (r.status() >= 400) bads.push(`${r.status()} ${r.url()}`); });
  page.on('request', r => { if (!/^(data|blob):/.test(r.url()) && new URL(r.url()).origin !== base) bads.push(`outside request ${r.url()}`); });
  await page.goto('/');
  await setl(page);
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  for (const y of [0.25, 0.5, 0.75, 1, 0.5, 0]) {
    await page.evaluate(top => scrollTo({ top, behavior: 'instant' }), y * h);
    await page.waitForTimeout(150);
    cnvs.push(await page.locator('.hero canvas').count());
  }
  await setl(page);
  expect(bads).toEqual([]);
  expect(Math.max(...cnvs)).toBe(1);
});

test('nothing keeps drawing once the page settles', async ({ page }) => {
  await page.addInitScript(() => {
    const req = window.requestAnimationFrame.bind(window);
    window.frms = 0;
    window.requestAnimationFrame = fn => { window.frms++; return req(fn); };
  });
  await page.goto('/#practice');
  await setl(page);
  await page.waitForTimeout(4500);
  const prev = await page.evaluate(() => window.frms);
  await page.waitForTimeout(1000);
  expect(await page.evaluate(() => window.frms) - prev).toBeLessThan(3);
});

test('an unknown address leads back home', async ({ page }) => {
  const resp = await page.goto('/nothing-here');
  expect(resp?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found');
  await page.getByRole('link').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ali Al-Sharif');
});

test('the mark goes to the first screen without loading the page again', async ({ page }) => {
  await page.goto('/#work');
  await page.evaluate(() => { document.title = 'same'; });
  await page.evaluate(() => scrollBy(0, 600));
  await page.evaluate(() => scrollBy(0, -200));
  await page.locator('.site-header a').first().click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await expect(page).toHaveTitle('same');
  expect(new URL(page.url()).hash).toBe('');
});
