import { extractSubtitle } from '../lib/bilibili';

const TEST_BVIDS = [
  'BV1XY546vE1o', 'BV1fs5b6UE4z', 'BV1Zs5K6nE17', 'BV1tZ5W6QExi', 'BV1RC5A66ErP',
  'BV15m5x6TE7c', 'BV1W55J6vEUn', 'BV1Xj5E65EEL', 'BV1rx5g6KERe', 'BV1sy5P6fEUC',
  'BV1Zs5b6UEcb', 'BV1cV546JEdp', 'BV11z536jELv', 'BV1BB5x6VEdF', 'BV1RC5A66EaC',
  'BV1kLRXBsE84', 'BV1JP5u6aEDh', 'BV1zq5565Ec3', 'BV1vz5G6NESZ', 'BV1q15t6jE3t',
];

const SESSDATA = process.env.SESSDATA || '';

interface TestResult {
  bvid: string;
  success: boolean;
  title?: string;
  subtitleLength?: number;
  error?: string;
  duration?: number;
}

async function runTests(): Promise<void> {
  const results: TestResult[] = [];
  let passed = 0;
  let failed = 0;

  console.log(`第二轮测试：${TEST_BVIDS.length} 个热门长视频（3~60分钟）`);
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
      });
      passed++;
      console.log(`✅ ${bvid} | ${result.title.slice(0, 35)}... | ${result.subtitle.length}字 | ${Math.floor(result.duration/60)}min`);
    } catch (err: any) {
      results.push({
        bvid,
        success: false,
        error: err?.message || '未知错误',
      });
      failed++;
      console.log(`❌ ${bvid} | ${err?.message || '未知错误'}`);
    }

    await new Promise((resolve) => setTimeout(resolve, 1000));
  }

  const rate = ((passed / TEST_BVIDS.length) * 100).toFixed(1);

  console.log('\n========== 第二轮测试报告 ==========');
  console.log(`总计: ${TEST_BVIDS.length}`);
  console.log(`成功: ${passed}`);
  console.log(`失败: ${failed}`);
  console.log(`成功率: ${rate}%`);
  console.log('====================================\n');

  if (failed > 0) {
    console.log('失败明细:');
    results.filter((r) => !r.success).forEach((r) => console.log(`  - ${r.bvid}: ${r.error}`));
  }

  if (passed > 0) {
    console.log('\n成功明细:');
    results.filter((r) => r.success).forEach((r) => console.log(`  - ${r.bvid}: ${r.title?.slice(0, 40)} (${r.subtitleLength}字)`));
  }

  if (Number(rate) >= 80) {
    console.log('\n✅ 成功率达到 80% 门槛。');
  } else {
    console.log('\n⚠️ 成功率未达 80%。');
  }
}

runTests().catch(console.error);
