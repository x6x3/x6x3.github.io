import { expect, test, type Page } from '@playwright/test';

declare global { interface Window { frms: number } }

const szs = [[1440, 900], [1280, 640], [1024, 560], [768, 1024], [390, 844], [320, 568], [844, 390]] as const;
const jump = (page: Page, top: number) => page.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), top);

async function rdy(page: Page, path = '/') {
  await page.goto(path);
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(600);
}

for (const [w, h] of szs) {
  test(`links land clear of the navigation at ${w}x${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    for (const id of ['about', 'languages', 'practice', 'work']) {
      await page.goto('about:blank');
      await rdy(page, `/#${id}`);
      const gap = await page.evaluate(id => {
        const rng = document.createRange();
        rng.selectNodeContents(document.querySelector(`#${id} h2`)!);
        const nav = document.querySelector('.site-nav')!.getBoundingClientRect();
        const { top, bottom: bot } = rng.getBoundingClientRect();
        return { up: top - Math.max(0, nav.bottom), down: innerHeight - bot };
      }, id);
      expect(gap.up, `${id} heading below the nav`).toBeGreaterThanOrEqual(8);
      expect(gap.down, `${id} heading on screen`).toBeGreaterThanOrEqual(0);
    }
  });
}

test('the navigation marks the section being read', async ({ page }) => {
  await rdy(page);
  const cur = page.locator('.site-nav [aria-current]');
  await expect(cur).toHaveCount(0);
  for (const id of ['about', 'languages', 'work']) {
    await page.locator(`.site-nav a[href="#${id}"]`).click();
    await expect(page.locator(`.site-nav a[href="#${id}"]`)).toHaveAttribute('aria-current', /.+/);
    await expect(cur).toHaveCount(1);
  }
});

test('the glass lets go of a label after a press', async ({ page }) => {
  await rdy(page);
  const held = page.locator('.site-nav [data-pressed]');
  await page.locator('.site-nav a').first().hover();
  await page.mouse.down();
  await expect(held).toHaveCount(1);
  await page.mouse.up();
  await expect(held).toHaveCount(0);
});

test('keyboard focus brings the navigation back', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 640 });
  await rdy(page);
  for (let y = 0; y < 1200; y += 120) { await page.mouse.wheel(0, 120); await page.waitForTimeout(30); }
  await page.locator('.site-nav a').first().focus();
  await expect(page.locator('.site-nav a').first()).toBeInViewport({ ratio: 1 });
});

test('a vertical swipe over the figure scrolls the page', async ({ browser: brow, baseURL: base }) => {
  const ctx = await brow.newContext({ baseURL: base, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  await rdy(page);
  const box = (await page.locator('.hero-art').boundingBox())!;
  const tch = await ctx.newCDPSession(page);
  const x = box.x + box.width / 2;
  let y = Math.min(780, box.y + box.height / 2);
  await tch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  for (let i = 0; i < 12; i++) {
    y -= 24;
    await tch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] });
    await page.waitForTimeout(16);
  }
  await tch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(120);
  await ctx.close();
});

test('everything comes to rest after scrolling and pointing', async ({ page }) => {
  await page.addInitScript(() => {
    const req = window.requestAnimationFrame.bind(window);
    window.frms = 0;
    window.requestAnimationFrame = fn => { window.frms++; return req(fn); };
  });
  await rdy(page);
  await expect(page.locator('.field canvas')).toHaveCount(1);
  await page.mouse.move(300, 300);
  await page.mouse.wheel(0, 500);
  await page.mouse.move(700, 420, { steps: 8 });
  await page.waitForTimeout(5000);
  const prev = await page.evaluate(() => window.frms);
  await page.waitForTimeout(1000);
  expect(await page.evaluate(() => window.frms) - prev).toBeLessThan(3);
});

test('text stays visible when no script loads', async ({ page }) => {
  await page.route(/\.js(\?|$)/, rout => rout.abort());
  await page.goto('/');
  await page.waitForTimeout(2500);
  const hid = await page.locator('main :is(h1, h2, h3, p), .site-footer a').evaluateAll(els => els.filter(el => {
    for (let e: Element | null = el; e; e = e.parentElement) if (+getComputedStyle(e).opacity < 0.99) return true;
    return false;
  }).map(el => el.textContent));
  expect(hid).toEqual([]);
});

