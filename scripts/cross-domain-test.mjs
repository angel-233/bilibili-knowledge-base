import { createClient } from '@libsql/client';
import { chromium } from 'playwright';

const SESSDATA = 'a795b3b0,1793972844,6d9b3*51CjC8VtGSqq6tg26pag5jq_igf4pteyWRzPDYkLHmZEd97EcWKMP8DQCkuSqwWVlZbYQSVmRPNERnb2xydlFmVGpieG5FQ1k4d2lkM285RE9SZzRFTWhvUFFaUXc4WG5kTmsybVRPWFhqdmg1MzZPTHcyc3dSXzNzTWNKcHNTUGZZaURLblZ1MUN3IIEC';

// 3个不同领域的模拟字幕
const TESTS = [
  {
    bvid: 'BV1econ001',
    title: '为什么穷人越穷富人越富：复利与资产配置',
    subtitle: `很多人觉得理财是有钱人的游戏，其实恰恰相反，理财是普通人翻身的唯一工具。今天我用一杯奶茶的钱，讲清楚复利到底是怎么回事。

假设你每天存下20块钱买一杯奶茶，一年就是7300块。如果你从25岁开始，把这7300块每年投入一个年化收益8%的指数基金，到65岁退休时，你会有多少钱？不是30万，是接近200万。这就是复利的力量。

但大多数人做不到，不是因为穷，而是因为缺乏延迟满足的能力。心理学上有个概念叫"双曲贴现"，意思是人们会高估当下的快乐，低估未来的收益。你现在花20块买奶茶，大脑觉得爽；但40年后多200万，大脑觉得太遥远，没有实感。

资产配置的核心不是选哪只股票，而是不要把所有鸡蛋放在一个篮子里。股票、债券、现金、黄金，按照你的年龄和风险承受能力分配比例。一个经典公式是：股票比例 = 100 - 你的年龄。30岁的人，70%配股票，30%配债券；50岁的人，反过来。

通胀是你最大的隐形敌人。很多人觉得把钱存银行就安全了，但如果通胀率是3%，银行利率是2%，你的钱实际上每年缩水1%。10年后，你的购买力只剩下原来的90%。所以，保值只是底线，增值才是目标。

最后，我想强调：投资自己永远是收益率最高的投资。学一门新技能、考一个有含金量的证书、维护好你的人际网络，这些的回报往往超过任何理财产品。`
  },
  {
    bvid: 'BV1psy002',
    title: '内耗的本质：你的大脑在欺骗你',
    subtitle: `你有没有过这种经历：明明什么都没做，却感觉精疲力尽。别人一句无心的话，你在脑子里反复演练了十种回应。这就是精神内耗，今天我们从脑科学的角度，讲清楚它到底是怎么回事。

人类大脑有个默认模式网络，简称DMN。当你发呆、走神、胡思乱想的时候，这个网络就在工作。研究发现，抑郁症和焦虑症患者的DMN活跃度比正常人高得多。也就是说，内耗不是你的性格问题，而是你的大脑神经网络出了问题。

内耗的核心机制是"反刍思维"。就像牛会把吃进去的草反刍吐出来再嚼，你的大脑也会把过去的负面事件反复拿出来"咀嚼"。但问题是，牛反刍是为了消化，你反刍是为了折磨自己。每一次反刍，都在强化对应的神经回路，让负面情绪越来越容易触发。

更可怕的是"决策疲劳"。诺贝尔奖得主丹尼尔·卡尼曼的研究表明，人的意志力是一种有限资源。你早上纠结穿什么衣服、中午纠结吃什么外卖，这些看似微不足道的决策，都在消耗你的意志力池。等到真正需要做重要决定的时候，你已经没有能量了。

那怎么办？第一个方法是"外化"。把你的想法写下来，或者对朋友说出来。大脑处理语音信息和处理内部想法用的是不同区域，外化能打断反刍循环。第二个方法是"设定决策边界"。扎克伯格永远穿灰色T恤，奥巴马只穿蓝灰西装，他们不是在装，而是在保护意志力。第三个方法是"正念冥想"。不是玄学，是训练你的前额叶皮层，让它有能力关掉默认模式网络。

记住，内耗不是你懒，不是你的错，是大脑的设计缺陷。但好消息是，大脑是可塑的。`
  },
  {
    bvid: 'BV1tech003',
    title: '大模型到底在做什么：一个比喻讲透神经网络',
    subtitle: `最近AI特别火，但很多人听了一堆术语还是不懂大模型到底在干什么。今天我用一个比喻，保证让完全不懂技术的人也能听懂。

想象你有一个超级庞大的图书馆，里面有互联网上的所有文字。但这个图书馆不是给人看的，是给一个"猜词机器"用的。这个机器的游戏规则很简单：给定前面几个词，猜下一个词是什么。比如"今天天气很"，它要猜"好"、"热"、"糟糕"等等。

这个猜词机器不是真的在"思考"，它是在做统计匹配。它看过无数遍"今天天气很好"，所以当你说"今天天气很"，它大概率猜"好"。但如果你说"量子力学很"，它可能会猜"难"、"复杂"、"神奇"，因为这些组合在它看过的文本里经常出现。

神经网络就是这个猜词机器的核心引擎。你可以把它想象成一个由无数个小开关组成的迷宫。每个开关叫"神经元"，很多神经元连在一起叫"层"。一层一层的神经元，就像漏斗一样，把输入的信息逐步过滤、压缩、转换，最后输出一个概率分布——也就是下一个词的各种可能性排名。

大模型之所以"大"，是因为它有几千亿个开关。GPT-4据说有1.8万亿个参数，你可以理解为1.8万亿个微调旋钮。训练的过程就是不断调整这些旋钮，让猜词的准确率越来越高。这个过程需要消耗天量的电力，训练一次大模型的碳排放相当于几百辆汽车开一辈子。

那它为什么能写诗、能编程、能看病历？不是因为理解了，而是因为世界上的诗、代码、病历，本质上都是文字序列。它看过足够多的例子，就能模仿出类似的模式。就像一个顶尖的模仿者，他可能不懂幽默的原理，但他看过一万个笑话，就能编出一个让你笑的段子。

但请注意，模仿不等于理解。大模型没有身体，没有感官，没有真实的情绪体验。它说"我很伤心"的时候，并不是真的伤心，只是因为它在训练数据里看到人类在类似语境下会这么说。`
  }
];

