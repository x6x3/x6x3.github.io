import { expect, test, type Page } from '@playwright/test';

declare global { interface Window { frames_: number } }

const sizes = [[1440, 900], [1280, 640], [1024, 560], [768, 1024], [390, 844], [320, 568], [844, 390]] as const;
const jump = (page: Page, top: number) => page.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), top);

async function ready(page: Page, path = '/') {
  await page.goto(path);
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(600);
}

for (const [width, height] of sizes) {
  test(`links land clear of the navigation at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const id of ['about', 'practice', 'work']) {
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
  for (const id of ['about', 'practice', 'work']) {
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

test('a vertical swipe over the figure scrolls the page', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await ready(page);
  const box = (await page.locator('.hero-art').boundingBox())!;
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

for (const [width, height] of [[1440, 900], [390, 844]] as const) {
  test(`every text comes fully into view on the way down at ${width}x${height}`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width, height });
    await ready(page);
    const end = await page.evaluate(() => {
      const items = [...document.querySelectorAll('main :is(h1, h2, h3, p), .site-footer a')].filter(el => !el.closest('[aria-hidden=true], .sr, #about-heading'));
      const best = new Map(items.map(el => [el, 0]));
      Object.assign(window, { look: () => {
        for (const el of items) {
          const r = el.getBoundingClientRect();
          if (r.top < 0 || r.bottom > innerHeight || r.left < 0 || r.right > innerWidth + 0.5) continue;
          let o = 1;
          for (let e: Element | null = el; e; e = e.parentElement) o *= +getComputedStyle(e).opacity;
          best.set(el, Math.max(best.get(el)!, o));
        }
        return items.filter(el => best.get(el)! < 0.95).map(el => `${el.textContent!.slice(0, 40)}: ${best.get(el)!.toFixed(2)}`);
      } });
      return document.documentElement.scrollHeight - innerHeight;
    });
    let faint: string[] = [];
    for (let y = 0; y <= end + height * 0.12; y += height * 0.12) {
      await jump(page, y);
      await page.waitForTimeout(110);
      faint = await page.evaluate(() => (window as unknown as { look: () => string[] }).look());
    }
    expect(faint).toEqual([]);
  });
}

test('the heading resolves from its bytes and goes back', async ({ page }) => {
  await ready(page);
  const heading = page.locator('#about-heading');
  const top = await heading.evaluate(el => el.getBoundingClientRect().top + scrollY);
  await jump(page, top - 900 * 0.86);
  await expect(page.locator('.lead-bytes')).toBeVisible();
  await expect(heading).toHaveCSS('opacity', '0');
  await jump(page, top - 900 * 0.3);
  await expect(page.locator('.lead-bytes')).toBeHidden();
  await expect(heading).toHaveCSS('opacity', '1');
  await jump(page, top - 900 * 0.86);
  await expect(page.locator('.lead-bytes')).toBeVisible();
});

test('the navigation leaves on the way down and returns on the way up', async ({ page }) => {
  await ready(page);
  await page.mouse.move(700, 400);
  for (let i = 0; i < 10; i++) { await page.mouse.wheel(0, 90); await page.waitForTimeout(30); }
  await expect.poll(async () => (await page.locator('.site-nav').boundingBox())!.y).toBeLessThan(-20);
  for (let i = 0; i < 4; i++) { await page.mouse.wheel(0, -60); await page.waitForTimeout(30); }
  await expect(page.locator('.site-nav')).toBeInViewport({ ratio: 1 });
});

test('the hero comes alive and survives a lost graphics context', async ({ page }) => {
  await ready(page);
  const canvas = page.locator('.hero canvas');
  const lose = () => canvas.evaluate((el: HTMLCanvasElement) => el.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext());
  await expect(canvas).toHaveCount(1);
  await page.waitForTimeout(1500);
  await lose();
  await expect(page.locator('.hero picture img')).toBeVisible();
  await expect(canvas).toHaveCount(1);
  await page.waitForTimeout(2500);
  await lose();
  await page.waitForTimeout(2500);
  await expect(page.locator('.hero picture img')).toBeVisible();
});

test('one byte in 256 gets through, by keyboard and by click', async ({ page }) => {
  await ready(page, '/#practice');
  const grid = page.getByRole('grid', { name: /256/ });
  await grid.scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  const cells = grid.getByRole('gridcell');
  await expect(cells).toHaveCount(256);
  const section = page.locator('#practice');
  await cells.nth(0x62).click();
  await expect(section).toContainText('0x62 is not 0x63');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(section).toContainText('The answer is 1.');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(section).toContainText('0x73 is not 0x63');
});

test('Wipey leads to its page and its source', async ({ page }) => {
  await ready(page, '/#work');
  const work = page.locator('#work');
  await expect(work.getByRole('heading', { name: 'Wipey' })).toBeVisible();
  for (const url of ['https://x6x3.github.io/Wipey/', 'https://github.com/x6x3/Wipey']) await expect(work.locator(`a[href="${url}"]`)).toHaveCount(1);
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 400) { scrollTo(0, y); await new Promise(r => setTimeout(r, 40)); } });
  const broken = await work.locator('img').evaluateAll(els => els.filter(el => !(el as HTMLImageElement).naturalWidth).length);
  expect(broken).toBe(0);
});

test('the page still reads when the heavy scripts fail', async ({ page, request }) => {
  const html = await (await request.get('/')).text();
  await page.route(/\.js(\?|$)/, route => (html.includes(new URL(route.request().url()).pathname) ? route.continue() : route.abort()));
  await ready(page);
  await expect(page.locator('.hero picture img')).toBeVisible();
  const end = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y <= end; y += 400) { await jump(page, y); await page.waitForTimeout(40); }
  const hidden = await page.locator('main :is(h1, h2, h3, p), .site-footer a').evaluateAll(els => els.filter(el => {
    for (let e: Element | null = el; e; e = e.parentElement) if (+getComputedStyle(e).opacity < 0.5) return true;
    return false;
  }).map(el => el.textContent));
  expect(hidden).toEqual([]);
});
