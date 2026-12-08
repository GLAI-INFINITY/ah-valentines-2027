import { test, expect } from '@playwright/test';

test.describe('Messaging Flows', () => {
  test.beforeEach(async ({ page }) => {
    // Set E2E bypass header for middleware
    await page.setExtraHTTPHeaders({ 'x-e2e-test-bypass': 'true' });
    // Set E2E bypass cookie for client-side auth hooks (same as matching test)
    await page.context().addCookies([{ name: 'e2e-test-bypass', value: 'true', domain: 'localhost', path: '/' }]);
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');
  });

  test('should show messages page with conversations list', async ({ page }) => {
    await page.goto('/messages');
    // The page has "Messages" as h2 in the sidebar
    await expect(page.locator('h2:has-text("Messages")')).toBeVisible();
  });

  test('should display conversation in sidebar', async ({ page }) => {
    await page.goto('/messages');
    await page.waitForSelector('[data-testid="conversation-item"]', { timeout: 5000 });
    await expect(page.locator('[data-testid="conversation-item"]').first()).toBeVisible();
  });

  test('should open conversation thread when clicking conversation', async ({ page }) => {
    await page.goto('/messages');
    await page.waitForSelector('[data-testid="conversation-item"]');
    await page.click('[data-testid="conversation-item"]');
    await expect(page.locator('[data-testid="message-thread"]')).toBeVisible();
  });

  test('should send message in conversation', async ({ page }) => {
    await page.goto('/messages');
    await page.waitForSelector('[data-testid="conversation-item"]');
    await page.click('[data-testid="conversation-item"]');
    await page.fill('[data-testid="message-input"]', 'Hello there!');
    await page.click('[data-testid="send-message-btn"]');
    // Wait for message to appear in thread (optimistic update)
    await expect(page.locator('[data-testid="message-thread"] >> text=Hello there!')).toBeVisible({ timeout: 15000 });
  });

  test('should show message status indicators', async ({ page }) => {
    await page.goto('/messages');
    await page.waitForSelector('[data-testid="conversation-item"]');
    await page.click('[data-testid="conversation-item"]');
    // Wait for messages to load - status indicators only show for messages sent by current user
    await page.waitForSelector('[data-testid="message-thread"]');
    // Check for any message status indicator (CheckCheck, Check, or Clock)
    await expect(page.locator('[data-testid="message-status"]').first()).toBeVisible({ timeout: 10000 });
  });

  test('should open block user modal', async ({ page }) => {
    await page.goto('/messages');
    await page.waitForSelector('[data-testid="conversation-item"]');
    await page.click('[data-testid="conversation-item"]');
    // Open dropdown menu first
    await page.click('[data-testid="conversation-menu-trigger"]');
    await page.click('[data-testid="block-user-btn"]');
    await expect(page.locator('[role="dialog"]')).toBeVisible();
    // Use heading selector to avoid strict mode violation (dialog title vs button)
    await expect(page.locator('[role="dialog"] h2:has-text("Block User")')).toBeVisible();
  });

  test.skip('should block user successfully - requires backend', async ({ page }) => {
    await page.goto('/messages');
    await page.waitForSelector('[data-testid="conversation-item"]');
    await page.click('[data-testid="conversation-item"]');
    await page.click('[data-testid="conversation-menu-trigger"]');
    await page.click('[data-testid="block-user-btn"]');
    await page.fill('textarea[name="reason"]', 'Harassment');
    await page.click('button:has-text("Block")');
    await expect(page.locator('text=User blocked')).toBeVisible({ timeout: 10000 });
  });

  test('should open report user modal', async ({ page }) => {
    await page.goto('/messages');
    await page.waitForSelector('[data-testid="conversation-item"]');
    await page.click('[data-testid="conversation-item"]');
    await page.click('[data-testid="conversation-menu-trigger"]');
    await page.click('[data-testid="report-user-btn"]');
    await expect(page.locator('[role="dialog"]')).toBeVisible();
    // Use heading selector to avoid strict mode violation
    await expect(page.locator('[role="dialog"] h2:has-text("Report User")')).toBeVisible();
  });

  test.skip('should report user successfully - requires backend', async ({ page }) => {
    await page.goto('/messages');
    await page.waitForSelector('[data-testid="conversation-item"]');
    await page.click('[data-testid="conversation-item"]');
    await page.click('[data-testid="conversation-menu-trigger"]');
    await page.click('[data-testid="report-user-btn"]');
    await page.click('input[value="harassment"]');
    await page.fill('textarea[name="description"]', 'User sent threats');
    await page.click('button:has-text("Report")');
    await expect(page.locator('text=User reported')).toBeVisible({ timeout: 10000 });
  });

  test('should open end conversation modal', async ({ page }) => {
    await page.goto('/messages');
    await page.waitForSelector('[data-testid="conversation-item"]');
    await page.click('[data-testid="conversation-item"]');
    await page.click('[data-testid="conversation-menu-trigger"]');
    await page.click('[data-testid="end-conversation-btn"]');
    await expect(page.locator('[role="dialog"]')).toBeVisible();
    // Use heading selector to avoid strict mode violation
    await expect(page.locator('[role="dialog"] h2:has-text("End Conversation")')).toBeVisible();
  });

  test.skip('should end conversation successfully - requires backend', async ({ page }) => {
    await page.goto('/messages');
    await page.waitForSelector('[data-testid="conversation-item"]');
    await page.click('[data-testid="conversation-item"]');
    await page.click('[data-testid="conversation-menu-trigger"]');
    await page.click('[data-testid="end-conversation-btn"]');
    await page.click('input[value="lost_interest"]');
    await page.click('button:has-text("End Conversation")');
    await expect(page.locator('text=Conversation ended')).toBeVisible({ timeout: 10000 });
  });
});

