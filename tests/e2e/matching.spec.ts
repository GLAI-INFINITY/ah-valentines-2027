import { test, expect } from '@playwright/test';

test.describe('Matching Flows', () => {
  test.beforeEach(async ({ page }) => {
    // Set E2E bypass header for middleware
    await page.setExtraHTTPHeaders({ 'x-e2e-test-bypass': 'true' });
    // Set E2E bypass cookie for client-side auth hooks
    await page.context().addCookies([{ name: 'e2e-test-bypass', value: 'true', domain: 'localhost', path: '/' }]);
    await page.goto('/');
    // Don't wait for networkidle on home page - it may have pending requests
    await page.waitForLoadState('domcontentloaded');
  });

  test('should show matching dashboard when authenticated', async ({ page }) => {
    await page.goto('/matching');
    await expect(page.locator('h1')).toContainText('Your Matches');
  });

  test('should show empty state when no matches', async ({ page }) => {
    await page.goto('/matching?mock=false');
    // Wait for page to load and then check for empty state
    await page.waitForLoadState('domcontentloaded');
    await expect(page.locator('h2:has-text("No matches yet")')).toBeVisible({ timeout: 15000 });
  });

  test('should display match card when matched', async ({ page }) => {
    await page.goto('/matching');
    // In dev mode, there should be mock matches - wait for them to load
    await page.waitForSelector('[data-testid="match-card"]', { timeout: 15000 });
    await expect(page.locator('[data-testid="match-card"]').first()).toBeVisible();
  });

  test('should open chat request modal when clicking request chat', async ({ page }) => {
    await page.goto('/matching');
    await page.waitForSelector('[data-testid="match-card"]');
    await page.click('[data-testid="request-chat-btn"]');
    await expect(page.locator('[role="dialog"]')).toBeVisible();
    await expect(page.locator('text=Request Chat')).toBeVisible();
  });

  test('should send chat request successfully', async ({ page }) => {
    await page.goto('/matching');
    await page.waitForSelector('[data-testid="match-card"]');
    await page.click('[data-testid="request-chat-btn"]');
    await page.fill('textarea[name="message"]', 'Hi! Want to chat?');
    await page.click('button:has-text("Send Request")');
    // Use exact match for toast title to avoid strict mode violation with live region
    await expect(page.getByText('Chat request sent', { exact: true })).toBeVisible({ timeout: 10000 });
  });

  test('should show pending status after sending request', async ({ page }) => {
    await page.goto('/matching');
    await page.waitForSelector('[data-testid="match-card"]');
    await expect(page.locator('text=Pending')).toBeVisible({ timeout: 5000 });
  });
});

test.describe('Chat Request Responses', () => {
  test.beforeEach(async ({ page }) => {
    // Set E2E bypass header for middleware
    await page.setExtraHTTPHeaders({ 'x-e2e-test-bypass': 'true' });
    // Set E2E bypass cookie for client-side auth hooks
    await page.context().addCookies([{ name: 'e2e-test-bypass', value: 'true', domain: 'localhost', path: '/' }]);
    await page.goto('/');
    // Don't wait for networkidle on home page - it may have pending requests
    await page.waitForLoadState('domcontentloaded');
  });

  test('should display received chat requests', async ({ page }) => {
    await page.goto('/matching');
    // Use specific h2 selector to avoid strict mode violation
    await expect(page.locator('h2:has-text("Chat Requests")')).toBeVisible();
  });

  test('should accept chat request', async ({ page }) => {
    await page.goto('/matching');
    await page.waitForSelector('[data-testid="chat-request-card"]');
    await page.click('[data-testid="accept-chat-btn"]');
    // Use exact match for toast title to avoid strict mode violation with live region
    await expect(page.getByText('Chat accepted', { exact: true })).toBeVisible({ timeout: 10000 });
  });

  test('should decline chat request', async ({ page }) => {
    await page.goto('/matching');
    await page.waitForSelector('[data-testid="chat-request-card"]');
    await page.click('[data-testid="decline-chat-btn"]');
    // Use exact match for toast title to avoid strict mode violation with live region
    await expect(page.getByText('Chat request declined', { exact: true })).toBeVisible({ timeout: 10000 });
  });
});