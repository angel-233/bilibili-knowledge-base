import { NextRequest, NextResponse } from 'next/server';
import { initDb, getConversationsByVideoId, updateChatSummary } from '@/lib/db';

function truncateText(text: string, maxChars: number = 12000): string {
  if (text.length <= maxChars) return text;
  return text.slice(0, maxChars) + '\n...（内容过长，已截断）';
}

export async function POST(req: NextRequest) {
  try {
    const { videoId } = await req.json();
    if (!videoId || typeof videoId !== 'number') {
      return NextResponse.json({ error: '缺少 videoId' }, { status: 400 });
    }

    await initDb();
    const conversations = await getConversationsByVideoId(videoId);
    if (conversations.length === 0) {
      return NextResponse.json({ error: '该视频尚无对话历史' }, { status: 400 });
    }

    const configsRaw = req.headers.get('x-llm-config');
    let config: any = null;
    if (configsRaw) {
      try {
        const configs = JSON.parse(configsRaw);
        const activeId = req.headers.get('x-llm-active-id');
        config = configs.find((c: any) => c.id === activeId) || configs[0];
      } catch (err) {
    console.error(err);
  }
    }

    if (!config || !config.apiKey) {
      return NextResponse.json({ error: '请先配置 API Key' }, { status: 400 });
    }

    const conversationText = conversations
      .filter((c) => c.role === 'user' || c.role === 'assistant')
      .map((c) => {
        const roleName = c.role === 'user' ? '用户' : 'AI';
        return `[${roleName}]\n${c.content}`;
      })
      .join('\n\n');

    const prompt = `请根据以下对话历史，生成一段300字以内的中文摘要。摘要需要包含：
1. 视频的核心主题
2. 用户学到的关键概念（2-3个）
3. 用户的理解水平和兴趣点

【对话历史】
${truncateText(conversationText)}

请直接输出摘要文本，不要JSON格式。`;

    const baseUrl = config.baseUrl.replace(/\/$/, '');
    const url = `${baseUrl}/chat/completions`;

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
        max_tokens: 600,
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      return NextResponse.json({ error: `API 错误: ${res.status} ${text}` }, { status: 500 });
    }

    const data = await res.json();
    const summary = data.choices?.[0]?.message?.content?.trim() || '';

    if (summary) {
      await updateChatSummary(videoId, summary);
    }

    return NextResponse.json({ summary });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || '生成摘要失败' }, { status: 500 });
  }
}
