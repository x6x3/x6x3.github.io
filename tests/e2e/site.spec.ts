import { expect, test, type Page } from '@playwright/test';

declare global { interface Window { frames_: number } }

const github = 'https://github.com/x6x3';

async function settle(page: Page) {
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => document.fonts.ready);
}

const focused = (page: Page) => page.evaluate(() => {
  const el = document.activeElement;
  return el?.id ? `#${el.id}` : `${el?.getAttribute('href') ?? el?.tagName} ${el?.textContent}`;
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the whole page can be read', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ali Al-Sharif');
    for (const id of ['#main', '#about', '#languages', '#practice', '#work']) await expect(page.locator(id)).toBeVisible();
    const paragraphs = page.locator('main p');
    expect(await paragraphs.count()).toBeGreaterThan(5);
    for (const p of await paragraphs.all()) await expect(p).toBeVisible();
    await expect(page.locator(`a[href="${github}"]`).first()).toBeVisible();
    await expect(page.locator('.hero picture img')).toBeVisible();
    await expect(page.locator('#languages pre')).not.toHaveCount(0);
    await expect(page.locator('canvas')).toHaveCount(0);
  });
});

test('the first Tab reaches the skip link, which moves into the content', async ({ page }) => {
  await page.goto('/');
  await settle(page);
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
  await settle(page);
  const total = await page.locator('a[href]:visible, button:visible').count();
  const tops: number[] = [], seen: string[] = [];
  for (let i = 0; i < total; i++) {
    await page.keyboard.press('Tab');
    seen.push(await focused(page));
    const ring = await page.evaluate(() => {
      const el = document.activeElement!, box = el.getBoundingClientRect(), s = getComputedStyle(el);
      return { top: box.top + scrollY, fixed: !!el.closest('.site-header, .skip-link'), outline: s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2 };
    });
    expect(ring.outline, `focus ring on ${seen.at(-1)}`).toBe(true);
    if (!ring.fixed) tops.push(ring.top);
  }
  expect(tops).toEqual(tops.toSorted((a, b) => a - b));
  for (const expected of seen.slice(0, -1).reverse()) {
    await page.keyboard.press('Shift+Tab');
    expect(await focused(page)).toBe(expected);
  }
});

test('the opening leads to the work', async ({ page }) => {
  await page.goto('/');
  await settle(page);
  await page.locator('.hero a[href="#work"]').click();
  await expect(page).toHaveURL(/#work$/);
  await expect(page.locator('#work h2')).toBeInViewport();
});

test('anchors keep the address and history', async ({ page }) => {
  await page.goto('/');
  await settle(page);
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

for (const width of [390, 1440]) {
  test(`a fresh visit to #practice shows its heading at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/#practice');
    await settle(page);
    const heading = page.locator('#practice h2');
    await expect(heading).toBeInViewport({ ratio: 0.98 });
    const covered = await heading.evaluate(el => {
      const r = el.getBoundingClientRect();
      const top = document.elementFromPoint(r.left + 10, r.top + r.height / 2);
      return !(top && (el.contains(top) || top.contains(el)));
    });
    expect(covered).toBe(false);
  });
}

for (const width of [320, 390, 768, 1024, 1440]) {
  test(`nothing overflows at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    await settle(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const outside = await page.locator('main :is(h1, h2, h3, p, a, button), .site-header a, .site-footer a').evaluateAll(els => els
      .filter(el => { for (let e: Element | null = el; e; e = e.parentElement) if (+getComputedStyle(e).opacity < 0.02) return false; return !el.closest('[aria-hidden=true], .found-name'); })
      .filter(el => { const r = el.getBoundingClientRect(); return r.width > 0 && (r.left < 0 || r.right > innerWidth + 0.5); })
      .map(el => el.textContent));
    expect(outside).toEqual([]);
  });
}

test('reduced motion keeps the content and a still page', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#practice');
  await settle(page);
  await expect(page.locator('#practice h2')).toBeInViewport();
  await page.waitForTimeout(400);
  const before = await page.screenshot();
  await page.waitForTimeout(400);
  expect((await page.screenshot()).equals(before)).toBe(true);
  expect(await page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').length)).toBe(0);
  await expect(page.locator('.hero canvas')).toHaveCount(0);
});

test('forced colors keep text, links and focus visible', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto('/');
  await settle(page);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const link = page.locator('.hero a').first();
  await link.focus();
  const style = await link.evaluate(el => {
    const s = getComputedStyle(el), body = getComputedStyle(document.body);
    return { text: s.color, back: body.backgroundColor, outline: s.outlineStyle };
  });
  expect(style.text).not.toBe(style.back);
  expect(style.outline).not.toBe('none');
});

test('the page is quiet: no errors, same-origin requests, one canvas', async ({ page, baseURL }) => {
  const problems: string[] = [], canvases: number[] = [];
  page.on('console', m => { if (['error', 'warning'].includes(m.type())) problems.push(m.text()); });
  page.on('pageerror', e => problems.push(e.message));
  page.on('response', r => { if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`); });
  page.on('request', r => { if (!/^(data|blob):/.test(r.url()) && new URL(r.url()).origin !== baseURL) problems.push(`outside request ${r.url()}`); });
  await page.goto('/');
  await settle(page);
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (const y of [0.25, 0.5, 0.75, 1, 0.5, 0]) {
    await page.evaluate(top => scrollTo({ top, behavior: 'instant' }), y * height);
    await page.waitForTimeout(150);
    canvases.push(await page.locator('.hero canvas').count());
  }
  await settle(page);
  expect(problems).toEqual([]);
  expect(Math.max(...canvases)).toBe(1);
});

test('nothing keeps drawing once the page settles', async ({ page }) => {
  await page.addInitScript(() => {
    const request = window.requestAnimationFrame.bind(window);
    window.frames_ = 0;
    window.requestAnimationFrame = fn => { window.frames_++; return request(fn); };
  });
  await page.goto('/#practice');
  await settle(page);
  await page.waitForTimeout(4500);
  const before = await page.evaluate(() => window.frames_);
  await page.waitForTimeout(1000);
  expect(await page.evaluate(() => window.frames_) - before).toBeLessThan(3);
});

test('an unknown address leads back home', async ({ page }) => {
  const response = await page.goto('/nothing-here');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found');
  await page.getByRole('link').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ali Al-Sharif');
});
