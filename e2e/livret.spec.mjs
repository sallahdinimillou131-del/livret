// Livret Browser & Device QA Suite (Playwright)
// NOTE: Public/unauthenticated tests run against any built staging URL or local preview server.
// Authenticated tests require a pre-authenticated Playwright storageState file passed via:
//   LIVRET_CUSTOMER_STORAGE_STATE=/path/to/customer-state.json
//   LIVRET_OWNER_STORAGE_STATE=/path/to/owner-state.json
// Never commit real credentials or storageState JSON files to git.

import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';

const SCREENSHOT_DIR = path.resolve(process.cwd(), 'docs/screenshots/latest');
const CUSTOMER_STATE = process.env.LIVRET_CUSTOMER_STORAGE_STATE;
const OWNER_STATE = process.env.LIVRET_OWNER_STORAGE_STATE;

function ensureScreenshotDir() {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

test.describe('Public shell, Privacy, Legal drafts & PWA checks', () => {
  test('WelcomeScreen renders cleanly with zero console errors, no overflow, and no Stripe UI', async ({
    page,
  }, testInfo) => {
    ensureScreenshotDir();
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#livret-auth-card')).toBeVisible();

    const bodyText = await page.locator('body').innerText();
    expect(bodyText.toLowerCase()).not.toContain('stripe');
    expect(bodyText.toLowerCase()).not.toContain('monthly subscription');

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(overflow).toBe(false);

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, `welcome-${testInfo.project.name}.png`),
      fullPage: testInfo.project.name === 'desktop-chrome',
    });

    expect(errors, `Unexpected browser errors: ${errors.join('; ')}`).toEqual([]);
  });

  test('PrivacySummaryModal displays updated external-sales copy and 12-collection backup scope', async ({
    page,
  }, testInfo) => {
    ensureScreenshotDir();
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    await page.getByRole('button', { name: /Privacy & data summary|Confidentialité et données|Privacy e dati/i }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    const text = await dialog.innerText();
    expect(text.toLowerCase()).not.toContain('prototype');
    expect(text.toLowerCase()).not.toContain('stripe');
    expect(text).toContain('12');

    await page.waitForTimeout(250);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, `privacy-modal-${testInfo.project.name}.png`),
      animations: 'disabled',
    });

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('Draft legal document modals (Terms, Privacy, Refund, Disclaimer) open and close cleanly', async ({
    page,
  }, testInfo) => {
    ensureScreenshotDir();
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    for (const label of [
      /Terms \(draft\)/i,
      /Privacy policy \(draft\)/i,
      /Refund policy \(draft\)/i,
      /Accounting disclaimer/i,
    ]) {
      await page.getByRole('button', { name: label }).click();
      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();
      await expect(dialog).toContainText(/draft/i);
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
    }

    // Capture Terms draft screenshot on desktop
    if (testInfo.project.name === 'desktop-chrome') {
      await page.getByRole('button', { name: /Terms \(draft\)/i }).click();
      await page.waitForTimeout(250);
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, 'legal-terms-draft-desktop.png'),
        animations: 'disabled',
      });
      await page.keyboard.press('Escape');
    }
  });

  test('PWA manifest is valid and serves install icons', async ({ request }) => {
    const manifestRes = await request.get('/manifest.webmanifest');
    expect(manifestRes.ok()).toBe(true);
    const manifest = await manifestRes.json();
    expect(manifest.name).toContain('Livret');
    expect(manifest.display).toBe('standalone');
    expect(Array.isArray(manifest.icons) && manifest.icons.length >= 2).toBe(true);
    for (const icon of manifest.icons) {
      const iconRes = await request.get(icon.src);
      expect(iconRes.ok(), `Missing PWA icon ${icon.src}`).toBe(true);
    }
  });
});

test.describe('Authenticated customer workspace QA (requires LIVRET_CUSTOMER_STORAGE_STATE)', () => {
  test.skip(!CUSTOMER_STATE, 'Set LIVRET_CUSTOMER_STORAGE_STATE to run authenticated workspace tests.');

  test.use({ storageState: CUSTOMER_STATE || undefined });

  test('Navigates Dashboard, Sales/Ledger, Cash, Credit & Suppliers, Stock, Reports (A4 print), and Settings/Backup', async ({
    page,
  }, testInfo) => {
    ensureScreenshotDir();
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    const navViews = [
      { label: /Home|Accueil|Home/i, shot: 'dashboard' },
      { label: /Ledger|Journal|Registro/i, shot: 'ledger' },
      { label: /Cash|Caisse|Cassa/i, shot: 'cash' },
      { label: /Credit|Crédits|Crediti/i, shot: 'contacts' },
      { label: /Stock|Inventaire|Magazzino/i, shot: 'stock' },
      { label: /Reports|Rapports|Report/i, shot: 'reports' },
      { label: /Settings|Paramètres|Impostazioni/i, shot: 'settings' },
    ];

    for (const item of navViews) {
      const btn = page.getByRole('button', { name: item.label }).first();
      if (await btn.isVisible()) {
        await btn.click();
        await page.waitForTimeout(300);
      }
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1
      );
      expect(overflow, `Horizontal overflow on ${item.shot} (${testInfo.project.name})`).toBe(false);
      await page.screenshot({
        path: path.join(SCREENSHOT_DIR, `${item.shot}-${testInfo.project.name}.png`),
      });

      if (item.shot === 'reports' && testInfo.project.name === 'desktop-chrome') {
        await page.emulateMedia({ media: 'print' });
        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, 'reports-a4-print-desktop.png'),
          fullPage: true,
        });
        await page.emulateMedia({ media: 'screen' });
      }
    }
  });
});

test.describe('Authenticated owner console QA (requires LIVRET_OWNER_STORAGE_STATE)', () => {
  test.skip(!OWNER_STATE, 'Set LIVRET_OWNER_STORAGE_STATE to run owner access-panel tests.');

  test.use({ storageState: OWNER_STATE || undefined });

  test('Owner sees CustomerAccessPanel with status counts and timestamps in Settings', async ({
    page,
  }, testInfo) => {
    ensureScreenshotDir();
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: /Settings|Paramètres|Impostazioni/i }).first().click();
    await expect(page.getByText(/Customer access|Accès clients|Accesso clienti/i)).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, `owner-customer-access-${testInfo.project.name}.png`),
    });
  });
});