async function analyze(subtitle, apiKey, model, baseUrl) {
  const res = await fetch('http://localhost:3000/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ subtitle, provider: 'custom', apiKey, model, baseUrl })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || '分析失败');
  return data.anatomy;
}

async function seedAndScreenshot() {
  const client = createClient({ url: 'file:./data-v2.sqlite' });
  await client.execute('DELETE FROM videos');

  const apiKey = 'sk-843940cacf6a4beeaf0bd6f76c3cf881';
  const model = 'deepseek-chat';
  const baseUrl = 'https://api.deepseek.com';

  for (const test of TESTS) {
    console.log(`Analyzing: ${test.title}...`);
    try {
      const anatomy = await analyze(test.subtitle, apiKey, model, baseUrl);
      await client.execute({
        sql: 'INSERT INTO videos (bvid, title, subtitle, duration, anatomy_json) VALUES (?, ?, ?, ?, ?)',
        args: [test.bvid, test.title, test.subtitle.slice(0, 100), 600, JSON.stringify(anatomy)]
      });
      console.log(`✅ ${test.title} done`);
    } catch (err) {
      console.log(`❌ ${test.title}: ${err.message}`);
    }
  }
  await client.close();

  console.log('Screenshots...');
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();

  await page.goto('http://localhost:3000');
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
  await page.reload();
  await page.waitForTimeout(800);

  await page.click('text=历史记录 (3)');
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'output/screenshots/cross-history.png', fullPage: true });
  console.log('✅ cross-history.png');

  for (let i = 0; i < TESTS.length; i++) {
    const title = TESTS[i].title;
    await page.click(`text=${title}`);
    await page.waitForTimeout(800);
    await page.screenshot({ path: `output/screenshots/cross-result-${i + 1}.png`, fullPage: true });
    console.log(`✅ cross-result-${i + 1}.png`);
  }

  await browser.close();
}

seedAndScreenshot().catch(console.error);
