import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { open, PAGE } from './helpers';

// 2.5.8 Target Size (Minimum). axe's "target-size" rule checks the size and
// the spacing exception, and skips inline links.

test(`${PAGE}: targets are at least 24×24 or well spaced (axe)`, async ({ page }) => {
  await open(page);
  const results = await new AxeBuilder({ page })
    .withRules(['target-size'])
    .exclude('[data-ftp-ignore]')
    .analyze();
  const failures = results.violations.flatMap((v) =>
    v.nodes.map((n) => `${n.target.join(' ')}: ${n.failureSummary?.split('\n').slice(1).join(' ').trim()}`),
  );
  expect(failures, `${failures.length} targets fail 2.5.8`).toEqual([]);
});

test(`${PAGE}: targets are at least 24×24 or well spaced (workshop check)`, async ({ page }) => {
  await open(page);
  const failures = await page.evaluate(() =>
    window.ftpCheck
      .targets(document)
      .filter((t: any) => t.status === 'fail')
      .map((t: any) => `${window.ftpCheck.describe(t.el)} is ${Math.round(t.w)}×${Math.round(t.h)}px` +
        (t.clash ? `, too close to ${window.ftpCheck.describe(t.clash.el)}` : '')),
  );
  expect(failures, `${failures.length} targets fail 2.5.8`).toEqual([]);
});
