import { test, expect } from '@playwright/test';

const BACKEND_URL = process.env.VITE_BACKEND_URL!;

test('loads the transaction grid and supports sorting and pagination', async ({ page }) => {
  await page.goto('/');

  // Wait for the page to be fully loaded
  await page.waitForLoadState('networkidle');

  // Check for the main page title
  await expect(page.getByRole('heading', { name: 'FinTech Dashboard' })).toBeVisible();

  // Check for the recent transactions table title
  await expect(page.getByRole('heading', { name: 'Recent Transactions' })).toBeVisible();

  // Check that the grid headers are visible
  await expect(page.getByRole('columnheader', { name: 'Description' })).toBeVisible();
  await expect(page.getByRole('columnheader', { name: 'Tags' })).toBeVisible();

  // Check that seeded transaction data and tags are rendered
  await expect(page.getByRole('cell', { name: 'Groceries' })).toBeVisible();
  await expect(page.getByText('personal', { exact: true })).toBeVisible();

  const sortedResponse = page.waitForResponse(response => {
    const url = response.url();
    return url.includes('/api/v1/transactions/grid') &&
      url.includes('sort_by=amount') &&
      url.includes('sort_order=asc');
  });
  await page.getByRole('columnheader', { name: /Amount/ }).getByRole('button').click();
  await sortedResponse;
  await expect(page.getByRole('cell', { name: 'Coffee' })).toBeVisible();

  const nextPageResponse = page.waitForResponse(response => {
    const url = response.url();
    return url.includes('/api/v1/transactions/grid') && url.includes('page=2');
  });
  await page.getByRole('button', { name: 'Next' }).click();
  await nextPageResponse;
  await expect(page.getByText('Page 2 of 3')).toBeVisible();
  await expect(page.getByRole('cell', { name: 'Gift' })).toBeVisible();
});

test('API: health endpoint responds correctly', async ({ request }) => {
  const response = await request.get(`${BACKEND_URL}/health`);
  expect(response.ok()).toBeTruthy();
});

test('API: GET /api/v1/transactions returns 25 transactions', async ({ request }) => {
  const response = await request.get(`${BACKEND_URL}/api/v1/transactions`);
  expect(response.ok()).toBeTruthy();

  const transactions = await response.json();
  expect(Array.isArray(transactions)).toBeTruthy();
  expect(transactions.length).toBe(25);
});

test('API: GET /api/v1/transactions/1 returns Groceries transaction', async ({ request }) => {
  const response = await request.get(`${BACKEND_URL}/api/v1/transactions/1`);
  expect(response.ok()).toBeTruthy();

  const transaction = await response.json();
  expect(transaction.description).toBe('Groceries');
});

test('API: transaction has category_rel field', async ({ request }) => {
  const response = await request.get(`${BACKEND_URL}/api/v1/transactions/1`);
  expect(response.ok()).toBeTruthy();

  const transaction = await response.json();
  expect(transaction).toHaveProperty('category_rel');
  expect(transaction.category_rel).toBeDefined();
});

test('API: pagination works correctly', async ({ request }) => {
  const response = await request.get(`${BACKEND_URL}/api/v1/transactions?skip=5&limit=10`);
  expect(response.ok()).toBeTruthy();

  const transactions = await response.json();
  expect(Array.isArray(transactions)).toBeTruthy();
  expect(transactions.length).toBe(10);
});

test('API: CORS headers are present', async ({ request }) => {
  const response = await request.get(`${BACKEND_URL}/api/v1/transactions`, {
    headers: {
      'Origin': 'http://localhost:3000'
    }
  });
  expect(response.ok()).toBeTruthy();

  const corsHeader = response.headers()['access-control-allow-origin'];
  expect(corsHeader).toBe('*');
});
