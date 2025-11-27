import { Locator } from '@playwright/test';

export const DEFAULT_CLICK_RETRIES = 2;

/**
 * Attempts to click the locator, retrying up to maxRetries times if it fails.
 * Only retries on error, does not retry if the first click succeeds.
 * @param locator Playwright Locator
 * @param maxRetries Maximum number of attempts (default: 2)
 * @param waitMs Wait time between retries in ms (default: 300)
 */
export async function retryClick(locator: Locator, maxRetries = DEFAULT_CLICK_RETRIES, waitMs = 300) {
  let lastError;
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      await locator.click();
      return;
    } catch (err) {
      lastError = err;
      if (attempt < maxRetries) {
        await new Promise(res => setTimeout(res, waitMs));
      }
    }
  }
  throw lastError;
}

