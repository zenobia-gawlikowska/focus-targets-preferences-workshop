import type { Page } from '@playwright/test';

/** The page under test. Default: the fixed demo page. */
export const PAGE = process.env.PAGE || 'exercises/fixed.html';

declare global {
  interface Window { ftpCheck: any; FTP_NO_UI?: boolean }
}

/**
 * Open the page and make sure the workshop checks (assets/inspector.js) are
 * loaded. Pages downloaded from the playground have no scripts, so we add it.
 */
export async function open(page: Page) {
  await page.goto('/' + PAGE);
  const loaded = await page.evaluate(() => !!window.ftpCheck);
  if (!loaded) {
    await page.addScriptTag({ content: 'window.FTP_NO_UI = true;' });
    await page.addScriptTag({ path: 'assets/inspector.js' });
  }
}
