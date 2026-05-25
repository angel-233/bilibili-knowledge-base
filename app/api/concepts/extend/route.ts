import { robustExtractJson } from '@/lib/extract-json';
import { NextRequest, NextResponse } from 'next/server';


export async function POST(req: NextRequest) {
  try {
    const { label, description } = await req.json();
    if (!label || typeof label !== 'string') {
      return NextResponse.json({ error: '缺少概念名称' }, { status: 400 });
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

    const prompt = `你是一位博学多才的学者。请为以下概念生成"延伸阅读"，帮助学习者跳出单一视频的限制，从更广阔的知识网络中理解这个概念。

【概念】
名称：${label}
定义：${description || '（暂无定义）'}

要求：
1. 最新进展：该概念在学术界或工业界的 1-2 个最新发展（2023-2026）
2. 深层联系：与哪些更广为人知的理论/框架有关联
3. 推荐阅读：2-3 本相关书籍或经典论文（只列书名/标题，不要虚构）
4. 实际陷阱：初学者在实践中常见的 1-2 个误区
5. 控制在 300 字以内，结构化输出

输出格式（严格JSON）：
{
  "extendedKnowledge": "延伸阅读文本（用 Markdown 格式，含小标题）"
}

请只返回JSON，不要包含任何其他文字。`;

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
    if (!jsonText) { return NextResponse.json({ error: "无法解析AI返回的内容" }, { status: 500 }); }
    const parsed = JSON.parse(jsonText);
    

    return NextResponse.json({ extendedKnowledge: parsed.extendedKnowledge || '暂无延伸阅读' });
  } catch (err: any) {
    const message = err?.message || '生成延伸阅读失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
