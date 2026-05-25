import { extractSubtitle } from '../lib/bilibili.ts';

const SESSDATA = 'a795b3b0,1793972844,6d9b3*51CjC8VtGSqq6tg26pag5jq_igf4pteyWRzPDYkLHmZEd97EcWKMP8DQCkuSqwWVlZbYQSVmRPNERnb2xydlFmVGpieG5FQ1k4d2lkM285RE9SZzRFTWhvUFFaUXc4WG5kTmsybVRPWFhqdmg1MzZPTHcyc3dSXzNzTWNKcHNTUGZZaURLblZ1MUN3IIEC';

async function main() {
  try {
    const result = await extractSubtitle('BV1XY546vE1o', SESSDATA);
    console.log('SUCCESS:', result.title, result.subtitle.length);
  } catch (err: any) {
    console.log('ERROR:', err.message);
    if (err.response) {
      console.log('STATUS:', err.response.status);
      console.log('DATA:', JSON.stringify(err.response.data).slice(0, 200));
    }
  }
}

main();
