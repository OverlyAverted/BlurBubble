import { test, expect } from '@playwright/test';

test.describe('BlurBubble End-to-End Critical User Flows', () => {
  test('boots cleanly, checks /api/health, and persists Simple <-> Pro mode toggle', async ({ page, request }) => {
    const health = await request.get('/api/health');
    expect(health.status()).toBe(200);
    const healthJson = await health.json();
    expect(healthJson.ok).toBe(true);
    expect(typeof healthJson.geminiConfigured).toBe('boolean');
    expect(typeof healthJson.emailConfigured).toBe('boolean');

    await page.goto('/');
    await expect(page.locator('#root')).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');

    // Switch to Tactical Pro Mode and confirm persistence across reload
    const proBtn = page.getByRole('button', { name: /Pro & Simulator Lab|Pro Mode|Tactical/i }).first();
    if (await proBtn.isVisible()) {
      await proBtn.click();
      await page.reload();
      await expect(page.locator('body')).toContainText(/Beacon|Shield|RFC-9402/i);
    }
  });

  test('opens Privacy Passport Verifier modal, verifies dialog role, and closes on Escape', async ({ page }) => {
    await page.goto('/');
    const passportBtn = page.getByRole('button', { name: /Privacy Passport/i }).first();
    await passportBtn.click();
    const dialog = page.getByRole('dialog').first();
    await expect(dialog).toBeVisible();
    await expect(page.getByText(/ECDSA|Verify Any Passport/i).first()).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('opens Safe-Zone Kit preset, generates ECDSA doorway placard, and opens Photo & Camera Redactor', async ({ page }) => {
    await page.goto('/');
    const safeZoneBtn = page.getByRole('button', { name: /Safe Zone Kit/i }).first();
    if (await safeZoneBtn.isVisible()) {
      await safeZoneBtn.click();
      await expect(page.getByText(/Safe-Zone & Commercial Launch Studio/i)).toBeVisible();
      await page.locator('#sector-preset-school_youth').click();
      await expect(page.locator('#input-venue-name')).not.toHaveValue('');
    } else {
      await page.getByRole('button', { name: /Safe Zone & Vault/i }).first().click();
      await expect(page.getByText(/Safe-Zone|Doorway|Placard/i).first()).toBeVisible();
    }

    // Navigate to Smart Glasses HUD / Photo & Camera Redactor
    const redactorBtn = page.getByRole('button', { name: /Photo & Camera|Preview Live Blur HUD|Glasses/i }).first();
    await redactorBtn.click();
    await expect(page.getByText(/Photo & Camera Redactor|Blur Photo|Live Camera/i).first()).toBeVisible();
  });

  test('rejects unknown API routes with JSON 404 instead of SPA HTML', async ({ request }) => {
    const res = await request.get('/api/does-not-exist-e2e');
    expect(res.status()).toBe(404);
    expect(res.headers()['content-type'] || '').toContain('application/json');
    const body = await res.json();
    expect(body.error).toBe('API endpoint not found.');
  });
});
