import { extractSubtitle } from '../lib/bilibili';

const TEST_BVIDS = [
  'BV1soZJYUEKd', 'BV1BtZJYBE4G', 'BV1uioXYEE9F', 'BV1w6ZEYrEsb', 'BV1twZ4YzEmv',
  'BV1wFZ8YBEt4', 'BV1EPZEYKEvW', 'BV17TZEYPEug', 'BV19oZ8YbEPy', 'BV1WVfcYFEiX',
  'BV1YqZJYaE7L', 'BV1cyZnY2Ehg', 'BV1Y9fwYDEyJ', 'BV1GXZAY7EWe', 'BV1ThZnYxEZi',
  'BV1P1ZiYwEBC', 'BV1Pho9YrEre', 'BV1tDZJYXEJH', 'BV1e9Z8YhEz3', 'BV1YGZqYkEc6',
];

const SESSDATA = process.env.SESSDATA || '';

interface TestResult {
  bvid: string;
  success: boolean;
  title?: string;
  subtitleLength?: number;
  error?: string;
  needLogin?: boolean;
  hasSubtitles?: number;
  duration?: number;
}

async function runTests(): Promise<void> {
  const results: TestResult[] = [];
  let passed = 0;
  let failed = 0;
  let needLoginCount = 0;
  let noSubtitleCount = 0;

  console.log(`开始测试 ${TEST_BVIDS.length} 个视频的字幕提取...`);
  console.log(`SESSDATA: ${SESSDATA ? '已配置' : '未配置'}\n`);

  for (const bvid of TEST_BVIDS) {
    try {
      const result = await extractSubtitle(bvid, SESSDATA || undefined);
      results.push({
        bvid,
        success: true,
        title: result.title,
        subtitleLength: result.subtitle.length,
        duration: result.duration,
        needLogin: false,
        hasSubtitles: 1,
      });
      passed++;
      console.log(`✅ ${bvid} | ${result.title.slice(0, 30)}... | 字幕 ${result.subtitle.length} 字 | 时长 ${Math.floor(result.duration / 60)}min`);
    } catch (err: any) {
      const msg = err?.message || '未知错误';
      const needLogin = msg.includes('需要登录');
      const noSub = msg.includes('没有可用字幕');
      if (needLogin) needLoginCount++;
      if (noSub) noSubtitleCount++;

      results.push({
        bvid,
        success: false,
        error: msg,
        needLogin,
      });
      failed++;
      console.log(`❌ ${bvid} | ${msg}`);
    }

    await new Promise((resolve) => setTimeout(resolve, 800));
  }

  const rate = ((passed / TEST_BVIDS.length) * 100).toFixed(1);

  console.log('\n========== 测试报告 ==========');
  console.log(`总计: ${TEST_BVIDS.length}`);
  console.log(`成功: ${passed}`);
  console.log(`失败: ${failed}`);
  console.log(`  - 需要登录: ${needLoginCount}`);
  console.log(`  - 无字幕: ${noSubtitleCount}`);
  console.log(`  - 其他错误: ${failed - needLoginCount - noSubtitleCount}`);
  console.log(`成功率: ${rate}%`);
  console.log('==============================\n');

  if (failed > 0) {
    console.log('失败明细:');
    results
      .filter((r) => !r.success)
      .forEach((r) => {
        console.log(`  - ${r.bvid}: ${r.error}`);
      });
  }

  if (passed > 0) {
    console.log('\n成功明细:');
    results
      .filter((r) => r.success)
      .forEach((r) => {
        console.log(`  - ${r.bvid}: ${r.title?.slice(0, 40)} (${r.subtitleLength} 字)`);
      });
  }

  if (Number(rate) >= 80) {
    console.log('\n✅ 成功率达到 80% 门槛，方案可行。');
  } else if (needLoginCount > 0 && !SESSDATA) {
    console.log('\n⚠️ 成功率未达 80%，但大部分失败是因为需要 B站登录（SESSDATA）。');
    console.log('   建议: 配置 SESSDATA 后重新测试。');
  } else {
    console.log('\n⚠️ 成功率未达 80%，需要优化提取逻辑。');
  }
}

runTests().catch(console.error);
