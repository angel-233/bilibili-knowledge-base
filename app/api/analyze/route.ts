import { robustExtractJson } from '@/lib/extract-json';
import { NextRequest, NextResponse } from 'next/server';
import { initDb, updateAnatomy } from '@/lib/db';
import { ANATOMY_PROMPT } from '@/lib/prompts/anatomy';
import { AnatomyResult } from '@/lib/types';

const DEFAULT_DEEPSEEK_MODEL = 'deepseek-chat';
const DEFAULT_CLAUDE_MODEL = 'claude-3-5-haiku-20241022';

async function callOpenAICompatible(
  baseUrl: string,
  model: string,
  apiKey: string,
  subtitle: string
): Promise<string> {
  const prompt = ANATOMY_PROMPT.replace('{{subtitle}}', subtitle);

  const url = baseUrl.endsWith('/chat/completions')
    ? baseUrl
    : `${baseUrl.replace(/\/$/, '')}/chat/completions`;

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.3,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API 错误: ${res.status} ${text}`);
  }

  const data = await res.json();
  return data.choices?.[0]?.message?.content || '';
}

async function callClaude(subtitle: string, apiKey: string, model: string): Promise<string> {
  const prompt = ANATOMY_PROMPT.replace('{{subtitle}}', subtitle);

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model,
      max_tokens: 4096,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.3,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Claude API 错误: ${res.status} ${text}`);
  }

  const data = await res.json();
  return data.content?.[0]?.text || '';
}


export async function POST(req: NextRequest) {
  try {
    const { id, subtitle, provider, apiKey, model, baseUrl } = await req.json();
    if (!subtitle || typeof subtitle !== 'string') {
      return NextResponse.json({ error: '缺少字幕内容' }, { status: 400 });
    }
    if (!apiKey || typeof apiKey !== 'string') {
      return NextResponse.json({ error: '缺少 API Key' }, { status: 400 });
    }

    let raw: string;
    if (provider === 'claude') {
      raw = await callClaude(subtitle, apiKey, model || DEFAULT_CLAUDE_MODEL);
    } else if (provider === 'custom') {
      if (!baseUrl || !model) {
        return NextResponse.json({ error: '自定义模型需要 Base URL 和 Model' }, { status: 400 });
      }
      raw = await callOpenAICompatible(baseUrl, model, apiKey, subtitle);
    } else {
      raw = await callOpenAICompatible(
        'https://api.deepseek.com',
        model || DEFAULT_DEEPSEEK_MODEL,
        apiKey,
        subtitle
      );
    }

    const jsonText = robustExtractJson(raw);
    if (!jsonText) { return NextResponse.json({ error: '无法解析AI返回的内容' }, { status: 500 }); }
    const anatomy: AnatomyResult = JSON.parse(jsonText);

    if (id) {
      await initDb();
      await updateAnatomy(id, JSON.stringify(anatomy));
    }

    return NextResponse.json({ anatomy });
  } catch (err: any) {
    const message = err?.message || '分析失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