for (const [w, h] of [[1440, 900], [390, 844]] as const) {
  test(`every text comes fully into view on the way down at ${w}x${h}`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: w, height: h });
    await rdy(page);
    const end = await page.evaluate(() => {
      const list = [...document.querySelectorAll('main :is(h1, h2, h3, p), .site-footer a')].filter(el => !el.closest('[aria-hidden=true], .sr, #about-heading'));
      const best = new Map(list.map(el => [el, 0]));
      Object.assign(window, { look: () => {
        for (const el of list) {
          const r = el.getBoundingClientRect();
          if (r.top < 0 || r.bottom > innerHeight || r.left < 0 || r.right > innerWidth + 0.5) continue;
          let o = 1;
          for (let e: Element | null = el; e; e = e.parentElement) o *= +getComputedStyle(e).opacity;
          best.set(el, Math.max(best.get(el)!, o));
        }
        return list.filter(el => best.get(el)! < 0.95).map(el => `${el.textContent!.slice(0, 40)}: ${best.get(el)!.toFixed(2)}`);
      } });
      return document.documentElement.scrollHeight - innerHeight;
    });
    let dim: string[] = [];
    for (let y = 0; y <= end + h * 0.12; y += h * 0.12) {
      await jump(page, y);
      await page.waitForTimeout(110);
      dim = await page.evaluate(() => (window as unknown as { look: () => string[] }).look());
    }
    expect(dim).toEqual([]);
  });
}

test('the heading resolves from its bytes and goes back', async ({ page }) => {
  await rdy(page);
  const head = page.locator('#about-heading');
  const top = await head.evaluate(el => el.getBoundingClientRect().top + scrollY);
  await jump(page, top - 900 * 0.86);
  await expect(page.locator('#about .lead-bytes')).toBeVisible();
  await expect(head).toHaveCSS('opacity', '0');
  await jump(page, top - 900 * 0.3);
  await expect(page.locator('#about .lead-bytes')).toBeHidden();
  await expect(head).toHaveCSS('opacity', '1');
  await jump(page, top - 900 * 0.86);
  await expect(page.locator('#about .lead-bytes')).toBeVisible();
});

test('the navigation leaves on the way down and returns on the way up', async ({ page }) => {
  await rdy(page);
  await page.mouse.move(700, 400);
  for (let i = 0; i < 10; i++) { await page.mouse.wheel(0, 90); await page.waitForTimeout(30); }
  await expect.poll(async () => (await page.locator('.site-nav').boundingBox())!.y).toBeLessThan(-20);
  for (let i = 0; i < 4; i++) { await page.mouse.wheel(0, -60); await page.waitForTimeout(30); }
  await expect(page.locator('.site-nav')).toBeInViewport({ ratio: 1 });
});

test('the hero comes alive and survives a lost graphics context', async ({ page }) => {
  await rdy(page);
  const cnv = page.locator('.hero canvas');
  const lose = () => cnv.evaluate((el: HTMLCanvasElement) => el.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext());
  await expect(cnv).toHaveCount(1);
  await page.waitForTimeout(1500);
  await lose();
  await expect(page.locator('.hero picture img')).toBeVisible();
  await expect(cnv).toHaveCount(1);
  await page.waitForTimeout(2500);
  await lose();
  await page.waitForTimeout(2500);
  await expect(page.locator('.hero picture img')).toBeVisible();
});

test('one byte in 256 gets through, by keyboard and by click', async ({ page }) => {
  await rdy(page, '/#practice');
  const grid = page.getByRole('grid', { name: /256/ });
  await grid.scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  const cels = grid.getByRole('gridcell');
  await expect(cels).toHaveCount(256);
  const sect = page.locator('#practice');
  await cels.nth(0x62).click();
  await expect(sect).toContainText('0x62 is not 0x63');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(sect).toContainText('The answer is 1.');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(sect).toContainText('0x73 is not 0x63');
});

test('Wipey leads to its page and its source', async ({ page }) => {
  await rdy(page, '/#work');
  const work = page.locator('#work');
  await expect(work.getByRole('heading', { name: 'Wipey' })).toBeVisible();
  for (const url of ['https://x6x3.github.io/Wipey/', 'https://github.com/x6x3/Wipey']) await expect(work.locator(`a[href="${url}"]`)).toHaveCount(1);
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 400) { scrollTo(0, y); await new Promise(r => setTimeout(r, 40)); } });
  const bad = await work.locator('img').evaluateAll(els => els.filter(el => el.checkVisibility() && !(el as HTMLImageElement).naturalWidth).length);
  expect(bad).toBe(0);
});