test.describe('Identity Reveal Flow', () => {
  test.beforeEach(async ({ page }) => {
    // Set E2E bypass header for middleware
    await page.setExtraHTTPHeaders({ 'x-e2e-test-bypass': 'true' });
    // Set E2E bypass cookie for client-side auth hooks (same as matching test)
    await page.context().addCookies([{ name: 'e2e-test-bypass', value: 'true', domain: 'localhost', path: '/' }]);
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');
  });

  test.skip('should show identity reveal button in conversation - feature not implemented', async ({ page }) => {
    await page.goto('/messages');
    await page.waitForSelector('[data-testid="conversation-item"]');
    await page.click('[data-testid="conversation-item"]');
    await expect(page.locator('[data-testid="identity-reveal-btn"]')).toBeVisible();
  });

  test.skip('should request identity reveal - feature not implemented', async ({ page }) => {
    await page.goto('/messages');
    await page.waitForSelector('[data-testid="conversation-item"]');
    await page.click('[data-testid="conversation-item"]');
    await page.click('[data-testid="identity-reveal-btn"]');
    await expect(page.locator('[role="dialog"]')).toBeVisible();
    await expect(page.locator('text=Request Identity Reveal')).toBeVisible();
    await page.click('button:has-text("Request")');
    await expect(page.locator('text=Identity reveal requested')).toBeVisible({ timeout: 10000 });
  });

  test.skip('should show pending identity reveal status - feature not implemented', async ({ page }) => {
    await page.goto('/messages');
    await page.waitForSelector('[data-testid="conversation-item"]');
    await page.click('[data-testid="conversation-item"]');
    await expect(page.locator('text=Identity reveal pending')).toBeVisible({ timeout: 5000 });
  });

  test.skip('should accept identity reveal request - feature not implemented', async ({ page }) => {
    await page.goto('/messages');
    await page.waitForSelector('[data-testid="conversation-item"]');
    await page.click('[data-testid="conversation-item"]');
    // Simulate receiving a reveal request
    await page.click('[data-testid="accept-reveal-btn"]');
    await expect(page.locator('text=Identities revealed')).toBeVisible({ timeout: 10000 });
  });

  test.skip('should show real identities after mutual accept - feature not implemented', async ({ page }) => {
    await page.goto('/messages');
    await page.waitForSelector('[data-testid="conversation-item"]');
    await page.click('[data-testid="conversation-item"]');
    // After mutual accept
    await expect(page.locator('[data-testid="real-name"]')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('[data-testid="real-email"]')).toBeVisible();
  });
});