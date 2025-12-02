import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import path from 'node:path';

const INDEX_PATH = `file://${path.resolve(__dirname, '..', 'index.html')}`;

async function completeProfileSetup(page: Page, name: string) {
  await page.fill('#playerNameInput', name);
  await page.click('#playerNameConfirm');
  await expect(page.locator('#nameOverlay')).toHaveClass(/screen-hidden/);
}

async function startEasyRun(page: Page) {
  const overlay = page.locator('#modeOverlay');
  const confirmButton = page.locator('#difficultyConfirmButton');
  await page.click('#menuStartButton');
  await expect(overlay).not.toHaveClass(/screen-hidden/);
  await expect(confirmButton).toBeEnabled();
  await confirmButton.click();
  await expect(overlay).toHaveClass(/screen-hidden/);
  await expect(page.locator('#gameWrapper')).not.toHaveClass(/screen-hidden/);
}

test('tower upgrade button applies the upgrade', async ({ page }) => {
  await page.goto(INDEX_PATH);
  await completeProfileSetup(page, 'Test Pilot');
  await startEasyRun(page);

  const slot = page.locator('#whiteBallSlot');
  await slot.click();

  const map = page.locator('.map');
  await map.click({ position: { x: 450, y: 260 } });

  const tower = page.locator('.tower-instance').first();
  await expect(tower).toBeVisible();
  await tower.click();

  await page.click('#startButton');

  const upgradeBtn = page.locator('#unitUpgradeButton');
  const unitInfoTitle = page.locator('#unitInfo .title');
  await upgradeBtn.waitFor({ state: 'visible' });
  await expect(upgradeBtn).toBeEnabled();

  const moneyAmount = page.locator('#moneyAmount');
  const moneyBefore = await moneyAmount.innerText();

  await upgradeBtn.click();

  await expect(tower).toHaveClass(/upgraded/);
  await expect(unitInfoTitle).toHaveText(/Tier 1/);
  await expect(upgradeBtn).toBeDisabled();
  await expect(upgradeBtn).toHaveText(/Cost \$120/);
  await expect(moneyAmount).not.toHaveText(moneyBefore);

  await page.evaluate(() => {
    (window as any).__debugAddMoney?.(200);
  });

  await expect(upgradeBtn).toBeEnabled();
  await upgradeBtn.click();

  await expect(tower).toHaveClass(/maxed/);
  await expect(unitInfoTitle).toHaveText(/Tier 2/);
  await expect(upgradeBtn).toBeDisabled();
  await expect(upgradeBtn).toHaveText(/Max Level Reached/);
  await expect(moneyAmount).toHaveText('$110');
});

test('mode picker restricts locked difficulties', async ({ page }) => {
  await page.goto(INDEX_PATH);
  await completeProfileSetup(page, 'Mode Tester');
  const startButton = page.locator('#menuStartButton');
  await expect(startButton).toBeEnabled();
  await startButton.click();

  const overlay = page.locator('#modeOverlay');
  await expect(overlay).not.toHaveClass(/screen-hidden/);

  const easyCard = overlay.locator('[data-difficulty-card="easy"]');
  const mediumCard = overlay.locator('[data-difficulty-card="medium"]');
  const hardCard = overlay.locator('[data-difficulty-card="hard"]');

  await expect(easyCard).toHaveClass(/selected/);
  await expect(mediumCard).not.toHaveClass(/selected/);
  await expect(hardCard).not.toHaveClass(/selected/);
  await expect(mediumCard).not.toHaveAttribute('aria-disabled', 'true');
  await expect(hardCard).toHaveAttribute('aria-disabled', 'true');

  await page.click('#difficultyConfirmButton');
  await expect(overlay).toHaveClass(/screen-hidden/);
  await expect(page.locator('#moneyAmount')).toHaveText('$130');
});

test('player can sell a tower for a refund', async ({ page }) => {
  await page.goto(INDEX_PATH);
  await completeProfileSetup(page, 'Sell Tester');
  await startEasyRun(page);

  const slot = page.locator('#whiteBallSlot');
  await slot.click();

  const map = page.locator('.map');
  await map.click({ position: { x: 460, y: 260 } });

  const moneyAmount = page.locator('#moneyAmount');
  await expect(moneyAmount).toHaveText('$80');

  const tower = page.locator('.tower-instance').first();
  await tower.click();

  const sellBtn = page.locator('#unitSellButton');
  await sellBtn.waitFor({ state: 'visible' });
  await expect(sellBtn).toBeEnabled();
  await sellBtn.click();

  await expect(page.locator('.tower-instance')).toHaveCount(0);
  await expect(moneyAmount).toHaveText('$105');
});

test('victory overlay reuses the mode picker flow', async ({ page }) => {
  await page.goto(INDEX_PATH);
  await completeProfileSetup(page, 'Victory Tester');
  await startEasyRun(page);

  await page.evaluate(() => {
    (window as any).__debugForceVictory();
  });

  const overlay = page.locator('#modeOverlay');
  await expect(overlay).not.toHaveClass(/screen-hidden/);
  const hardCard = overlay.locator('[data-difficulty-card="hard"]').first();
  await expect(hardCard).toHaveAttribute('aria-disabled', 'true');
  await page.click('#difficultyConfirmButton');

  await expect(overlay).toHaveClass(/screen-hidden/);
  await expect(page.locator('#startButton')).toHaveText('Start Wave 1');
  await expect(page.locator('#moneyAmount')).toHaveText('$130');
});

test('clearing easy unlocks the blue ball unit', async ({ page }) => {
  await page.goto(INDEX_PATH);
  await completeProfileSetup(page, 'Blue Hunter');
  await startEasyRun(page);

  const blueSlot = page.locator('#blueBallSlot');
  await expect(blueSlot).toHaveCount(0);

  await page.evaluate(() => {
    (window as any).__debugForceVictory();
  });

  const overlay = page.locator('#modeOverlay');
  await expect(overlay).not.toHaveClass(/screen-hidden/);
  await page.click('#difficultyConfirmButton');
  await expect(overlay).toHaveClass(/screen-hidden/);

  await expect(blueSlot).toHaveCount(1);
  await expect(blueSlot).toHaveClass(/equipped/);

  await page.evaluate(() => {
    (window as any).__debugAddMoney?.(300);
  });

  await blueSlot.click();
  const map = page.locator('.map');
  await map.click({ position: { x: 520, y: 280 } });

  const towers = page.locator('.tower-instance');
  await expect(towers).toHaveCount(1);
  const blueTower = towers.first();
  await expect(blueTower).toHaveAttribute('data-unit-type', 'blueBall');

  await blueTower.click();
  await expect(page.locator('#unitInfo .title')).toContainText('Blue Ball');
  await expect(page.locator('[data-unit-info="damage"]')).toHaveText('1.5');
  await expect(page.locator('[data-unit-info="range"]')).toHaveText('45');
  await expect(page.locator('[data-unit-info="speed"]')).toHaveText('0.10s');
});
