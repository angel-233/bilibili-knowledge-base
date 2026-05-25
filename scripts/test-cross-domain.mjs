import { extractSubtitle } from '../lib/bilibili.js';

const TEST_BVIDS = [
  'BV1XY546vE1o',
  'BV1fs5b6UE4z', 
  'BV1Zs5K6nE17',
  'BV1tZ5W6QExi',
  'BV1RC5A66ErP'
];

const SESSDATA = 'a795b3b0,1793972844,6d9b3*51CjC8VtGSqq6tg26pag5jq_igf4pteyWRzPDYkLHmZEd97EcWKMP8DQCkuSqwWVlZbYQSVmRPNERnb2xydlFmVGpieG5FQ1k4d2lkM285RE9SZzRFTWhvUFFaUXc4WG5kTmsybVRPWFhqdmg1MzZPTHcyc3dSXzNzTWNKcHNTUGZZaURLblZ1MUN3IIEC';

async function main() {
  for (const bvid of TEST_BVIDS) {
    try {
      const result = await extractSubtitle(bvid, SESSDATA);
      console.log(`✅ ${bvid} | ${result.title.slice(0, 40)} | ${Math.floor(result.duration/60)}min | ${result.subtitle.length}字`);
    } catch (err) {
      console.log(`❌ ${bvid} | ${err.message}`);
    }
    await new Promise(r => setTimeout(r, 1500));
  }
}

main().catch(console.error);
