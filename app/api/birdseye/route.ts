import { robustExtractJson } from '@/lib/extract-json';
import { NextRequest, NextResponse } from 'next/server';
import { initDb, getVideoById } from '@/lib/db';
import { BIRDSEYE_PROMPT } from '@/lib/prompts/birdseye';
import { resolveLlmConfig, buildChatCompletionUrl } from '@/lib/llm-config';


export async function POST(req: NextRequest) {
  try {
    const { videoId } = await req.json();
    if (!videoId || typeof videoId !== 'number') {
      return NextResponse.json({ error: '缺少 videoId' }, { status: 400 });
    }

    await initDb();
    const video = await getVideoById(videoId);
    if (!video) {
      return NextResponse.json({ error: '视频不存在' }, { status: 404 });
    }

    const config = resolveLlmConfig(req);
    if (!config || !config.apiKey) {
      return NextResponse.json({ error: '请先配置 API Key' }, { status: 400 });
    }

    // Use first 8000 chars of subtitle for birdseye (enough for overview)
    const subtitleForPrompt = video.subtitle.length > 8000
      ? video.subtitle.slice(0, 8000) + '\n...（字幕过长，已截断）'
      : video.subtitle;

    const prompt = BIRDSEYE_PROMPT.replace('{{subtitle}}', subtitleForPrompt);

    const url = buildChatCompletionUrl(config.baseUrl);

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.5,
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`API 错误: ${res.status} ${text}`);
    }

    const data = await res.json();
    const raw = data.choices?.[0]?.message?.content || '';
    const jsonText = robustExtractJson(raw);
    if (!jsonText) { return NextResponse.json({ error: '无法解析AI返回的内容' }, { status: 500 }); }
    const parsed = JSON.parse(jsonText);

    return NextResponse.json({
      birdseye: parsed.birdseye || '暂无摘要',
      videoTitle: video.title,
    });
  } catch (err: any) {
    const message = err?.message || '生成鸟瞰摘要失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
