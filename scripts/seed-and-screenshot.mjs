import { createClient } from '@libsql/client';
import { chromium } from 'playwright';

async function seed() {
  const client = createClient({ url: 'file:./data-v2.sqlite' });
  await client.execute('DELETE FROM videos');
  const anatomy = {"one_sentence_hook":"批判性思维就像你大脑的'防骗疫苗'——不是让你怀疑一切，而是帮你识别哪些信息是病毒，哪些是营养。","core_thesis":"批判性思维不是天生的，而是可以通过训练习得的技能；它要求你在盲目相信和盲目否定之间找到平衡，识别逻辑谬误、避免以偏概全，并主动寻找反方证据。","why_it_matters":"如果你没有批判性思维，你会把别人的观点直接当成事实，比如看到成功人士的路径就盲目复制，结果失败后只怪自己不够努力，却不知道忽略了关键变量。你还会被情绪和偏见牵着走，比如只看到成功的例子而忽略失败的沉默数据，做出错误决策。","difficulty_level":"入门","three_levels":{"intuition":"想象你是一个侦探，有人告诉你'所有天鹅都是白的'。你不应该直接相信，而是去湖边看看有没有黑天鹅。批判性思维就是让你主动去找那只黑天鹅，而不是只收集白天鹅的证据。","principle":"批判性思维的核心是'主动质疑'和'系统验证'。它要求你识别逻辑谬误（比如以偏概全：只看到几个成功案例就下结论）、克服认知偏见（比如确认偏误：只找支持自己观点的信息），并主动寻找反方证据（即证伪）。这样你才能从'盲信'和'盲否'的极端中走出来，达到理性判断。","application":"1. 当你刷到一篇'月入十万的副业方法'时，用视频里的'寻找反方证据'方法：主动搜索'副业失败经历'，看看有多少人没成功，再判断是否值得尝试。\n2. 当你听到'所有有钱人都靠运气'时，用'识别以偏概全'方法：问自己'有没有靠努力成功的例子？'，避免被单一观点带偏。\n3. 当你在工作中被要求做决策时，用'系统训练逻辑'方法：列出支持方案和反对方案的证据，并给每条证据打分，避免情绪干扰。"},"concept_map":[{"core_concept":"批判性思维","related_concepts":["逻辑谬误","认知偏见","证伪"],"analogy":"批判性思维就像你手机上的垃圾短信过滤器——不是把所有短信都删掉，而是自动识别可疑信息，让你只看到可信的内容。"},{"core_concept":"以偏概全","related_concepts":["幸存者偏差","样本偏差","过度概括"],"analogy":"以偏概全就像你只看到朋友圈里晒旅游的照片，就以为所有人每天都在度假——你忽略了那些没发朋友圈的普通人。"},{"core_concept":"证伪","related_concepts":["反方证据","可证伪性","科学方法"],"analogy":"证伪就像你怀疑冰箱里的牛奶坏了，不是只闻一次就下结论，而是故意放一天再闻，看看它是不是真的变质了。"}],"premises":["批判性思维可以通过训练提升，不是固定天赋。","大多数人缺乏对逻辑谬误和认知偏见的意识。","成功者的路径不能简单复制，因为存在不可控变量。"],"logic_chain":["步骤1: 大多数人直接接受他人观点，缺乏质疑意识。","步骤2: 这种盲信导致他们忽略逻辑谬误（如以偏概全）和认知偏见（如确认偏误）。","步骤3: 例如，看到成功者就复制其路径，却忽略了失败案例和自身条件差异。","步骤4: 批判性思维要求你在盲信和盲否之间找到平衡。","步骤5: 具体方法包括：识别逻辑谬误、克服认知偏见、主动寻找反方证据。","步骤6: 通过训练，你可以提升逻辑能力40%以上，做出更理性的判断。"],"key_evidence":[{"claim":"系统训练可以提升逻辑能力40%以上","strength":"weak","source":"视频开头（未提供具体研究名称或数据来源）"}],"common_misconceptions":["误解1：批判性思维就是否定一切。正确理解：它是在相信和否定之间找到平衡，不是一味反对。","误解2：批判性思维是天生的，学不会。正确理解：它是一种可训练的技能，就像学骑自行车一样。","误解3：批判性思维只适用于学术或工作。正确理解：它适用于日常决策，比如判断新闻真假、选择投资方案。"],"author_bias":"未能确定","learning_path":{"prerequisites":["你最好先了解什么是'逻辑谬误'（比如偷换概念、人身攻击），以及什么是'认知偏见'（比如确认偏误、幸存者偏差）。"],"next_steps":["建议下一步学习'科学方法论'，特别是如何设计实验来验证假设，这能帮你更系统地运用证伪思维。","也可以探索'决策心理学'，了解更多认知偏见如何影响你的判断。"],"resources":["未能确定"]},"action_items":["本周：选一个你最近相信的观点（比如'早起能提高效率'），主动搜索3条反对这个观点的证据，并写下来。","本月：每次看到'成功案例'类文章时，强制自己列出至少2个可能导致失败的因素，再决定是否采纳建议。","长期：建立一个'反方证据'文件夹，每次做重要决策前，先翻看里面的反面案例，避免确认偏误。"],"reflection_questions":["你最近有没有因为盲目相信某个观点而做出错误决定？那个观点是什么？","如果让你用'寻找反方证据'的方法分析你当前的一个生活决策（比如换工作、买某样东西），你会怎么做？","你能不能用自己的话，向一个10岁小孩解释清楚'以偏概全'是什么意思？试着说出来。"]};
  await client.execute({
    sql: 'INSERT INTO videos (bvid, title, subtitle, duration, anatomy_json) VALUES (?, ?, ?, ?, ?)',
    args: ['BV1test1234', '测试：批判性思维（教学版）', '字幕内容省略', 300, JSON.stringify(anatomy)]
  });
  await client.close();
  console.log('Seeded');
}

async function screenshot() {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();

  // 先设置 localStorage 避免弹 Wizard
  await page.goto('http://localhost:3000');
  await page.evaluate(() => {
    const config = {
      id: 'test-config-id',
      name: '测试模型',
      baseUrl: 'https://api.deepseek.com',
      model: 'deepseek-chat',
      apiKey: 'test',
    };
    localStorage.setItem('llm_configs', JSON.stringify([config]));
    localStorage.setItem('llm_active_config_id', config.id);
  });
  await page.reload();
  await page.waitForTimeout(800);

  // 展开历史记录
  await page.click('text=历史记录 (1)');
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'output/screenshots/teaching-history.png', fullPage: true });
  console.log('✅ teaching-history.png');

  // 点击历史记录项查看详情
  await page.click('text=测试：批判性思维（教学版）');
  await page.waitForTimeout(600);
  await page.screenshot({ path: 'output/screenshots/teaching-result-top.png', fullPage: false });
  console.log('✅ teaching-result-top.png');

  await page.screenshot({ path: 'output/screenshots/teaching-result-full.png', fullPage: true });
  console.log('✅ teaching-result-full.png');

  await browser.close();
}

await seed();
await screenshot();
