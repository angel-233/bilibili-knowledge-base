import { chromium } from 'playwright';
import { createClient } from '@libsql/client';

async function clearDb() {
  const client = createClient({ url: 'file:./data-v2.sqlite' });
  await client.execute('DELETE FROM videos');
  await client.close();
}

async function verify() {
  await clearDb();

  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();

  await page.goto('http://localhost:3000');
  await page.waitForTimeout(500);
  await page.click('button:has-text("下一步")');
  await page.waitForTimeout(300);
  await page.click('button:has-text("DeepSeek")');
  await page.waitForTimeout(200);
  await page.selectOption('select', 'deepseek-chat');
  await page.fill('input[type="password"]', 'sk-843940cacf6a4beeaf0bd6f76c3cf881');
  await page.click('button:has-text("下一步")');
  await page.waitForTimeout(300);
  await page.click('button:has-text("跳过")');
  await page.waitForTimeout(600);

  await page.click('text=手动粘贴字幕');
  await page.waitForTimeout(300);
  await page.fill('input[placeholder="视频标题"]', '测试：批判性思维（教学版）');
  const subtitle = '经过系统训练的人，在六个月内逻辑推理能力可以提升40%以上。批判性思维不是天生的，而是可训练的。很多人将别人的观点直接当作事实，缺乏质疑意识。成功者的路径具有特定条件，不能简单复制。人们容易受到幸存者偏差的影响，只看到成功案例而忽略失败案例。存在一个介于盲目相信和盲目怀疑之间的平衡状态。识别逻辑谬误（以偏概全、因果倒置、虚假两难）。寻找反例，以所有天鹅都是白的为例说明反例的推翻作用。';
  await page.fill('textarea[placeholder="粘贴字幕内容..."]', subtitle);

  await page.click('button:has-text("开始解剖")');

  // 等待分析完成（最长90秒，新Prompt输出更长，可能需要更多时间）
  await page.waitForSelector('text=认知钩子', { timeout: 90000 });
  await page.waitForTimeout(1000);
  await page.screenshot({ path: 'output/screenshots/teaching-result-top.png', fullPage: false });
  console.log('✅ teaching-result-top.png');

  // 再截一张完整的
  await page.screenshot({ path: 'output/screenshots/teaching-result-full.png', fullPage: true });
  console.log('✅ teaching-result-full.png');

  await browser.close();
}

verify().catch(console.error);