test('Hexiar turns in, opens and comes apart, and goes back', async ({ page }) => {
  await rdy(page, '/#work');
  const box = page.locator('.hexa');
  const tag = page.locator('.hexa .tag').first();
  const [y, h] = await box.evaluate(el => [el.getBoundingClientRect().top + scrollY, el.clientHeight]);
  await jump(page, y - 400);
  await expect(box).toHaveAttribute('data-on', '');
  await expect(tag).toHaveCSS('opacity', '0');
  await jump(page, y + h - 900);
  await expect(tag).toHaveCSS('opacity', '1');
  for (const el of await page.locator('.hexa .tag').all()) {
    const at = (await el.boundingBox())!;
    expect(at.x).toBeGreaterThan(0);
    expect(at.x + at.width).toBeLessThan(page.viewportSize()!.width);
  }
  await jump(page, y);
  await expect(tag).toHaveCSS('opacity', '0');
  await expect(box.getByRole('link', { name: 'Get it for your iPhone' })).toHaveAttribute('href', 'https://x6x3.github.io/repo/hexiar.html');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(tag).toHaveCSS('opacity', '1');
});

test('the page still reads when the heavy scripts fail', async ({ page, request: req }) => {
  const [, main] = (await (await req.get('/')).text()).match(/<script[^>]+src="([^"]+)"/)!;
  await page.route(/\.js(\?|$)/, rout => (rout.request().url().endsWith(main) ? rout.continue() : rout.abort()));
  await rdy(page);
  await expect(page.locator('.hero picture img')).toBeVisible();
  const end = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y <= end; y += 400) { await jump(page, y); await page.waitForTimeout(40); }
  const hid = await page.locator('main :is(h1, h2, h3, p), .site-footer a').evaluateAll(els => els.filter(el => {
    for (let e: Element | null = el; e; e = e.parentElement) if (+getComputedStyle(e).opacity < 0.5) return true;
    return false;
  }).map(el => el.textContent));
  expect(hid).toEqual([]);
});

for (const [w, h] of [[1280, 640], [1024, 560], [844, 390], [1440, 900]] as const) {
  test(`the twelve bytes are never in two places at ${w}x${h}`, async ({ page }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width: w, height: h });
    await rdy(page);
    const rng = await page.evaluate(() => {
      const top = (s: string) => document.querySelector(s)!.getBoundingClientRect().top + scrollY;
      return [top('#practice') - innerHeight, top('#practice .part + .part')];
    });
    const dbl: number[] = [];
    for (let y = rng[0]; y < rng[1]; y += h * 0.06) {
      await jump(page, y);
      await page.waitForTimeout(60);
      if (await page.evaluate(() => {
        const seen = (el: Element) => {
          const { top, bottom: bot } = el.getBoundingClientRect();
          let o = 1;
          for (let e: Element | null = el; e; e = e.parentElement) o *= +getComputedStyle(e).opacity;
          return bot > 0 && top < innerHeight && o > 0.05;
        };
        return seen(document.querySelector('.tongues-bytes .b')!) && seen(document.querySelector('.mem .b')!);
      })) dbl.push(Math.round(y));
    }
    expect(dbl).toEqual([]);
  });
}

for (const [w, h] of [[320, 568], [390, 844], [768, 1024], [844, 390]] as const) {
  test(`the walker never stands on words at ${w}x${h}`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: w, height: h });
    await rdy(page);
    const [from, to] = await page.locator('.trace').evaluate(el => {
      const { top, bottom: bot } = el.getBoundingClientRect();
      return [top + scrollY - innerHeight, bot + scrollY];
    });
    const covd = new Set<string>();
    for (let y = from; y < to; y += 14) {
      await jump(page, y);
      await page.waitForTimeout(24);
      for (const line of await page.evaluate(() => {
        const op = (el: Element) => {
          let o = 1;
          for (let e: Element | null = el; e; e = e.parentElement) o *= +getComputedStyle(e).opacity;
          return o;
        };
        const wrds = [...document.querySelectorAll('.trace :is(.ins, .means, .told > *)')].filter(el => op(el) > 0.15).map(el => {
          const rng = document.createRange();
          rng.selectNodeContents(el);
          return { text: el.textContent, box: rng.getBoundingClientRect() };
        });
        return [...document.querySelectorAll('.trace :is(.carried code, .walker svg)')].filter(el => op(el) > 0.15).flatMap(el => {
          const a = el.getBoundingClientRect();
          return wrds.filter(({ box: b }) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 3).map(({ text }) => `${el.textContent || 'figure'} over ${text}`);
        });
      })) covd.add(line);
    }
    expect([...covd]).toEqual([]);
  });
}

