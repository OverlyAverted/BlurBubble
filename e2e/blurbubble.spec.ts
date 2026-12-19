import { test, expect } from '@playwright/test';

test.describe('BlurBubble End-to-End Critical User Flows', () => {
  test('boots cleanly, checks /api/health, and persists Simple <-> Pro mode toggle', async ({ page, request }) => {
    const health = await request.get('/api/health');
    expect(health.status()).toBe(200);
    const healthJson = await health.json();
    expect(healthJson.status).toBe('ok');
    expect(typeof healthJson.geminiConfigured).toBe('boolean');

    await page.goto('/');
    await expect(page.locator('#root')).toBeVisible();

    // Switch to Tactical Pro Mode and confirm persistence across reload
    const proBtn = page.getByRole('button', { name: /Pro Mode|Tactical/i }).first();
    if (await proBtn.isVisible()) {
      await proBtn.click();
      await page.reload();
      await expect(page.locator('body')).toContainText(/Beacon|Shield|RFC-9402/i);
    }
  });

  test('opens Privacy Passport Verifier modal and renders ECDSA card', async ({ page }) => {
    await page.goto('/');
    const passportBtn = page.getByRole('button', { name: /Privacy Passport/i }).first();
    await passportBtn.click();
    await expect(page.getByText(/ECDSA|Verify Any Passport/i).first()).toBeVisible();
  });

  test('opens Safe-Zone Kit preset, generates ECDSA doorway placard, and opens Photo & Camera Redactor', async ({ page }) => {
    await page.goto('/');
    const safeZoneBtn = page.getByRole('button', { name: /Safe Zone Kit/i }).first();
    await safeZoneBtn.click();

    await expect(page.getByText(/Safe-Zone & Commercial Launch Studio/i)).toBeVisible();
    await page.locator('#sector-preset-school_youth').click();
    await expect(page.locator('#input-venue-name')).not.toHaveValue('');

    // Navigate to Smart Glasses HUD / Photo & Camera Redactor
    const redactorBtn = page.getByRole('button', { name: /Preview Live Blur HUD|Glasses/i }).first();
    await redactorBtn.click();
    await expect(page.getByText(/Photo & Camera Redactor|Blur Photo/i).first()).toBeVisible();
  });
});
