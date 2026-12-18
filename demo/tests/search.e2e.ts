import { test, expect } from 'e2e';

test('Japanese search, no matches, and empty input', async ({ app, screen }) => {
  await app.open('/');
  await expect(screen.getByRole('status')).toHaveText('3件');
  await screen.getByRole('searchbox', '検索語').fill('日本語');
  await screen.getByRole('button', '検索').click();
  await expect(screen.getByRole('status')).toHaveText('1件');
  await expect(screen.getByText('日本語の本')).toBeVisible();
  await screen.getByRole('searchbox', '検索語').fill('該当しない検索語');
  await screen.getByRole('button', '検索').click();
  await expect(screen.getByRole('status')).toHaveText('該当する本はありません');
  await screen.getByRole('searchbox', '検索語').fill('');
  await screen.getByRole('button', '検索').click();
  await expect(screen.getByRole('status')).toHaveText('3件');
});
