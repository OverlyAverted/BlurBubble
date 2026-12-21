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
    if (!(await passportBtn.isVisible())) {
      await page.locator('#simple-actions-dropdown-btn').click();
    }
    await expect(passportBtn).toBeVisible();
    await passportBtn.click();
    const dialog = page.getByRole('dialog').first();
    await expect(dialog).toBeVisible();
    await expect(page.getByText(/ECDSA|Verify Any Passport/i).first()).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('opens Safe-Zone Kit preset, generates ECDSA doorway placard, and opens Photo & Camera Redactor', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /Safe Zone & Vault/i }).first().click();
    await expect(page.getByText(/Safe-Zone|Doorway|Placard/i).first()).toBeVisible();
    await page.locator('#sector-preset-school_youth').click();
    await expect(page.locator('#input-venue-name')).not.toHaveValue('');

    // Navigate to Smart Glasses HUD / Photo & Camera Redactor
    const redactorBtn = page.getByRole('button', { name: /Photo & Camera|Preview Live Blur HUD|Glasses/i }).first();
    await redactorBtn.click();
    await expect(page.getByText(/Photo & Camera Redactor|Blur Photo|Live Camera/i).first()).toBeVisible();
  });

  test('renders Quick Start checklist and switches cleanly to High-Visibility light theme', async ({ page }) => {
    await page.goto('/');
    const quickStart = page.locator('#quick-start-checklist');
    if (await quickStart.isVisible()) {
      await expect(page.locator('#quickstart-step-blur')).toBeVisible();
      await expect(page.locator('#quickstart-step-passport')).toBeVisible();
      await expect(page.locator('#quickstart-step-safezone')).toBeVisible();
    }

    // Open interface customizer if needed and verify theme toggle flips html.dark class cleanly
    const lightBtn = page.getByRole('button', { name: /High Visibility|Light/i }).first();
    if (await lightBtn.isVisible()) {
      await lightBtn.click();
      await expect(page.locator('html')).not.toHaveClass(/\bdark\b/);
    }
  });

  test('rejects unknown API routes with JSON 404 instead of SPA HTML', async ({ request }) => {
    const res = await request.get('/api/does-not-exist-e2e');
    expect(res.status()).toBe(404);
    expect(res.headers()['content-type'] || '').toContain('application/json');
    const body = await res.json();
    expect(body.error).toBe('API endpoint not found.');
  });

  test('serves PWA manifest with OS Share Target and SW share handler', async ({ request }) => {
    const manifestRes = await request.get('/manifest.webmanifest');
    expect(manifestRes.status()).toBe(200);
    const manifest = await manifestRes.json();
    expect(manifest.display).toBe('standalone');
    expect(manifest.share_target?.action).toBe('/share-target');
    expect(manifest.share_target?.method).toBe('POST');

    const swHandler = await request.get('/sw-share-target.js');
    expect(swHandler.status()).toBe(200);
  });

  test('loads Photo Redactor with Bg Inpaint, Demo Photo, selective keep toggle, and Live Beacon Link', async ({ page }) => {
    await page.goto('/?tab=webcam');
    await expect(page.getByRole('button', { name: /Bg Inpaint/i }).first()).toBeVisible({ timeout: 15000 });
    await page.locator('#btn-load-sample-photo').click();
    await expect(page.locator('#btn-save-exif-free-png')).toBeEnabled({ timeout: 15000 });
    await expect(page.locator('#btn-zone-keep-toggle')).toBeVisible({ timeout: 15000 });
    await page.locator('#btn-zone-keep-toggle').click();
    await expect(page.locator('#btn-zone-keep-toggle')).toContainText(/Keep Visible/i);

    const liveLinkBtn = page.locator('#btn-toggle-live-beacon-link');
    if (await liveLinkBtn.isVisible()) {
      await liveLinkBtn.click();
      await expect(page.getByText(/Live Beacon Link|Room Code/i).first()).toBeVisible();
    }
  });

  test('maintains clean layout with zero horizontal overflow at 390px mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.locator('#root')).toBeVisible();
    const metrics = await page.evaluate(() => {
      const overflow = document.documentElement.scrollWidth > window.innerWidth + 1;
      const header = document.querySelector('header');
      const headerHeight = header ? header.getBoundingClientRect().height : 0;
      return { overflow, headerHeight, vh: window.innerHeight };
    });
    expect(metrics.overflow).toBe(false);
    expect(metrics.headerHeight).toBeLessThan(metrics.vh * 0.25);
  });
});
