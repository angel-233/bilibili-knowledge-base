import { robustExtractJson } from '@/lib/extract-json';
import { NextRequest, NextResponse } from 'next/server';
import { initDb, getVideoById, getVideoSegments, insertVideoSegments, deleteVideoSegments } from '@/lib/db';
import { SEGMENTATION_PROMPT } from '@/lib/prompts/segmentation';
import { splitSubtitleByChunks } from '@/lib/text-utils';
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

    // Check if segments already exist
    const existing = await getVideoSegments(videoId);
    if (existing.length > 0) {
      return NextResponse.json({ segments: existing });
    }

    const config = resolveLlmConfig(req);
    if (!config || !config.apiKey) {
      return NextResponse.json({ error: '请先配置 API Key' }, { status: 400 });
    }

    // For short videos (< 8000 chars), skip segmentation and treat as single segment
    if (video.subtitle.length < 8000) {
      const singleSegment = [{
        title: '核心内容',
        summary: '视频主要知识点的完整讲解',
        start_char: 0,
        end_char: video.subtitle.length,
        core_concepts: null,
      }];
      await deleteVideoSegments(videoId);
      await insertVideoSegments(videoId, singleSegment);
      const segments = await getVideoSegments(videoId);
      return NextResponse.json({ segments });
    }

    // For long videos, use LLM to generate segments
    const subtitleForPrompt = video.subtitle.length > 15000
      ? video.subtitle.slice(0, 15000) + '\n...（字幕过长，后续内容省略）'
      : video.subtitle;

    const prompt = SEGMENTATION_PROMPT
      .replace('{{subtitle}}', subtitleForPrompt)
      .replace('{{totalLength}}', String(video.subtitle.length));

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
      throw new Error(`API 错误: ${res.status} ${text}`);
    }

    const data = await res.json();
    const raw = data.choices?.[0]?.message?.content || '';
    const jsonText = robustExtractJson(raw);
    if (!jsonText) { return NextResponse.json({ error: "无法解析AI返回的内容" }, { status: 500 }); }
    const parsed = JSON.parse(jsonText);
    
    const segments: Array<{ title: string; summary: string; start_char?: number; end_char?: number }> = parsed.segments || [];

    // If LLM failed to return valid segments, fallback to even chunks
    if (segments.length === 0) {
      const chunks = splitSubtitleByChunks(video.subtitle, 4000);
      const fallbackSegments = chunks.map((c, i) => ({
        title: `第 ${i + 1} 部分`,
        summary: `视频第 ${i + 1} 段内容`,
        start_char: c.start,
        end_char: c.end,
        core_concepts: null,
      }));
      await deleteVideoSegments(videoId);
      await insertVideoSegments(videoId, fallbackSegments);
      const result = await getVideoSegments(videoId);
      return NextResponse.json({ segments: result });
    }

    // Map LLM segments to actual character ranges
    const charRanges = splitSubtitleByChunks(video.subtitle, Math.ceil(video.subtitle.length / segments.length));
    const mappedSegments = segments.map((s, i) => ({
      title: s.title,
      summary: s.summary,
      start_char: charRanges[i]?.start ?? 0,
      end_char: charRanges[i]?.end ?? video.subtitle.length,
      core_concepts: null,
    }));

    await deleteVideoSegments(videoId);
    await insertVideoSegments(videoId, mappedSegments);
    const result = await getVideoSegments(videoId);
    return NextResponse.json({ segments: result });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || '分段失败' }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const videoId = Number(req.nextUrl.searchParams.get('videoId'));
    if (!videoId) {
      return NextResponse.json({ error: '缺少 videoId' }, { status: 400 });
    }
    await initDb();
    const segments = await getVideoSegments(videoId);
    return NextResponse.json({ segments });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || '获取分段失败' }, { status: 500 });
  }
}
