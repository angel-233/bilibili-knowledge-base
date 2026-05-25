import { chromium } from 'playwright';

async function verify() {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();

  // 场景1: 首次访问（无localStorage）
  await page.goto('http://localhost:3000');
  await page.waitForTimeout(800);
  await page.screenshot({ path: 'output/screenshots/v1-wizard-welcome.png', fullPage: true });
  console.log('✅ v1-wizard-welcome.png');

  // 点击下一步到AI配置
  await page.click('button:has-text("下一步")');
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'output/screenshots/v2-wizard-ai-config.png', fullPage: true });
  console.log('✅ v2-wizard-ai-config.png');

  // 点击自定义
  await page.click('button:has-text("自定义")');
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'output/screenshots/v3-wizard-custom.png', fullPage: true });
  console.log('✅ v3-wizard-custom.png');

  // 切回DeepSeek
  await page.click('button:has-text("DeepSeek")');
  await page.waitForTimeout(300);
  // 填key并跳到SESSDATA
  await page.fill('input[type="password"]', 'test-key');
  await page.click('button:has-text("下一步")');
  await page.waitForTimeout(300);
  await page.click('button:has-text("跳过")');
  await page.waitForTimeout(600);

  // 场景2: 打开设置面板看回显
  await page.click('button[title="设置"]');
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'output/screenshots/v4-settings-open.png', fullPage: true });
  console.log('✅ v4-settings-open.png');

  await browser.close();
}

verify().catch(console.error);