test('a finger finds its byte by sliding, and a swipe still scrolls', async ({ browser: brow, baseURL: base }) => {
  const ctx = await brow.newContext({ baseURL: base, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  await rdy(page);
  const grid = page.locator('.bytes-grid');
  for (let i = 0; i < 2; i++) {
    await grid.evaluate(el => scrollBy({ top: el.getBoundingClientRect().top - 260, behavior: 'instant' }));
    await page.waitForTimeout(600);
  }
  const box = (await page.locator('.sieve').boundingBox())!;
  const cell = box.width / 16;
  const tch = await ctx.newCDPSession(page);
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', x = 0, y = 0) => tch.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const [x, y] = [box.x + cell * 2.5, box.y + cell * 5.5];
  await send('touchStart', x, y);
  for (let i = 1; i <= 8; i++) await send('touchMove', x + (cell * 5 * i) / 8, y);
  await expect(page.locator('.loupe[data-on] code')).toHaveText('57');
  await send('touchEnd');
  await expect(page.locator('.tools [role=status]')).toContainText('0x57, the letter W');
  await expect(page.locator('.loupe[data-on]')).toHaveCount(0);
  const prev = await page.evaluate(() => scrollY);
  await send('touchStart', x, y + 100);
  for (let i = 1; i <= 10; i++) {
    await send('touchMove', x, y + 100 - i * 14);
    await page.waitForTimeout(16);
  }
  await send('touchEnd');
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(prev + 60);
  await expect(page.locator('.tools [role=status]')).toContainText('0x57');
  await ctx.close();
});

for (const size of [24, 32]) {
  test(`larger browser text fits at ${size}px`, async ({ page, context: ctx }) => {
    const sess = await ctx.newCDPSession(page);
    await sess.send('Page.enable');
    await sess.send('Page.setFontSizes', { fontSizes: { standard: size } });
    for (const [w, h] of [[390, 844], [1440, 900]]) {
      await page.setViewportSize({ width: w, height: h });
      await rdy(page);
      expect(await page.evaluate(() => getComputedStyle(document.documentElement).fontSize)).toBe(`${size}px`);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(w);
      await expect(page.locator('#practice')).toHaveAttribute('data-live', 'flow');
      const gaps = await page.locator('.tongues-bytes .b').evaluateAll(els => els.slice(1).map((el, i) => el.getBoundingClientRect().left - els[i].getBoundingClientRect().right));
      expect(Math.min(...gaps)).toBeGreaterThan(4);
    }
  });
}

for (const [w, h] of [[1440, 900], [390, 844]] as const) {
  test(`a reload comes back to the same place at ${w}x${h}`, async ({ page }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width: w, height: h });
    await rdy(page);
    const end = await page.evaluate(() => document.documentElement.scrollHeight);
    for (const shr of [0.3, 0.5, 0.65]) {
      await jump(page, Math.round(end * shr));
      await page.waitForTimeout(300);
      const prev = await page.evaluate(() => scrollY);
      await page.reload();
      await page.waitForLoadState('networkidle');
      await expect.poll(() => page.evaluate(() => scrollY)).toBe(prev);
    }
  });
}

test('an instruction is never seen twice on its way to the next part', async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 760 });
  await page.goto('/#practice');
  await page.waitForSelector('.reading[data-live=pin]');
  const top = await page.evaluate(() => document.querySelectorAll('.reading .part')[1].getBoundingClientRect().top + scrollY);
  for (let y = -40; y < 90; y += 8) {
    await jump(page, top + y);
    await page.waitForTimeout(60);
    const seen = await page.evaluate(() => ['.decode .head .ins', '.trace .floor:nth-child(2) .head .ins'].filter((sel) => {
      let el: Element | null = document.querySelector(sel);
      if (getComputedStyle(el!).visibility === 'hidden') return false;
      for (; el; el = el.parentElement) if (+getComputedStyle(el).opacity < 0.05) return false;
      return true;
    }).length);
    expect(seen).toBe(1);
  }
});
