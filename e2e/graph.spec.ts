import { test, expect } from '@playwright/test';

test.describe('知识星空页面', () => {
  test('页面加载成功，包含必要元素', async ({ page }) => {
    await page.goto('/graph');

    // Header
    await expect(page.getByText('知识星空')).toBeVisible();
    await expect(page.getByTitle('回到解剖室')).toBeVisible();

    // Canvas or empty state
    const canvas = page.locator('canvas');
    const emptyState = page.getByText('解剖你的第一个视频');
    await expect(canvas.or(emptyState)).toBeVisible();

    // Zoom controls
    await expect(page.getByTitle('放大')).toBeVisible();
    await expect(page.getByTitle('缩小')).toBeVisible();
    await expect(page.getByTitle('重置视角')).toBeVisible();

    // Mini legend
    await expect(page.getByText('概念节点 — 大小 = 出现频率')).toBeVisible();
    await expect(page.getByText('灰线 = 关联')).toBeVisible();
  });

  test('首次访问显示引导浮层', async ({ page }) => {
    // Clear localStorage to simulate first visit
    await page.goto('/graph');
    await page.evaluate(() => localStorage.removeItem('kg_tour_seen'));
    await page.reload();

    await expect(page.getByText('你的知识星空')).toBeVisible();
    await expect(page.getByText('点击任意节点查看它来自哪些视频')).toBeVisible();

    await page.getByRole('button', { name: '开始探索' }).click();
    await expect(page.getByText('你的知识星空')).not.toBeVisible();

    // Verify localStorage was set
    const seen = await page.evaluate(() => localStorage.getItem('kg_tour_seen'));
    expect(seen).toBe('1');
  });

  test('侧边栏显示选中节点详情', async ({ page }) => {
    await page.goto('/graph');

    // If there are nodes, click one
    const canvas = page.locator('canvas');
    const emptyState = page.getByText('解剖你的第一个视频');

    if (await emptyState.isVisible().catch(() => false)) {
      test.skip();
      return;
    }

    await canvas.click({ position: { x: 400, y: 300 } });

    // Sidebar should be visible on desktop
    await expect(canvas).toBeVisible();
    await expect(page.locator('aside')).toBeVisible();
  });

  test('键盘快捷键 R 重置视角', async ({ page }) => {
    await page.goto('/graph');
    const emptyState = page.getByText('解剖你的第一个视频');
    if (await emptyState.isVisible().catch(() => false)) {
      test.skip();
      return;
    }

    // Pressing R should not throw
    await page.keyboard.press('r');
    await expect(page.locator('canvas')).toBeVisible();
  });
});
