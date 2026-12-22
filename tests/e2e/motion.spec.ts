import { expect, test, type Page } from '@playwright/test';
import sharp from 'sharp';

declare global { interface Window { frames_: number } }

const sizes = [[1440, 900], [1280, 640], [1024, 560], [768, 1024], [390, 844], [320, 568], [844, 390]] as const;
const jump = (page: Page, top: number) => page.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), top);

async function ready(page: Page, path = '/') {
  await page.goto(path);
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(600);
}

for (const [width, height] of sizes) {
  test(`no page text shows behind the navigation at ${width}x${height}`, async ({ page }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width, height });
    await ready(page);
    await page.addStyleTag({ content: '.site-nav, .home { visibility: hidden !important }' });
    const end = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    const stops = Array.from({ length: 25 }, (_, i) => Math.round(end * i / 24));
    const bright: string[] = [];
    for (const [way, list] of [['down', stops], ['up', stops.toReversed()]] as const) {
      for (const y of list) {
        await jump(page, y);
        await page.waitForTimeout(way === 'up' ? 260 : 60);
        const nav = await page.locator('.site-nav').boundingBox();
        if (!nav || nav.y + nav.height <= 1) continue;
        const top = Math.max(0, nav.y);
        const shot = await page.screenshot({ clip: { x: nav.x, y: top, width: nav.width, height: nav.y + nav.height - top } });
        const { channels } = await sharp(shot).greyscale().stats();
        if (channels[0].max > 95) bright.push(`${way} ${y}: ${channels[0].max}`);
      }
    }
    expect(bright).toEqual([]);
  });

  test(`links land clear of the navigation at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const id of ['about', 'practice']) {
      await page.goto('about:blank');
      await ready(page, `/#${id}`);
      const gap = await page.evaluate(id => {
        const range = document.createRange();
        range.selectNodeContents(document.querySelector(`#${id} h2`)!);
        const nav = document.querySelector('.site-nav')!.getBoundingClientRect();
        const { top, bottom } = range.getBoundingClientRect();
        return { above: top - Math.max(0, nav.bottom), below: innerHeight - bottom };
      }, id);
      expect(gap.above, `${id} heading below the nav`).toBeGreaterThanOrEqual(8);
      expect(gap.below, `${id} heading on screen`).toBeGreaterThanOrEqual(0);
    }
  });
}

test('the navigation marks the section being read', async ({ page }) => {
  await ready(page);
  const current = page.locator('.site-nav [aria-current]');
  await expect(current).toHaveCount(0);
  for (const id of ['about', 'practice']) {
    await page.locator(`.site-nav a[href="#${id}"]`).click();
    await expect(page.locator(`.site-nav a[href="#${id}"]`)).toHaveAttribute('aria-current', /.+/);
    await expect(current).toHaveCount(1);
  }
});

test('keyboard focus brings the navigation back', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 640 });
  await ready(page);
  for (let y = 0; y < 1200; y += 120) { await page.mouse.wheel(0, 120); await page.waitForTimeout(30); }
  await page.locator('.site-nav a').first().focus();
  await expect(page.locator('.site-nav a').first()).toBeInViewport({ ratio: 1 });
});

test('the hero button opens and closes the plates', async ({ page }) => {
  await ready(page);
  const button = page.locator('.hero button');
  await expect(button).toHaveCount(1);
  await page.waitForTimeout(4500);
  const figure = page.locator('.figure[data-slot=hero]');
  const closed = await figure.screenshot();
  await button.focus();
  await page.keyboard.press('Space');
  await expect(button).toHaveText(/close/i);
  await page.waitForTimeout(4500);
  const open = await figure.screenshot();
  const change = async (a: Buffer, b: Buffer) => {
    const [x, y] = await Promise.all([a, b].map(i => sharp(i).resize(120, 120, { fit: 'fill' }).greyscale().raw().toBuffer()));
    return x.reduce((sum, v, i) => sum + Math.abs(v - y[i]), 0) / x.length;
  };
  const opened = await change(closed, open);
  expect(opened).toBeGreaterThan(4);
  await page.keyboard.press('Space');
  await expect(button).toHaveText(/open/i);
  await page.waitForTimeout(4500);
  expect(await change(closed, await figure.screenshot())).toBeLessThan(opened / 6);
});

test('dragging turns the plates and leaves the page where it was', async ({ page }) => {
  await ready(page);
  await page.waitForTimeout(4000);
  const figure = page.locator('.figure[data-slot=hero]');
  const box = (await figure.boundingBox())!;
  const before = await figure.screenshot();
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.85, box.y + box.height * 0.5, { steps: 12 });
  await page.waitForTimeout(200);
  expect((await figure.screenshot()).equals(before)).toBe(false);
  await page.mouse.up();
  expect(await page.evaluate(() => scrollY)).toBe(0);
  expect(await page.evaluate(() => getSelection()!.toString())).toBe('');
});

test('a vertical swipe over the plates scrolls the page', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await ready(page);
  const box = (await page.locator('.figure[data-slot=hero]').boundingBox())!;
  const touch = await context.newCDPSession(page);
  const x = box.x + box.width / 2;
  let y = Math.min(780, box.y + box.height / 2);
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  for (let i = 0; i < 12; i++) {
    y -= 24;
    await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] });
    await page.waitForTimeout(16);
  }
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(120);
  await context.close();
});

test('everything comes to rest after scrolling and pointing', async ({ page }) => {
  await page.addInitScript(() => {
    const request = window.requestAnimationFrame.bind(window);
    window.frames_ = 0;
    window.requestAnimationFrame = fn => { window.frames_++; return request(fn); };
  });
  await ready(page);
  await expect(page.locator('.field canvas')).toHaveCount(1);
  await page.mouse.move(300, 300);
  await page.mouse.wheel(0, 500);
  await page.mouse.move(700, 420, { steps: 8 });
  await page.waitForTimeout(5000);
  const before = await page.evaluate(() => window.frames_);
  await page.waitForTimeout(1000);
  expect(await page.evaluate(() => window.frames_) - before).toBeLessThan(3);
});

test('text stays visible when no script loads', async ({ page }) => {
  await page.route(/\.js(\?|$)/, route => route.abort());
  await page.goto('/');
  await page.waitForTimeout(2500);
  const hidden = await page.locator('main :is(h1, h2, h3, p), .site-footer a').evaluateAll(els => els.filter(el => {
    for (let e: Element | null = el; e; e = e.parentElement) if (+getComputedStyle(e).opacity < 0.99) return true;
    return false;
  }).map(el => el.textContent));
  expect(hidden).toEqual([]);
});

test('every part is readable after scrolling through', async ({ page }) => {
  await ready(page);
  const end = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y <= end; y += 200) { await jump(page, y); await page.waitForTimeout(60); }
  await page.waitForTimeout(1500);
  const faint = await page.locator('main :is(h1, h2, h3, p), .site-footer a').evaluateAll(els => els.filter(el => {
    for (let e: Element | null = el; e; e = e.parentElement) if (+getComputedStyle(e).opacity < 0.99) return true;
    return false;
  }).map(el => el.textContent));
  expect(faint).toEqual([]);
});

test('reduced motion opens the plates at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await ready(page);
  const button = page.locator('.hero button');
  await button.click();
  await expect(button).toHaveText(/close/i);
  await page.waitForTimeout(1500);
  const figure = page.locator('.figure[data-slot=hero]');
  const first = await figure.screenshot();
  await page.waitForTimeout(500);
  expect((await figure.screenshot()).equals(first)).toBe(true);
});
