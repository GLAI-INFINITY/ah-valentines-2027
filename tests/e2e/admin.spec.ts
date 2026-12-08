import { test, expect } from '@playwright/test';

test.describe('Admin Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    // Set E2E bypass header for middleware
    await page.setExtraHTTPHeaders({ 'x-e2e-test-bypass': 'true' });
    // Set E2E bypass cookie for client-side auth hooks
    await page.context().addCookies([{ name: 'e2e-test-bypass', value: 'true', domain: 'localhost', path: '/' }]);
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('should access admin dashboard', async ({ page }) => {
    await page.goto('/admin');
    // Use the data-testid attribute for the main dashboard title (unique)
    await expect(page.locator('[data-testid="admin-dashboard-title"]')).toBeVisible({ timeout: 15000 });
  });

  test('should show admin stats cards', async ({ page }) => {
    await page.goto('/admin');
    // Wait for stats to load (they're fetched from API)
    // Stat card titles are rendered as h3 elements in CardTitle
    await expect(page.locator('h3:has-text("Total Users")')).toBeVisible({ timeout: 30000 });
    await expect(page.locator('h3:has-text("Verified Profiles")')).toBeVisible();
    await expect(page.locator('h3:has-text("Eligible Participants")')).toBeVisible();
    await expect(page.locator('h3:has-text("Total Matches")')).toBeVisible();
    await expect(page.locator('h3:has-text("Active Conversations")')).toBeVisible();
    await expect(page.locator('h3:has-text("Pending Reports")')).toBeVisible();
    await expect(page.locator('h3:has-text("Total Blocks")')).toBeVisible();
    await expect(page.locator('h3:has-text("Profiles Created")')).toBeVisible();
  });

  test('should navigate to participants management', async ({ page }) => {
    await page.goto('/admin/participants');
    // Target the h1 with "Participants" text specifically (not the sidebar "Admin Panel")
    await expect(page.locator('main h1:has-text("Participants")')).toBeVisible({ timeout: 15000 });
  });

  test('should search participants', async ({ page }) => {
    await page.goto('/admin/participants');
    await page.waitForSelector('[data-testid="participant-row"]');
    await page.fill('[data-testid="search-input"]', 'Alice');
    await page.press('[data-testid="search-input"]', 'Enter');
    // Wait for the search to complete (page to reload with filtered results)
    await expect(page.locator('[data-testid="participant-row"]').first()).toBeVisible({ timeout: 15000 });
    // Should find Alice
    await expect(page.locator('text=Alice')).toBeVisible();
  });

  test('should filter participants by status', async ({ page }) => {
    await page.goto('/admin/participants');
    await page.selectOption('[data-testid="status-filter"]', 'verified');
    // Wait for the filter to complete
    await expect(page.locator('[data-testid="participant-row"]').first()).toBeVisible({ timeout: 10000 });
    // Should find Alice and Bob (both active/verified)
    await expect(page.locator('text=Alice')).toBeVisible();
    await expect(page.locator('text=Bob')).toBeVisible();
  });

  test('should suspend participant', async ({ page }) => {
    await page.goto('/admin/participants');
    await page.waitForSelector('[data-testid="participant-row"]');
    // Find Alice's row (the one with "Alice" in the display name cell)
    const aliceRow = page.locator('[data-testid="participant-row"]').filter({ hasText: 'Alice' });
    await aliceRow.locator('[data-testid="action-menu-btn"]').click();
    // Wait for dropdown content to be visible (rendered in portal)
    await page.waitForSelector('[data-testid="action-menu-content"]', { timeout: 10000, state: 'attached' });
    // Check if Alice is already suspended (reinstate-btn) or not (suspend-btn)
    const suspendBtn = page.locator('[data-testid="suspend-btn"]');
    const reinstateBtn = page.locator('[data-testid="reinstate-btn"]');

    // If reinstate button exists, Alice is suspended - reinstate first
    if (await reinstateBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await reinstateBtn.click();
      // Wait for reinstate toast
      await expect(page.locator('[role="status"]').first()).toContainText('reinstated', { timeout: 10000 });
      // Re-open menu to suspend
      await aliceRow.locator('[data-testid="action-menu-btn"]').click();
      await page.waitForSelector('[data-testid="action-menu-content"]', { timeout: 10000, state: 'attached' });
    }
    // Now click suspend button
    await suspendBtn.click();
    // The action is direct (no confirmation dialog), wait for toast
    const toast = page.locator('[role="status"]').first();
    await expect(toast).toBeVisible({ timeout: 10000 });
    await expect(toast).toContainText('suspended', { timeout: 10000 });
  });

  test('should navigate to reports management', async ({ page }) => {
    await page.goto('/admin/reports');
    await expect(page.locator('main h1:has-text("Reports")')).toBeVisible({ timeout: 15000 });
  });

  test('should resolve report with warning', async ({ page }) => {
    await page.goto('/admin/reports');
    await page.waitForSelector('[data-testid="report-row"]', { timeout: 15000 });
    // Click the action menu (MoreVertical button) on the first report row
    const firstRow = page.locator('[data-testid="report-row"]').first();
    await firstRow.locator('td:last-child button').first().click();
    // Click the Warn User menu item
    await page.click('[role="menuitem"]:has-text("Warn User")');
    // The action is direct (no confirmation dialog), wait for toast
    await expect(page.locator('[role="status"]').first()).toBeVisible({ timeout: 10000 });
    // Check toast message contains "warned" (avoid strict mode violation with multiple elements)
    await expect(page.locator('[role="status"]').first()).toContainText('warned', { timeout: 10000 });
  });

  test('should navigate to conversations monitoring', async ({ page }) => {
    await page.goto('/admin/conversations');
    await expect(page.locator('main h1:has-text("Conversations")')).toBeVisible({ timeout: 15000 });
  });

  test('should navigate to matches management', async ({ page }) => {
    await page.goto('/admin/matches');
    await expect(page.locator('main h1:has-text("Matches")')).toBeVisible({ timeout: 15000 });
  });

  test('should navigate to matching rounds', async ({ page }) => {
    await page.goto('/admin/matching-rounds');
    await expect(page.locator('main h1:has-text("Matching Rounds")')).toBeVisible({ timeout: 30000 });
  });

  test.describe.serial('Matching Round Lifecycle', () => {
    let roundNumber: number;

    test('should create new matching round', async ({ page }) => {
      test.setTimeout(60000);
      // Use timestamp to ensure unique round number (no leading zeros)
      roundNumber = parseInt(Date.now().toString().slice(-6), 10);
      await page.goto('/admin/matching-rounds');
      // Wait for the page to load (Create Round button becomes enabled when loading is false)
      await page.waitForSelector('button:has-text("Create Round"):not([disabled])', { timeout: 30000 });
      // Now click the Create Round button
      await page.click('text=Create Round');
      // Wait for modal to appear
      await page.waitForSelector('[data-testid="create-round-modal"]', { timeout: 10000 });
      await expect(page.locator('[data-testid="create-round-modal"]')).toBeVisible();
      // Fill the round number (spinbutton) - use timestamp-based unique number
      await page.fill('#round_number', roundNumber.toString());
      // Click the submit button
      await page.locator('button[type="submit"]:has-text("Create Round")').click();
      // Wait for modal to close
      await expect(page.locator('[data-testid="create-round-modal"]')).toBeHidden({ timeout: 10000 });
      // Wait for success toast - use [role="status"].first() to avoid strict mode violation with notification
      await expect(page.locator('[role="status"]').first()).toBeVisible({ timeout: 15000 });
      await expect(page.locator('[role="status"]').first()).toContainText('Matching round created', { timeout: 15000 });
    });

    test('should run matching engine on created round', async ({ page }) => {
      test.setTimeout(60000);
      await page.goto('/admin/matching-rounds');
      // Wait for the page to load
      await page.waitForSelector('button:has-text("Create Round"):not([disabled])', { timeout: 30000 });
      // Now wait for the round rows - find the newly created round
      await page.waitForSelector('[data-testid="round-row"]', { timeout: 10000 });
      // Find the round row for the created round number (displayed as "Round N")
      const draftRoundRow = page.locator('[data-testid="round-row"]').filter({ hasText: `Round ${roundNumber}` }).first();
      // Click the dropdown menu trigger on the draft round row
      await draftRoundRow.locator('[data-testid="round-actions-trigger"]').click();
      // Wait for dropdown content and click run matching - dropdown renders in portal
      await page.waitForSelector('[data-testid="run-matching-btn"]', { timeout: 10000, state: 'attached' });
      await page.click('[data-testid="run-matching-btn"]');
      // Wait for success toast - use [role="status"].first() to avoid strict mode violation with notification
      await expect(page.locator('[role="status"]').first()).toBeVisible({ timeout: 20000 });
      await expect(page.locator('[role="status"]').first()).toContainText('Matching Complete', { timeout: 20000 });
    });
  });

  test('should navigate to audit logs', async ({ page }) => {
    await page.goto('/admin/audit-logs');
    await expect(page.locator('main h1:has-text("Audit Logs")')).toBeVisible({ timeout: 15000 });
  });

  test('should filter audit logs', async ({ page }) => {
    await page.goto('/admin/audit-logs');
    // Wait for initial load
    await page.waitForSelector('text=No Audit Logs Found', { timeout: 10000 });
    // Apply filter
    await page.selectOption('[data-testid="action-filter"]', 'update_participant_status');
    // Filter applies automatically on change, wait for results (should still show empty state)
    await expect(page.locator('text=No Audit Logs Found')).toBeVisible({ timeout: 10000 });
  });
});

test.describe('Admin Access Control', () => {
  test.beforeEach(async ({ page }) => {
    // Set E2E bypass header for middleware
    await page.setExtraHTTPHeaders({ 'x-e2e-test-bypass': 'true' });
    // Set E2E bypass cookie for client-side auth hooks
    await page.context().addCookies([{ name: 'e2e-test-bypass', value: 'true', domain: 'localhost', path: '/' }]);
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');
  });

  test('should allow admin access to dashboard with bypass', async ({ page }) => {
    // With E2E bypass, admin should be able to access dashboard
    await page.goto('/admin');
    await expect(page.locator('[data-testid="admin-dashboard-title"]')).toBeVisible({ timeout: 15000 });
  });

  test('should allow admin access to all admin pages with bypass', async ({ page }) => {
    const adminPages = [
      '/admin/participants',
      '/admin/reports',
      '/admin/conversations',
      '/admin/matches',
      '/admin/matching-rounds',
      '/admin/audit-logs',
    ];

    for (const adminPage of adminPages) {
      await page.goto(adminPage, { waitUntil: 'domcontentloaded', timeout: 60000 });
      // Each page should load without redirecting to login
      await expect(page).not.toHaveURL(/\/auth\/login/);
    }
  });
});