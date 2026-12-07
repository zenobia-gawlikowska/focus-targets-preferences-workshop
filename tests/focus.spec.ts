import { test, expect } from '@playwright/test';
import { open, PAGE } from './helpers';

// 2.4.7 Focus Visible and 2.4.11 Focus Not Obscured (Minimum).
// axe can't test these, so we press Tab like a person would and check each stop:
//   - does the element look different with focus than without?
//   - is it entirely covered by something (sticky header, cookie banner)?

test(`${PAGE}: every tab stop shows focus and isn't hidden`, async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'Safari only Tabs to links with a setting turned on.');
  await open(page);
  // Smooth scrolling would make us measure halfway through the scroll.
  await page.addStyleTag({ content: 'html { scroll-behavior: auto !important; }' });
  await page.evaluate(() => window.ftpCheck.snapshot(document));

  const problems = new Set<string>();
  let stops = 0;
  for (const key of ['Tab', 'Shift+Tab']) {
    for (let i = 0; i < 200; i++) {
      await page.keyboard.press(key);
      const result = await page.evaluate(() => {
        const el = document.activeElement;
        if (!el || el === document.body || el === document.documentElement) return null;
        if (el.closest('[data-ftp-ignore]')) return { skip: true, name: '', issues: [] as string[] };
        const r = window.ftpCheck.checkFocus(el);
        return {
          skip: false,
          name: window.ftpCheck.describe(el),
          issues: r.issues
            .filter((i: any) => i.sc === '2.4.7' || i.sc === '2.4.11')
            .map((i: any) => `${i.sc} ${i.text}`),
        };
      });
      if (!result) break; // focus left the page: we've been everywhere
      if (result.skip) continue;
      stops++;
      const dir = key === 'Tab' ? 'Tab' : 'Shift+Tab';
      result.issues.forEach((t) => problems.add(`${result.name} (${dir}): ${t}`));
    }
  }

  expect(stops, 'found no tab stops at all').toBeGreaterThan(0);
  expect([...problems], `${problems.size} focus problems`).toEqual([]);
});
