import { test, expect, chromium } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import { retryClick } from './utils';

const secretsPath = path.join(__dirname, '../secrets.json');
const secrets = JSON.parse(fs.readFileSync(secretsPath, 'utf-8'));

// Utility: Robust navigation with retry if key selector is missing
async function robustGoto(page: any, url: string, selectorToWaitFor: string, maxRetries = 2) {
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    await page.goto(url);
    try {
      await page.waitForSelector(selectorToWaitFor, { timeout: 5000 });
      return; // Success!
    } catch {
      if (attempt === maxRetries - 1) throw new Error('Page failed to load after retries');
      await page.reload();
    }
  }
}

test.describe('Doctor Cases', () => {
  test('Doctor Login', async ({}, testInfo) => {
    testInfo.annotations.push({ type: 'feature', description: 'Doctor Workflow' });
    testInfo.annotations.push({ type: 'description', description: 'Logs in as a doctor and verifies successful authentication.' });
    test.setTimeout(120000); // 2 minutes
    const doctorBrowser = await chromium.launch({ headless: true });
    const doctorContext = await doctorBrowser.newContext();
    const doctorPage = await doctorContext.newPage();
    await robustGoto(doctorPage, 'https://example-app.com/#!login', '[placeholder="Username"]');
    await doctorPage.waitForLoadState('networkidle');
    const doctorUsername = secrets.DOCTOR_USERNAME;
    const doctorPassword = secrets.DOCTOR_PASSWORD;
    if (!doctorUsername || !doctorPassword) throw new Error('Missing doctor credentials!');
    await doctorPage.getByPlaceholder('Username').fill(doctorUsername);
    await doctorPage.getByPlaceholder('Password').fill(doctorPassword);
    try {
      await retryClick(doctorPage.getByRole('button', { name: 'Sign In' }), 2);
    } catch (e) {
      try {
        await doctorPage.getByPlaceholder('Sign In').click();
      } catch (e) {
        await doctorPage.getByText('Sign In', { exact: true }).click();
      }
    }
    await doctorPage.waitForURL('https://example-app.com/#!cases', { timeout: 15000 });
    await doctorPage.waitForTimeout(300);
    // Store context and page for next tests
    global.doctorBrowser = doctorBrowser;
    global.doctorContext = doctorContext;
    global.doctorPage = doctorPage;
  });

  test('Fetch application', async ({}, testInfo) => {
    testInfo.annotations.push({ type: 'feature', description: 'Doctor Workflow' });
    testInfo.annotations.push({ type: 'description', description: 'Fetches the assigned application using the application ID.' });
    const doctorPage = global.doctorPage;
    
    // Dynamic application ID fetch from QC cases
    const latestAppIdPath = path.join(__dirname, '../latestAppId.txt');
    let latestAppId = 'TESTAPP123'; // fallback
    if (fs.existsSync(latestAppIdPath)) {
      latestAppId = fs.readFileSync(latestAppIdPath, 'utf-8').trim();
    }
    
    await doctorPage.getByPlaceholder('Search with ApplicationId ID').fill(latestAppId);
    await doctorPage.waitForTimeout(300);
    await doctorPage.locator('xpath=/html/body/div[3]/div/div/div[5]/div/div/div/div[2]/div[1]/div[1]/div[1]/div[1]/div/button').click();
    await doctorPage.waitForTimeout(1000);
  });

  test('Fetch and fill Diagnosis', async ({}, testInfo) => {
    testInfo.annotations.push({ type: 'feature', description: 'Doctor Workflow' });
    testInfo.annotations.push({ type: 'description', description: 'Fills out the diagnosis form for the assigned application.' });
    const doctorPage = global.doctorPage;
    // Diagnosis steps
    const diagnosisLink = doctorPage.locator('xpath=/html/body/div[3]/div/div/div[5]/div/div/div/div[2]/div[2]/div/div[1]/div[3]/div/div/div[7]/div/div[1]/a[2]');
    await diagnosisLink.waitFor({ state: 'visible', timeout: 10000 });
    const screenshotDir = 'Error_Screenshots';
    if (!fs.existsSync(screenshotDir)) {
      fs.mkdirSync(screenshotDir);
    }
    await doctorPage.screenshot({ path: `${screenshotDir}/doctor_before_diagnosis.png` });
    await diagnosisLink.click();
    await doctorPage.waitForTimeout(300);
    // Dismiss the welcome prompt introduced after navigating to Diagnosis
    try {
      await doctorPage.getByRole('button', { name: /okay/i }).click({ timeout: 1500 });
    } catch {}
    try {
      await doctorPage.locator('xpath=/html/body/div[3]/div/div/div[2]/div/div/div[2]/div/div/div[2]/div/div/button').click({ timeout: 1500 });
    } catch {}
    // Wait for the form to be visible using a more stable approach
    await doctorPage.waitForSelector('form', { timeout: 10000 });
    await doctorPage.screenshot({ path: `${screenshotDir}/doctor_after_diagnosis_modal.png` });
    
    // 1. Click the 1st 'No' placeholder - Educational Qualification
    const firstNoXPath = 'xpath=/html/body/div[3]/div/div/div[2]/div/div/div[2]/div/div/div[2]/form/div/div[3]/div/div[1]/div/div/div[2]/label[2]/span';
    await doctorPage.locator(firstNoXPath).scrollIntoViewIfNeeded();
    await doctorPage.waitForTimeout(500); // Give time for scroll to complete
    await doctorPage.locator(firstNoXPath).click();
    await doctorPage.waitForTimeout(300);
    // 2. Click the 2nd 'No' placeholder - Occupation
    const secondNoXPath = 'xpath=/html/body/div[3]/div/div/div[2]/div/div/div[2]/div/div/div[2]/form/div/div[3]/div/div[2]/div/div/div[2]/label[2]/span';
    await doctorPage.locator(secondNoXPath).scrollIntoViewIfNeeded();
    await doctorPage.waitForTimeout(500); // Give time for scroll to complete
    await doctorPage.locator(secondNoXPath).click();
    await doctorPage.waitForTimeout(300);
    // 3. Type 'testing purpose' in the textbox
    const textboxXPath = 'xpath=/html/body/div[3]/div/div/div[2]/div/div/div[2]/div/div/div[2]/form/div/div[3]/div/div[3]/div/div/div[2]/textarea';
    await doctorPage.locator(textboxXPath).scrollIntoViewIfNeeded();
    await doctorPage.waitForTimeout(500); // Give time for scroll to complete
    await doctorPage.locator(textboxXPath).fill('testing purpose');
    await doctorPage.waitForTimeout(300);
    // 4. Click 'In Feet' placeholder
    const inFeetXPath = 'xpath=/html/body/div[3]/div/div/div[2]/div/div/div[2]/div/div/div[2]/form/div/div[3]/div/div[4]/div/div/div[2]/label[2]/span';
    await doctorPage.locator(inFeetXPath).scrollIntoViewIfNeeded();
    await doctorPage.waitForTimeout(500); // Give time for scroll to complete
    await doctorPage.locator(inFeetXPath).click();
    await doctorPage.waitForTimeout(300);
    // 5. Enter height as 6 in the spinbutton
    const heightXPath = 'xpath=/html/body/div[3]/div/div/div[2]/div/div/div[2]/div/div/div[2]/form/div/div[3]/div/div[4]/div/div[2]/div/input';
    await doctorPage.locator(heightXPath).scrollIntoViewIfNeeded();
    await doctorPage.waitForTimeout(500); // Give time for scroll to complete
    await doctorPage.locator(heightXPath).fill('6');
    await doctorPage.waitForTimeout(300);
    // 6. Enter '80' in the textbox
    const weightXPath = 'xpath=/html/body/div[3]/div/div/div[2]/div/div/div[2]/div/div/div[2]/form/div/div[3]/div/div[5]/div/div/div[2]/textarea';
    await doctorPage.locator(weightXPath).scrollIntoViewIfNeeded();
    await doctorPage.waitForTimeout(500); // Give time for scroll to complete
    await doctorPage.locator(weightXPath).fill('80');
    await doctorPage.waitForTimeout(300);
    // 6.5. Click 'No' placeholder for div[6] (after weight input)
    const sixthNoXPath = 'xpath=/html/body/div[3]/div/div/div[2]/div/div/div[2]/div/div/div[2]/form/div/div[3]/div/div[6]/div/div/div[2]/label[2]/span';
    await doctorPage.locator(sixthNoXPath).scrollIntoViewIfNeeded();
    await doctorPage.waitForTimeout(500); // Give time for scroll to complete
    await doctorPage.locator(sixthNoXPath).click();
    await doctorPage.waitForTimeout(300);
    // 7. Click 'No' placeholder
    const seventhNoXPath = 'xpath=/html/body/div[3]/div/div/div[2]/div/div/div[2]/div/div/div[2]/form/div/div[3]/div/div[7]/div/div/div[2]/label[2]/span';
    await doctorPage.locator(seventhNoXPath).scrollIntoViewIfNeeded();
    await doctorPage.waitForTimeout(500); // Give time for scroll to complete
    await doctorPage.locator(seventhNoXPath).click();
    await doctorPage.waitForTimeout(300);
    // 8. Click 'No' placeholder
    const eighthNoXPath = 'xpath=/html/body/div[3]/div/div/div[2]/div/div/div[2]/div/div/div[2]/form/div/div[3]/div/div[8]/div/div/div[2]/label[2]/span';
    await doctorPage.locator(eighthNoXPath).scrollIntoViewIfNeeded();
    await doctorPage.waitForTimeout(500); // Give time for scroll to complete
    await doctorPage.locator(eighthNoXPath).click();
    await doctorPage.waitForTimeout(300);
    // 9. Click 'No' placeholder
    const ninthNoXPath = 'xpath=/html/body/div[3]/div/div/div[2]/div/div/div[2]/div/div/div[2]/form/div/div[3]/div/div[9]/div/div/div[2]/label[2]/span';
    await doctorPage.locator(ninthNoXPath).scrollIntoViewIfNeeded();
    await doctorPage.waitForTimeout(500); // Give time for scroll to complete
    await doctorPage.locator(ninthNoXPath).click();
    await doctorPage.waitForTimeout(300);
    // 10. Click 'No' placeholder for remaining questions (div[10] to div[36]) - Fast track
    for (let i = 10; i <= 36; i++) {
      const noXPath = `xpath=/html/body/div[3]/div/div/div[2]/div/div/div[2]/div/div/div[2]/form/div/div[3]/div/div[${i}]/div/div/div[2]/label[2]/span`;
      try {
        await doctorPage.locator(noXPath).waitFor({ state: 'visible', timeout: 3000 }); // Reduced to 3 seconds
        await doctorPage.locator(noXPath).click({ timeout: 2000 }); // Direct click with 2 second timeout
      } catch (error) {
        // Skip if element doesn't exist (some divs might not have Yes/No options)
        console.log(`Skipping div[${i}] - element not found or not clickable`);
      }
    }

    // Scroll to and click the callType dropdown
    const callTypeDropdown = doctorPage.locator('xpath=/html/body/div[3]/div/div/div[2]/div/div/div[2]/div/div/div[2]/form/div/div[4]/div/div[2]/div[1]/div/div[2]/select');
    await callTypeDropdown.scrollIntoViewIfNeeded();
    await doctorPage.waitForTimeout(500); // Give time for scroll to complete
    await callTypeDropdown.click();
    await doctorPage.waitForTimeout(300);
    await callTypeDropdown.selectOption({ value: 'OUTBOUND' });
    await doctorPage.waitForTimeout(300);

    // Click the primaryLanguage textbox and select language
    const languageInput = doctorPage.locator('xpath=/html/body/div[3]/div/div/div[2]/div/div/div[2]/div/div/div[2]/form/div/div[4]/div/div[2]/div[3]/div[2]/div[1]/div/div[2]/input');
    await languageInput.scrollIntoViewIfNeeded();
    await doctorPage.waitForTimeout(500); // Give time for scroll to complete
    await languageInput.click();
    await doctorPage.waitForTimeout(300);
    await doctorPage.getByText('English', { exact: false }).click();
    await doctorPage.waitForTimeout(300);

    // Click the 'Yes' span
    const yesSpan = doctorPage.locator('xpath=/html/body/div[3]/div/div/div[2]/div/div/div[2]/div/div/div[2]/form/div/div[4]/div/div[3]/div/div[2]/label[1]/span');
    await yesSpan.scrollIntoViewIfNeeded();
    await doctorPage.waitForTimeout(500); // Give time for scroll to complete
    await yesSpan.click();
    await doctorPage.waitForTimeout(300);

    // Click the 'Submit' button
    const submitBtn = doctorPage.locator('xpath=/html/body/div[3]/div/div/div[2]/div/div/div[2]/div/div/div[2]/form/div/div[5]/div/div[1]/button');
    await submitBtn.scrollIntoViewIfNeeded();
    await doctorPage.waitForTimeout(500); // Give time for scroll to complete
    await submitBtn.click();
    await doctorPage.waitForTimeout(300);

    // Wait for 3 seconds before closing the instance
    await doctorPage.waitForTimeout(3000);
    await global.doctorBrowser.close();
  });
});

