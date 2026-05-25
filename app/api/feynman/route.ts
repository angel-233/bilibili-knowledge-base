import { robustExtractJson } from '@/lib/extract-json';
import { NextRequest, NextResponse } from 'next/server';
import { initDb, getVideoById, getConversationsByVideoId, updateFeynmanScore, addConversation } from '@/lib/db';
import { FEYNMAN_PROMPT } from '@/lib/prompts/feynman';
import { truncateText } from '@/lib/text-utils';
import { formatConversationHistory } from '@/lib/chat-utils';
import { resolveLlmConfig, buildChatCompletionUrl } from '@/lib/llm-config';

export async function POST(req: NextRequest) {
  try {
    const { videoId, userExplanation } = await req.json();
    if (!videoId || typeof videoId !== 'number') {
      return NextResponse.json({ error: '缺少 videoId' }, { status: 400 });
    }
    if (!userExplanation || typeof userExplanation !== 'string') {
      return NextResponse.json({ error: '缺少用户解释' }, { status: 400 });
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

    const conversations = await getConversationsByVideoId(videoId);
    const conversationText = formatConversationHistory(conversations);

    const prompt = FEYNMAN_PROMPT
      .replace('{{conversationHistory}}', truncateText(conversationText))
      .replace('{{userExplanation}}', userExplanation);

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
        temperature: 0.3,
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      return NextResponse.json({ error: `API 错误: ${res.status} ${text}` }, { status: 500 });
    }

    const data = await res.json();
    const raw = data.choices?.[0]?.message?.content || '';

    const jsonText = robustExtractJson(raw);
    if (!jsonText) { return NextResponse.json({ error: "无法解析AI返回的内容" }, { status: 500 }); }
    const parsed = JSON.parse(jsonText);
    

    const score = Math.max(0, Math.min(100, Number(parsed.score) || 0));
    const breakdown = parsed.breakdown || {};
    const feedback = parsed.feedback || '';
    const isAccurate = !!parsed.isAccurate;

    await updateFeynmanScore(videoId, score);
    await addConversation(videoId, 'system', `[费曼挑战] 用户解释：${userExplanation}`);
    await addConversation(videoId, 'system', `[费曼评估] 得分：${score}。${feedback}`);

    return NextResponse.json({
      score,
      breakdown,
      feedback,
      isAccurate,
    });
  } catch (err: any) {
    const message = err?.message || '费曼评估失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
