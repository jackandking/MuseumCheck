import { test, expect } from '@playwright/test';

// 快手星火任务链路：答题页 -> 激励视频 -> 答案页。
// 回归点：非首都馆的 museum 参数必须留在 target 内，否则答案页会串到默认的首都博物馆。
// Run with: npx playwright test e2e/treasure-ad-museum-param.spec.ts
test.describe('镇馆之宝答题页：广告后答案页保留博物馆参数', () => {
  test('陕西历史博物馆答题后，广告页 target 与答案页都仍是陕西馆', async ({ page }) => {
    await page.addInitScript(() => {
      (window as any).__navUrls = [];
      (window as any).ks = {
        navigateTo: (opts: { url: string }) => { (window as any).__navUrls.push(opts.url); },
        navigateBack: () => {},
      };
    });

    await page.goto('/survey/treasure/?museum=shaanxi-history', { waitUntil: 'networkidle' });
    await expect(page.locator('#museumName')).toHaveText('陕西历史博物馆');

    await page.locator('#optionsContainer > *').first().click();

    const navUrl: string = await page.evaluate(() => (window as any).__navUrls[0]);
    const target = new URL(navUrl, 'https://example.com').searchParams.get('target');
    expect(target).toBe('survey/treasure?museum=shaanxi-history');

    // 模拟 rewardedWebview.js 的 appendParam：target 已有 ? 时用 & 追加 finishedAd
    const resultUrl = `/${target}&finishedAd=true`;
    const resultParams = new URL(resultUrl, 'https://example.com').searchParams;
    expect(resultParams.get('museum')).toBe('shaanxi-history');
    expect(resultParams.get('finishedAd')).toBe('true');

    const resultPage = await page.context().newPage();
    await resultPage.goto(resultUrl, { waitUntil: 'networkidle' });
    await expect(resultPage.locator('#museumName')).toHaveText('陕西历史博物馆');
    await expect(resultPage.locator('#pageTitle')).toContainText('陕西历史博物馆');
  });

  test('默认首都博物馆不额外拼接 museum 参数', async ({ page }) => {
    await page.addInitScript(() => {
      (window as any).__navUrls = [];
      (window as any).ks = {
        navigateTo: (opts: { url: string }) => { (window as any).__navUrls.push(opts.url); },
        navigateBack: () => {},
      };
    });

    await page.goto('/survey/treasure/', { waitUntil: 'networkidle' });
    await expect(page.locator('#museumName')).toHaveText('首都博物馆');

    await page.locator('#optionsContainer > *').first().click();

    const navUrl: string = await page.evaluate(() => (window as any).__navUrls[0]);
    const target = new URL(navUrl, 'https://example.com').searchParams.get('target');
    expect(target).toBe('survey/treasure');
  });
});
