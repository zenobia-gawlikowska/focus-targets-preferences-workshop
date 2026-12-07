import { test, expect } from '@playwright/test';
import { open, PAGE } from './helpers';

// User preference: prefers-reduced-motion, and 2.2.2 Pause, Stop, Hide.

async function running(page) {
  return page.evaluate(() => {
    const m = window.ftpCheck.motion(document);
    return {
      all: m.running.map((r: any) => `${window.ftpCheck.where(r.el)}: ${r.name}`),
      long: m.long.map((r: any) => `${window.ftpCheck.where(r.el)}: ${r.name}`),
      smooth: m.smooth,
    };
  });
}

test(`${PAGE}: nothing moves with reduced motion on`, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await page.waitForTimeout(500);
  const m = await running(page);
  expect(m.all, 'still animating with reduced motion on').toEqual([]);
  expect(m.smooth, 'scroll-behavior: smooth is still on').toBe(false);
});

test(`${PAGE}: anything that moves for more than 5 seconds can be paused`, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await open(page);
  await page.waitForTimeout(500);
  const before = await running(page);
  test.skip(before.long.length === 0, 'Nothing moves for more than 5 seconds.');

  const pause = await page.evaluateHandle(() => window.ftpCheck.motion(document).pause);
  const el = pause.asElement();
  expect(el, `no pause control for: ${before.long.join(', ')}`).not.toBeNull();
  await el!.click();
  await page.waitForTimeout(200);
  const after = await running(page);
  expect(after.long, 'still moving after pressing pause').toEqual([]);
});
