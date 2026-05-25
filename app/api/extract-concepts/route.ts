import { robustExtractJson } from '@/lib/extract-json';
import { NextRequest, NextResponse } from 'next/server';
import { initDb, getVideoById, getConversationsByVideoId, getConceptByLabel, insertConceptNode, insertConceptVideoLink, insertConceptRelation, createReviewCard } from '@/lib/db';
import { CONCEPT_EXTRACTION_PROMPT } from '@/lib/prompts/concept-extraction';
import { truncateText } from '@/lib/text-utils';
import { formatConversationHistory } from '@/lib/chat-utils';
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

    const conversations = await getConversationsByVideoId(videoId);
    if (conversations.length === 0) {
      return NextResponse.json({ error: '该视频尚无对话历史' }, { status: 400 });
    }

    const config = resolveLlmConfig(req);
    if (!config || !config.apiKey) {
      return NextResponse.json({ error: '请先配置 API Key' }, { status: 400 });
    }

    const conversationText = formatConversationHistory(conversations);
    const prompt = CONCEPT_EXTRACTION_PROMPT.replace('{{conversationHistory}}', truncateText(conversationText));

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
    
    const concepts: Array<{ label: string; description?: string }> = parsed.concepts || [];
    const relations: Array<{ source: string; target: string; type?: string }> = parsed.relations || [];

    const conceptIdMap = new Map<string, number>();

    for (const c of concepts) {
      const label = c.label.trim();
      if (!label) continue;
      const existing = await getConceptByLabel(label);
      if (existing) {
        conceptIdMap.set(label, existing.id);
        await insertConceptVideoLink(existing.id, videoId, 'chat_extraction');
        await createReviewCard(existing.id, label, c.description || null);
      } else {
        const newId = await insertConceptNode(label, c.description || null, videoId);
        conceptIdMap.set(label, newId);
        await insertConceptVideoLink(newId, videoId, 'chat_extraction');
        await createReviewCard(newId, label, c.description || null);
      }
    }

    for (const r of relations) {
      const sourceLabel = r.source.trim();
      const targetLabel = r.target.trim();
      const sourceId = conceptIdMap.get(sourceLabel);
      const targetId = conceptIdMap.get(targetLabel);
      if (!sourceId || !targetId) continue;
      if (sourceId === targetId) continue;

      const relationType = ['related', 'prerequisite', 'contradicts', 'analogy'].includes(r.type || '')
        ? (r.type as string)
        : 'related';

      await insertConceptRelation(sourceId, targetId, relationType, videoId);
    }

    return NextResponse.json({ success: true, conceptCount: concepts.length, relationCount: relations.length });
  } catch (err: any) {
    const message = err?.message || '概念提取失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
