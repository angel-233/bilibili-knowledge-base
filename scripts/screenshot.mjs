import { chromium } from 'playwright';
import { createClient } from '@libsql/client';
import { mkdir } from 'fs/promises';

async function clearDb() {
  const client = createClient({ url: 'file:./data-v2.sqlite' });
  await client.execute('DELETE FROM videos');
  await client.close();
  console.log('DB cleared');
}

async function capture() {
  await clearDb();
  await mkdir('output/screenshots', { recursive: true });

  const browser = await chromium.launch();

  // ========== 场景 1: 首次访问 Wizard ==========
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await context.newPage();
    await page.goto('http://localhost:3000');
    await page.waitForTimeout(1200);
    await page.screenshot({ path: 'output/screenshots/01-wizard-welcome.png', fullPage: true });
    console.log('✅ 01-wizard-welcome.png');
    await context.close();
  }

  // ========== 场景 2: 空状态 + 示例解剖图 ==========
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await context.newPage();
    await page.goto('http://localhost:3000');
    await page.waitForTimeout(500);

    // 新向导流程：欢迎 -> 添加模型 -> 填写 -> 保存 -> 跳过 SESSDATA
    await page.click('button:has-text("下一步")');
    await page.waitForTimeout(300);
    await page.click('button:has-text("添加第一个模型")');
    await page.waitForTimeout(300);
    await page.fill('input[placeholder="如：工作用-快模型"]', '测试模型');
    await page.fill('input[placeholder="如 https://api.siliconflow.cn/v1"]', 'https://api.deepseek.com');
    await page.fill('input[placeholder="如 deepseek-ai/DeepSeek-V3"]', 'deepseek-chat');
    await page.fill('input[type="password"]', 'test-key');
    await page.click('button:has-text("保存")');
    await page.waitForTimeout(300);
    await page.click('button:has-text("下一步")');
    await page.waitForTimeout(300);
    await page.click('button:has-text("跳过")');
    await page.waitForTimeout(600);

    await page.screenshot({ path: 'output/screenshots/02-home-empty.png', fullPage: true });
    console.log('✅ 02-home-empty.png');

    await page.click('text=查看示例解剖图');
    await page.waitForTimeout(800);
    await page.screenshot({ path: 'output/screenshots/03-sample-anatomy.png', fullPage: true });
    console.log('✅ 03-sample-anatomy.png');
    await context.close();
  }

  // ========== 场景 3: 手动粘贴面板 ==========
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await context.newPage();
    await page.goto('http://localhost:3000');
    await page.waitForTimeout(500);
    await page.click('button:has-text("下一步")');
    await page.waitForTimeout(300);
    await page.click('button:has-text("添加第一个模型")');
    await page.waitForTimeout(300);
    await page.fill('input[placeholder="如：工作用-快模型"]', '测试模型');
    await page.fill('input[placeholder="如 https://api.siliconflow.cn/v1"]', 'https://api.deepseek.com');
    await page.fill('input[placeholder="如 deepseek-ai/DeepSeek-V3"]', 'deepseek-chat');
    await page.fill('input[type="password"]', 'test-key');
    await page.click('button:has-text("保存")');
    await page.waitForTimeout(300);
    await page.click('button:has-text("下一步")');
    await page.waitForTimeout(300);
    await page.click('button:has-text("跳过")');
    await page.waitForTimeout(600);

    await page.click('text=手动粘贴字幕');
    await page.waitForTimeout(400);
    await page.fill('input[placeholder="视频标题"]', '测试：批判性思维入门');
    await page.fill('textarea[placeholder="粘贴字幕内容..."]', '经过系统训练的人，在六个月内逻辑推理能力可以提升40%以上。\n\n批判性思维不是天生的，而是可训练的。很多人将别人的观点直接当作事实，缺乏质疑意识。\n\n成功者的路径具有特定条件，不能简单复制。人们容易受到幸存者偏差的影响，只看到成功案例而忽略失败案例。\n\n存在一个介于盲目相信和盲目怀疑之间的平衡状态。识别逻辑谬误（以偏概全、因果倒置、虚假两难）。寻找反例，以所有天鹅都是白的为例说明反例的推翻作用。');
    await page.screenshot({ path: 'output/screenshots/04-manual-input.png', fullPage: true });
    console.log('✅ 04-manual-input.png');
    await context.close();
  }

  // ========== 场景 5: 手动输入 → 分析 → 结果页面 ==========
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await context.newPage();
    await page.goto('http://localhost:3000');
    await page.waitForTimeout(500);
    await page.click('button:has-text("下一步")');
    await page.waitForTimeout(300);
    await page.click('button:has-text("添加第一个模型")');
    await page.waitForTimeout(300);
    await page.fill('input[placeholder="如：工作用-快模型"]', '测试模型');
    await page.fill('input[placeholder="如 https://api.siliconflow.cn/v1"]', 'https://api.deepseek.com');
    await page.fill('input[placeholder="如 deepseek-ai/DeepSeek-V3"]', 'deepseek-chat');
    await page.fill('input[type="password"]', 'test-key');
    await page.click('button:has-text("保存")');
    await page.waitForTimeout(300);
    await page.click('button:has-text("下一步")');
    await page.waitForTimeout(300);
    await page.click('button:has-text("跳过")');
    await page.waitForTimeout(600);

    // 点击手动粘贴
    await page.click('text=手动粘贴字幕');
    await page.waitForTimeout(300);
    await page.fill('input[placeholder="视频标题"]', '测试：批判性思维');
    const subtitle = '经过系统训练的人，在六个月内逻辑推理能力可以提升40%以上。批判性思维不是天生的，而是可训练的。很多人将别人的观点直接当作事实，缺乏质疑意识。成功者的路径具有特定条件，不能简单复制。人们容易受到幸存者偏差的影响，只看到成功案例而忽略失败案例。存在一个介于盲目相信和盲目怀疑之间的平衡状态。识别逻辑谬误（以偏概全、因果倒置、虚假两难）。寻找反例，以所有天鹅都是白的为例说明反例的推翻作用。';
    await page.fill('textarea[placeholder="粘贴字幕内容..."]', subtitle);

    // 设置 API key（通过 localStorage，因为 analyze API 需要）
    await page.evaluate((key) => {
      const config = {
        id: 'test-config-id',
        name: '测试模型',
        baseUrl: 'https://api.deepseek.com',
        model: 'deepseek-chat',
        apiKey: key,
      };
      localStorage.setItem('llm_configs', JSON.stringify([config]));
      localStorage.setItem('llm_active_config_id', config.id);
    }, 'sk-843940cacf6a4beeaf0bd6f76c3cf881');

    // 点击开始解剖
    await page.click('button:has-text("开始解剖")');

    // 等待分析完成（最长 60 秒）
    await page.waitForSelector('text=核心论点', { timeout: 60000 });
    await page.waitForTimeout(800);
    await page.screenshot({ path: 'output/screenshots/05-anatomy-result.png', fullPage: true });
    console.log('✅ 05-anatomy-result.png');

    // 展开历史记录
    await page.click('text=历史记录');
    await page.waitForTimeout(400);
    await page.screenshot({ path: 'output/screenshots/06-history.png', fullPage: true });
    console.log('✅ 06-history.png');

    await context.close();
  }

  await browser.close();
  console.log('\n截图完成，保存在 output/screenshots/');
}

capture().catch(console.error);
