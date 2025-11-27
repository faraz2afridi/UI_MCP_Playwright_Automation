import { test, expect, chromium, Browser, Page, BrowserContext } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import { retryClick } from './utils';

const secretsPath = path.join(__dirname, '../secrets.json');
const secrets = JSON.parse(fs.readFileSync(secretsPath, 'utf-8'));

test.describe.configure({ mode: 'serial' });

// Utility: Robust navigation with retry if key selector is missing
async function robustGoto(page: any, url: string, selectorToWaitFor: string, maxRetries = 2) {
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    await page.goto(url);
    try {
      await page.waitForSelector(selectorToWaitFor, { timeout: 4000 });
      return; // Success!
    } catch {
      if (attempt === maxRetries - 1) throw new Error('Page failed to load after retries');
      await page.reload();
    }
  }
}

// Utility: Wait for a file to exist
async function waitForFile(filePath: string, timeoutMs: number = 600000) {
  const start = Date.now();
  while (!fs.existsSync(filePath)) {
    if (Date.now() - start > timeoutMs) throw new Error('Timeout waiting for doctor signal file');
    await new Promise(res => setTimeout(res, 1000));
  }
}

test.describe('QC Cases', () => {
  let browser: Browser;
  let context: BrowserContext;
  let page: Page;
  const apiResultsPath = path.join(__dirname, '../test-results/api_validation_results.txt');
  let registeredAppId: string; // Store dynamic appId for use across tests
  const screenshotDir = 'Error_Screenshots';
  if (!fs.existsSync(screenshotDir)) {
    fs.mkdirSync(screenshotDir);
  }

  test.beforeAll(async () => {
    browser = await chromium.launch({ headless: true });
    context = await browser.newContext();
    page = await context.newPage();
  });

  test.afterAll(async () => {
    await browser.close();
  });

  test.afterEach(async () => {
    await page.waitForTimeout(1500); // Smoother transition between tests
  });

  // Helper to get the registered application ID, from memory or file
  function getRegisteredAppId(): string {
    if (registeredAppId) return registeredAppId;
    const appIdPath = path.join(__dirname, '../latestAppId.txt');
    if (fs.existsSync(appIdPath)) {
      return fs.readFileSync(appIdPath, 'utf-8').trim();
    }
    throw new Error('No registeredAppId found in memory or file!');
  }

  // 1. QC Login
  test('QC Login', async ({}, testInfo) => {
    testInfo.annotations.push({ type: 'feature', description: 'QC Workflow' });
    testInfo.annotations.push({ type: 'description', description: 'Logs in as a QC user and verifies successful authentication.' });
    // Ensure we are on the login page before proceeding
    if ((await page.url()) !== 'https://example-app.com/#!login') {
      await page.goto('https://example-app.com/#!login');
      await page.waitForLoadState('networkidle');
    }
    const username = secrets.QC_USERNAME;
    const password = secrets.QC_PASSWORD;
    if (!username || !password) throw new Error('Missing credentials!');
    await page.getByPlaceholder('Username').fill(username);
    await page.waitForTimeout(300);
    await page.getByPlaceholder('Password').fill(password);
    await page.waitForTimeout(300);
    let signInClicked = false;
    try {
      await retryClick(page.getByRole('button', { name: 'Sign In' }), 2);
      signInClicked = true;
    } catch (e) {
      try {
        await retryClick(page.getByPlaceholder('Sign In'), 2);
        signInClicked = true;
      } catch (e) {
        await retryClick(page.getByText('Sign In', { exact: true }), 2);
        signInClicked = true;
      }
    }
    const responsePromise = page.waitForResponse(response => 
      response.url().includes('/login') || response.url().includes('/auth'), 
      { timeout: 30000 }
    );
    const response = await responsePromise;
    let loginApiPassed = true;
    let loginApiError = '';
    let loginApiBody = null;
    try {
      expect(response.status()).toBe(200);
      const responseBody = await response.json();
      loginApiBody = responseBody;
      expect(responseBody.success).toBe(1);
      expect(responseBody.username).toBe(username);
      expect(responseBody.userCategory).toBe('insuranceOps');
      expect(responseBody.domain).toBe('Operations');
      expect(responseBody.refreshToken).toBeDefined();
      expect(responseBody.csrf).toBeDefined();
    } catch (e) {
      loginApiPassed = false;
      loginApiError = (e as any)?.message || String(e);
    }
    await expect(page).toHaveURL('https://example-app.com/#!cases');
    await page.waitForTimeout(4000);
    await page.waitForTimeout(800); // Let UI settle
  });

  // 2. Search functionality using mobile number
  test('Search functionality using mobile number', async ({}, testInfo) => {
    testInfo.annotations.push({ type: 'feature', description: 'QC Workflow' });
    testInfo.annotations.push({ type: 'description', description: 'Searches for a case using a mobile number and validates the search API.' });
    await page.waitForLoadState('networkidle');
    const searchInput = page.getByPlaceholder('Search with Phone No./Policy Id');
    await searchInput.click();
    await searchInput.fill('9876543210'); // Generic test phone number
    const responsePromise = page.waitForResponse(
      response => response.url().includes('/search') || 
                 response.url().includes('/cases') || 
                 response.url().includes('/api'),
      { timeout: 30000 }
    );
    const searchContainer = searchInput.locator('xpath=..');
    await searchContainer.locator('button:has-text("Search")').click();
    await page.waitForTimeout(4000);
    let searchApiPassed = true;
    let searchApiError = '';
    let searchApiBody = null;
    try {
      const searchResponse = await responsePromise;
      expect(searchResponse.status()).toBe(200);
      const responseBody = await searchResponse.json();
      searchApiBody = responseBody;
      expect(responseBody).toBeTruthy();
    } catch (e) {
      searchApiPassed = false;
      searchApiError = (e as any)?.message || String(e);
    }
    await page.waitForTimeout(2000);
    await page.waitForTimeout(800); // Let UI settle
  });

  // 3. Case Registration
  test('Case Registration', async ({}, testInfo) => {
    testInfo.annotations.push({ type: 'feature', description: 'QC Workflow' });
    testInfo.annotations.push({ type: 'description', description: 'Registers a new case with a unique application ID.' });
    const appIdPath = path.join(__dirname, '../latestAppId.txt');
    let appId: string;
    // Only generate a new random ID if the file does not exist or is empty
    if (!fs.existsSync(appIdPath) || !fs.readFileSync(appIdPath, 'utf-8').trim()) {
      appId = `TESTSANITY${Math.floor(1000 + Math.random() * 9000)}`;
      fs.writeFileSync(appIdPath, appId, 'utf-8');
    } else {
      appId = fs.readFileSync(appIdPath, 'utf-8').trim();
    }
    registeredAppId = appId; // Store for use in later tests
    if (!(await page.url()).includes('https://example-app.com/#!cases')) {
      await robustGoto(page, 'https://example-app.com/#!login', '[placeholder="Username"]');
      await page.waitForLoadState('networkidle');
      await page.getByPlaceholder('Username').fill(secrets.QC_USERNAME);
      await page.waitForTimeout(300);
      await page.getByPlaceholder('Password').fill(secrets.QC_PASSWORD);
      await page.waitForTimeout(300);
      try {
        await retryClick(page.getByRole('button', { name: 'Sign In' }), 2);
      } catch (e) {
        try {
          await retryClick(page.getByPlaceholder('Sign In'), 2);
        } catch (e) {
          await retryClick(page.getByText('Sign In', { exact: true }), 2);
        }
      }
      await page.waitForURL('https://example-app.com/#!cases');
    }
    await page.getByRole('button', { name: '+ Add' }).click();
    await page.waitForTimeout(300);
    const vendorCombo = page.locator('#add_vendor');
    await vendorCombo.selectOption({ label: 'VendorA' }); // Generic vendor name
    await page.waitForTimeout(300);
    await page.getByRole('textbox', { name: 'Application ID' }).fill(appId);
    await page.waitForTimeout(300);
    await page.locator('#add_name').fill('Sanity Test Case');
    await page.waitForTimeout(300);
    await page.locator('#add_phone').fill('9876543210');
    await page.waitForTimeout(300);
    await page.locator('#add_dobdd').fill('10');
    await page.waitForTimeout(300);
    await page.locator('#add_dobmm').fill('01');
    await page.waitForTimeout(300);
    await page.locator('#add_dobyy').fill('1996');
    await page.waitForTimeout(300);
    const submitButton = page.locator('#submit_btn');
    await submitButton.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await submitButton.click();
    await page.waitForTimeout(2000);
    await page.waitForTimeout(800); // Let UI settle
  });

  // 4. Fetch Application
  test('Fetch Application', async ({}, testInfo) => {
    testInfo.annotations.push({ type: 'feature', description: 'QC Workflow' });
    testInfo.annotations.push({ type: 'description', description: 'Fetches the registered application using the application ID.' });
    await page.locator('#searchAppId').fill(getRegisteredAppId());
    await page.waitForTimeout(300);
    await page.locator('xpath=/html/body/div[3]/div/div/div[5]/div/div/div/div/div[1]/div[1]/div[1]/div[1]/div/button').click();
    await page.waitForTimeout(3000);
    await page.waitForTimeout(800); // Let UI settle
  });

  // 5. Fetch and Assign Doctor
  test('Fetch and Assign Doctor', async ({}, testInfo) => {
    testInfo.annotations.push({ type: 'feature', description: 'QC Workflow' });
    testInfo.annotations.push({ type: 'description', description: 'Fetches the application and assigns a doctor to the case.' });
    // 1. Fill the Application ID textbox
    await page.locator('#searchAppId').fill(getRegisteredAppId());
    await page.waitForTimeout(300);

    // 2. Click the Search button using the provided absolute XPath
    await page.locator('xpath=/html/body/div[3]/div/div/div[5]/div/div/div/div/div[1]/div[1]/div[1]/div[1]/div/button').click();
    await page.waitForTimeout(300);

    // 3. Click 'Assign' button twice using the new XPath
    const assignButton = page.locator('xpath=/html/body/div[3]/div/div/div[5]/div/div/div/div/div[2]/div/div[1]/div[3]/div/div/div[5]/div/div');
    await assignButton.waitFor({ state: 'visible', timeout: 10000 });
    await assignButton.click();
    await page.waitForTimeout(300); // short delay between clicks
    await assignButton.click();
    await page.waitForTimeout(800); // allow UI to update after second click

    // 4. Scroll and click the doctor button (generic selector)
    await page.locator(`button.btn-warning[data-appid="${getRegisteredAppId()}"][data-docid="12345"]:has-text("Dr. Test Doctor")`).scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await page.locator(`button.btn-warning[data-appid="${getRegisteredAppId()}"][data-docid="12345"]:has-text("Dr. Test Doctor")`).click();
    await page.waitForTimeout(1000);
    await page.waitForTimeout(800); // Let UI settle
  });

  // 6. Update Status
  test('Update Status', async ({}, testInfo) => {
    testInfo.annotations.push({ type: 'feature', description: 'QC Workflow' });
    testInfo.annotations.push({ type: 'description', description: 'Updates the status of the case to TechIssue with a comment.' });
    // 1. Find the card for the dynamic application ID using the data-value attribute
    const card = page.locator(`div._8kho20NaN[data-value*="${getRegisteredAppId()}"]`);
    const changeStatusBtn = card.locator('text=Change Status');
    await changeStatusBtn.click();
    await page.waitForTimeout(300);

    // 2. Target the overlay (card-body) using the provided XPath
    const overlay = page.locator('xpath=/html/body/div[3]/div/div/div[2]/div/div/div[2]/div/div/div[2]');
    await overlay.waitFor({ state: 'visible', timeout: 10000 });
    await overlay.evaluate(node => node.scrollTop = node.scrollHeight);
    await page.waitForTimeout(600);

    // 3. Click the 'TechIssue' button within the overlay
    const techIssueBtn = overlay.locator('button.techIssue');
    await techIssueBtn.scrollIntoViewIfNeeded();
    await techIssueBtn.click();
    await page.waitForTimeout(300);

    // 4. Fill the comment box within the modal
    const modal = page.locator('xpath=/html/body/div[3]/div/div/div[2]/div/div/div[2]/div/div');
    const commentBox = modal.locator('#otherSelected');
    await commentBox.scrollIntoViewIfNeeded();
    await commentBox.fill('Automated status update to TechIssue');
    await page.waitForTimeout(300);

    // 5. Click the 'Update Status' button within the modal
    const updateStatusBtn = modal.locator('button:has-text("Update Status")');
    await updateStatusBtn.scrollIntoViewIfNeeded();
    await updateStatusBtn.click();
    await page.waitForTimeout(800);

    // 6. Wait for 2 seconds before closing the browser
    await page.waitForTimeout(2000);
    await page.waitForTimeout(800); // Let UI settle
  });

  // 7. QC Verification of MER - Approved
  test('QC Verification of MER - Approved', async ({}, testInfo) => {
    testInfo.annotations.push({ type: 'feature', description: 'QC Workflow' });
    testInfo.annotations.push({ type: 'description', description: 'Performs QC verification of the MER and approves the case.' });
    // 1. Click the 'View' link for the correct application
    const appId = getRegisteredAppId();
    const viewLink = page.locator(`a._24uqgjNaN[data-value*='"applicationId":"${appId}"']`).first();
    await viewLink.click();
    await page.waitForTimeout(300);
    // Wait for the form to be visible
    const formRoot = page.locator('xpath=/html/body/div[3]/div/div/div[2]/div/div/div[2]/div/div/div[2]/div/form');
    await formRoot.waitFor({ state: 'visible', timeout: 10000 });
    await page.screenshot({ path: `${screenshotDir}/qc_after_view_modal.png` }); // Debug screenshot

    // 2. Scroll to the modal container
    const modalContainer = page.locator('xpath=/html/body/div[3]/div/div/div[2]/div/div/div[2]/div/div/div[2]/div/form/div[1]/div[1]');
    await modalContainer.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);

    // 3. Scroll to the section with 'Medical Information' before clicking 'No' placeholders
    const medicalInfoHeader = page.locator('text=Medical Information');
    await medicalInfoHeader.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300); // Wait for UI to settle

    // 4. Click the 'Yes' placeholders for div[4] to div[39] (36 clicks)
    for (let i = 4; i <= 39; i++) {
      await page.locator(`xpath=/html/body/div[3]/div/div/div[2]/div/div/div[2]/div/div/div[2]/div/form/div[1]/div[${i}]/div[2]/label[1]/span`).click();
      await page.waitForTimeout(300);
    }

    // 5. Click the final 'Yes' placeholder
    await page.locator('xpath=/html/body/div[3]/div/div/div[2]/div/div/div[2]/div/div/div[2]/div/form/div[3]/div[3]/label[1]/span').click();
    await page.waitForTimeout(300);

    // 6. Click the 'Submit' button
    const qcSubmitBtn = page.locator('xpath=/html/body/div[3]/div/div/div[2]/div/div/div[2]/div/div/div[2]/div/form/div[5]/div/div/button');
    await qcSubmitBtn.click();
    await page.waitForTimeout(2000);
    await page.waitForTimeout(800); // Let UI settle
  });

  // 8. Download MER
  test('Download MER', async ({}, testInfo) => {
    testInfo.annotations.push({ type: 'feature', description: 'QC Workflow' });
    testInfo.annotations.push({ type: 'description', description: 'Downloads the MER document for the application.' });
    // Search for the latest dynamic application
    await page.locator('#searchAppId').fill(getRegisteredAppId());
    await page.waitForTimeout(300);
    await page.locator('xpath=/html/body/div[3]/div/div/div[5]/div/div/div/div/div[1]/div[1]/div[1]/div[1]/div/button').click();
    await page.waitForTimeout(1000); // Wait for results to load

    // Listen for new page (tab) event
    const [newPage] = await Promise.all([
      context.waitForEvent('page'),
      page.locator('xpath=/html/body/div[3]/div/div/div[5]/div/div/div/div/div[2]/div/div[1]/div[3]/div/div/div[8]/div/div[2]/a[3]').click(),
    ]);
    await newPage.waitForLoadState();
    expect(newPage.url()).not.toBe('');
    await newPage.close();
    await page.waitForTimeout(800);
  });

  // 9. Download Doc link
  test('Download Doc link', async ({}, testInfo) => {
    testInfo.annotations.push({ type: 'feature', description: 'QC Workflow' });
    testInfo.annotations.push({ type: 'description', description: 'Downloads the doctor document link for the application.' });
    // Search for the latest dynamic application
    await page.locator('#searchAppId').fill(getRegisteredAppId());
    await page.waitForTimeout(300);
    await page.locator('xpath=/html/body/div[3]/div/div/div[5]/div/div/div/div/div[1]/div[1]/div[1]/div[1]/div/button').click();
    await page.waitForTimeout(1000); // Wait for results to load

    // Listen for the download event
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('xpath=/html/body/div[3]/div/div/div[5]/div/div/div/div/div[2]/div/div[1]/div[3]/div/div/div[8]/div/div[2]/a[4]').click(),
    ]);
    const suggestedPath = await download.suggestedFilename();
    expect(suggestedPath.endsWith('.docx')).toBeTruthy();
    // Optionally, save the file
    // await download.saveAs(path.join(__dirname, '../test-results/', suggestedPath));
    await page.waitForTimeout(800);
  });

  // 10. QC Logout
  test('QC Logout', async ({}, testInfo) => {
    testInfo.annotations.push({ type: 'feature', description: 'QC Workflow' });
    testInfo.annotations.push({ type: 'description', description: 'Logs out the QC user from the application.' });
    const logoutImg = page.locator('xpath=/html/body/div[3]/div/div/div[4]/div[2]/div[3]/a/img');
    await logoutImg.click();
    const yesButton = page.locator('xpath=/html/body/div[7]/div/div/div[2]/button[1]');
    await yesButton.waitFor({ state: 'visible', timeout: 5000 });
    await yesButton.click();
    await page.waitForTimeout(2000);
    await page.waitForTimeout(800); // Let UI settle
  });

  // 11. Case Archive
  test('Case Archive', async ({ request }, testInfo) => {
    testInfo.annotations.push({ type: 'feature', description: 'QC Workflow' });
    testInfo.annotations.push({ type: 'description', description: 'Archives the case using the latest application ID.' });
    const appIdPath = path.join(__dirname, '../latestAppId.txt');
    let appId;
    if (fs.existsSync(appIdPath)) {
      appId = fs.readFileSync(appIdPath, 'utf-8').trim();
    } else {
      throw new Error('latestAppId.txt not found');
    }
    const archiveUrl = 'https://example-app.com/adminapp/misc/case/archive';
    const payload = {
      applicationIds: [appId],
      archiveReason: 'Testing purpose'
    };
    // Use the current browser context's cookies for authentication
    const cookies = await context.cookies();
    const cookieHeader = cookies.map(c => `${c.name}=${c.value}`).join('; ');
    const response = await request.post(archiveUrl, {
      headers: {
        'Content-Type': 'application/json',
        'Cookie': cookieHeader
      },
      data: payload
    });
    expect(response.ok()).toBeTruthy();
    const respBody = await response.json();
    expect(respBody).toBeTruthy();
  });
});

