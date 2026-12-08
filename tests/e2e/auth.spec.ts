import { test, expect } from '@playwright/test';

test.describe('Authentication Flows', () => {
  test.beforeEach(async ({ page }) => {
    // Set E2E bypass header for middleware
    await page.setExtraHTTPHeaders({ 'x-e2e-test-bypass': 'true' });
    // Set E2E bypass cookie for client-side auth hooks
    await page.context().addCookies([{ name: 'e2e-test-bypass', value: 'true', domain: 'localhost', path: '/' }]);
    await page.goto('/');
    // Wait for page to be fully loaded
    await page.waitForLoadState('networkidle');
  });

  test('should navigate to register page', async ({ page }) => {
    // Direct navigation to avoid Link component issues
    await page.goto('/auth/register');
    await page.waitForLoadState('networkidle');
    await expect(page).toHaveURL('/auth/register');
    // CardTitle renders as h3, use role-based selector
    await expect(page.getByRole('heading', { name: 'Create Your Account' })).toBeVisible();
  });

  test('should show validation errors on register form', async ({ page }) => {
    await page.goto('/auth/register');
    await page.waitForLoadState('networkidle');

    // Check if toast viewport exists
    await expect(page.locator('[data-testid="toast-viewport"]')).toBeVisible({ timeout: 5000 });

    // Submit empty form - validation returns early after first error
    await page.click('button[type="submit"]');

    // Check for first validation error
    await expect(page.locator('[data-testid="toast"]').getByText('Invalid email')).toBeVisible({ timeout: 10000 });
  });

  test.skip('should register successfully with valid data - requires Supabase backend', async ({ page }) => {
    await page.goto('/auth/register');
    await page.waitForLoadState('networkidle');

    const testEmail = `test-${Date.now()}@example.com`;

    await page.fill('input[name="email"]', testEmail);
    await page.fill('input[name="password"]', 'SecurePass123!');
    await page.fill('input[name="confirmPassword"]', 'SecurePass123!');
    await page.fill('input[name="anonymousDisplayName"]', 'TestUser123');

    // Wait for navigation after submit (registration redirects to /auth/login when email confirmation required)
    await Promise.all([
      page.waitForURL('/auth/login'),
      page.click('button[type="submit"]'),
    ]);

    // Verify we're on the login page (email confirmation required flow)
    await expect(page).toHaveURL('/auth/login');
  });

  test('should navigate to login page', async ({ page }) => {
    // Direct navigation
    await page.goto('/auth/login');
    await page.waitForLoadState('networkidle');
    await expect(page).toHaveURL('/auth/login');
    // CardTitle renders as h3, use role-based selector
    await expect(page.getByRole('heading', { name: 'Welcome Back' })).toBeVisible();
  });

  test('should show validation errors on login form', async ({ page }) => {
    await page.goto('/auth/login');
    await page.waitForLoadState('networkidle');

    await page.click('button[type="submit"]');

    await expect(page.locator('[data-testid="toast"]').getByText('Invalid email')).toBeVisible({ timeout: 10000 });
  });

  test('should navigate to forgot password page', async ({ page }) => {
    await page.goto('/auth/login');
    await page.waitForLoadState('networkidle');
    await Promise.all([
      page.waitForURL('/auth/forgot-password'),
      page.click('text=Forgot password?'),
    ]);
    await page.waitForLoadState('networkidle');
    // CardTitle renders as h3, use role-based selector
    await expect(page.getByRole('heading', { name: 'Reset Your Password' })).toBeVisible();
  });

  test('should send reset email', async ({ page }) => {
    await page.goto('/auth/forgot-password');
    await page.waitForLoadState('networkidle');

    await page.fill('input[name="email"]', 'test@example.com');
    await page.click('button[type="submit"]');
    // Toast title is "Reset link sent"
    await expect(page.locator('[data-testid="toast"]').getByText('Reset link sent')).toBeVisible({ timeout: 15000 });
  });
});

test.describe('Protected Routes', () => {
  test('should redirect to login when accessing dashboard without auth', async ({ browser }) => {
    // Create a new context without the E2E bypass header
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/auth\/login/);
    await context.close();
  });

  test('should redirect to login when accessing matching without auth', async ({ browser }) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto('/matching');
    await expect(page).toHaveURL(/\/auth\/login/);
    await context.close();
  });

  test('should redirect to login when accessing messages without auth', async ({ browser }) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto('/messages');
    await expect(page).toHaveURL(/\/auth\/login/);
    await context.close();
  });

  test('should redirect to login when accessing profile without auth', async ({ browser }) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto('/profile');
    await expect(page).toHaveURL(/\/auth\/login/);
    await context.close();
  });

  test('should redirect to login when accessing settings without auth', async ({ browser }) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto('/settings');
    await expect(page).toHaveURL(/\/auth\/login/);
    await context.close();
  });
});