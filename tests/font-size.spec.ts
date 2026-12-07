import { test, expect } from '@playwright/test';
import { open, PAGE } from './helpers';

// User preference: the browser's default font size.
// Chromium lets a test change it through the DevTools protocol, the same
// setting as Settings → Appearance → Font size.

test(`${PAGE}: follows a 32px default font size without cutting text off`, async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Changing the default font size needs Chromium.');
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Page.enable');
  await cdp.send('Page.setFontSizes', { fontSizes: { standard: 32 } });
  await open(page);

  const f = await page.evaluate(() => {
    const r = window.ftpCheck.fonts(document);
    return { defaultPx: r.defaultPx, rootPx: r.rootPx, clipped: r.clipped.map(window.ftpCheck.where) };
  });
  expect(f.defaultPx, 'the browser setting didn’t apply').toBe(32);
  expect(f.rootPx, 'the page’s root font size ignores the user’s setting').toBe(32);
  expect(f.clipped, 'text is cut off at 32px').toEqual([]);

  // Nothing should need horizontal scrolling at this size either.
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, 'the page scrolls sideways').toBeLessThanOrEqual(1);
});
