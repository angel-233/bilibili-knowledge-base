import { NextRequest, NextResponse } from 'next/server';
import {
  initDb,
  getVideoById,
  getConversationsByVideoId,
  addConversation,
  getVideoSegments,
  getConversationSummary,
  upsertConversationSummary,
} from '@/lib/db';
import { CHAT_TUTOR_PROMPT } from '@/lib/prompts/chat-tutor';
import { CONVERSATION_SUMMARY_PROMPT } from '@/lib/prompts/conversation-summary';
import { robustExtractJson } from '@/lib/extract-json';
import { resolveLlmConfig, buildChatCompletionUrl } from '@/lib/llm-config';

const MODE_INSTRUCTIONS: Record<string, string> = {
  beginner: '学生是零基础，需要从零开始逐步引导。用通俗的语言，多举例子，不要假设学生有任何前置知识。',
  review: '学生已经看过视频，对内容有大致印象。请先列出本章节5个核心要点，让学生确认哪些已掌握。之后学生将指出没掌握的部分，你只针对那些部分详细讲解。',
  advanced: '学生已经掌握基础内容。请直接讨论进阶话题、边缘案例、实际应用中的常见误区和陷阱，以及与其他知识点的深层联系。',
};

function getModeInstruction(mode: string): string {
  return MODE_INSTRUCTIONS[mode] || '学生正在通过视频学习，你可以假设他已经看过视频，对内容有大致印象但可能存在理解不透彻的地方。';
}

function estimateTokens(text: string): number {
  return Math.ceil(text.length * 1.5);
}

const STATE_MARKER_REGEX = /\[\[STATE:(\w+)\]\]/g;

function stripStateMarkers(text: string): { content: string; state: string | null } {
  const matches = Array.from(text.matchAll(STATE_MARKER_REGEX));
  const state = matches.length > 0 ? matches[matches.length - 1][1] : null;
  const content = text.replace(STATE_MARKER_REGEX, '').trim();
  return { content, state };
}

async function generateConversationSummary(
  videoId: number,
  config: any,
  history: Array<{ role: string; content: string }>
) {
  try {
    const existing = await getConversationSummary(videoId);
    const existingSummary = existing?.summary || '（无历史摘要）';

    const newConversation = history
      .filter((h) => h.role === 'user' || h.role === 'assistant')
      .slice(-6)
      .map((h) => `${h.role === 'user' ? '学生' : '讲师'}：${h.content}`)
      .join('\n');

    const prompt = CONVERSATION_SUMMARY_PROMPT
      .replace('{{existingSummary}}', existingSummary)
      .replace('{{newConversation}}', newConversation);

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

    if (!res.ok) return;

    const data = await res.json();
    const raw = data.choices?.[0]?.message?.content || '';

    const jsonText = robustExtractJson(raw);
    if (!jsonText) return;
    const parsed = JSON.parse(jsonText);
    if (parsed.summary) {
      await upsertConversationSummary(videoId, parsed.summary, parsed.teaching_state || 'teaching');
    }
  } catch {
    // background summary generation failure is non-critical
  }
}

export async function POST(req: NextRequest) {
  try {
    const { videoId, message, chapterIndex = 0, learningMode = 'beginner', isExtension = false } = await req.json();
    if (!videoId || typeof videoId !== 'number') {
      return new Response(JSON.stringify({ error: '缺少 videoId' }), { status: 400 });
    }
    if (!message || typeof message !== 'string') {
      return new Response(JSON.stringify({ error: '缺少 message' }), { status: 400 });
    }

    await initDb();
    const video = await getVideoById(videoId);
    if (!video) {
      return new Response(JSON.stringify({ error: '视频不存在' }), { status: 404 });
    }

    const config = resolveLlmConfig(req);
    if (!config || !config.apiKey) {
      return new Response(JSON.stringify({ error: '请先配置 API Key' }), { status: 400 });
    }

    const useStream = req.headers.get('x-use-stream') !== 'false';

    // Get segments for chapter-scoped teaching
    const segments = await getVideoSegments(videoId);
    const segment = segments[chapterIndex] || segments[0];
    const chapterTitle = segment?.title || '核心内容';
    const chapterSummary = segment?.summary || '';
    const chapterSubtitle = segment
      ? video.subtitle.slice(segment.start_char, segment.end_char)
      : video.subtitle;

    // Get conversation history
    const conversations = await getConversationsByVideoId(videoId);
    const history = conversations.map((c) => ({ role: c.role, content: c.content }));

    // Get incremental summary
    const convSummary = await getConversationSummary(videoId);

    // Truncate chapter subtitle if still too long (>6000 chars ≈ 9000 tokens)
    let scopedSubtitle = chapterSubtitle;
    if (chapterSubtitle.length > 6000) {
      scopedSubtitle = chapterSubtitle.slice(0, 6000) + '\n...（本章内容过长，已截断）';
    }

    // Build system prompt
    const modeInstruction = getModeInstruction(learningMode);
    const systemPrompt = CHAT_TUTOR_PROMPT
      .replace('{{chapterTitle}}', chapterTitle)
      .replace('{{chapterSummary}}', chapterSummary)
      .replace('{{subtitle}}', scopedSubtitle)
      .replace('{{modeInstruction}}', modeInstruction);

    // Build messages: system + summary context + last 2 full turns + current message
    const messages: Array<{ role: string; content: string }> = [
      { role: 'system', content: systemPrompt },
    ];

    // Extension mode: allow AI to go beyond video content
    if (isExtension) {
      messages.push({
        role: 'system',
        content: '【延伸模式】用户要求你跳出视频字幕的限制，引入外部知识进行纵向深入。你可以：1）补充该知识在学术界/工业界的最新进展；2）介绍相关理论、历史背景或前沿研究；3）给出实际应用中的案例和陷阱。请务必区分"视频中提到的内容"和"延伸补充的内容"，对延伸部分用"（延伸）"标记。',
      });
    }

    // Add conversation summary as system context if exists
    if (convSummary?.summary) {
      messages.push({
        role: 'system',
        content: `【已进行对话摘要】${convSummary.summary}`,
      });
    }

    // Add last 2 full turns (user + assistant pairs) - lightweight context
    const chatHistory = history.filter((h) => h.role === 'user' || h.role === 'assistant');
    const lastTurns = chatHistory.slice(-4); // last 2 pairs max
    for (const h of lastTurns) {
      messages.push({ role: h.role, content: h.content });
    }

    messages.push({ role: 'user', content: message });

    // Count turns for background summary trigger
    const turnCount = chatHistory.filter((h) => h.role === 'user').length;
    const shouldGenerateSummary = turnCount > 0 && turnCount % 3 === 0;

    const url = buildChatCompletionUrl(config.baseUrl);

    if (useStream) {
      const encoder = new TextEncoder();
      const stream = new ReadableStream({
        async start(controller) {
          let assistantContent = '';
          let detectedState: string | null = null;
          let reader: ReadableStreamDefaultReader<Uint8Array> | null = null;

          try {
            const res = await fetch(url, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${config.apiKey}`,
              },
              body: JSON.stringify({
                model: config.model,
                messages,
                temperature: 0.7,
                stream: true,
              }),
              signal: req.signal,
            });

            if (!res.ok) {
              const text = await res.text();
              controller.enqueue(encoder.encode(`event: error\ndata: ${JSON.stringify({ message: `API 错误: ${res.status}` })}\n\n`));
              controller.close();
              return;
            }

            reader = res.body?.getReader() ?? null;
            if (!reader) {
              controller.enqueue(encoder.encode(`event: error\ndata: ${JSON.stringify({ message: '无法读取响应流' })}\n\n`));
              controller.close();
              return;
            }

            const decoder = new TextDecoder();

            while (true) {
              if (req.signal.aborted) {
                reader.cancel().catch(() => {});
                break;
              }
              const { done, value } = await reader.read();
              if (done) break;

              const chunk = decoder.decode(value, { stream: true });
              const lines = chunk.split('\n');

              for (const line of lines) {
                if (line.startsWith('data: ')) {
                  const data = line.slice(6);
                  if (data === '[DONE]') continue;
                  try {
                    const parsed = JSON.parse(data);
                    const delta = parsed.choices?.[0]?.delta?.content || '';
                    if (delta) {
                      assistantContent += delta;
                      controller.enqueue(encoder.encode(`event: message\ndata: ${JSON.stringify({ chunk: delta })}\n\n`));
                    }
                  } catch {
                    // ignore parse error for [DONE] or malformed chunks
                  }
                }
              }
            }

            // Strip state markers and detect state
            const { content: cleanContent, state } = stripStateMarkers(assistantContent);
            detectedState = state;

            // Persist user + assistant messages together after LLM success
            await addConversation(videoId, 'user', message);
            await addConversation(videoId, 'assistant', cleanContent);

            // Background summary generation every 3 turns
            if (shouldGenerateSummary) {
              const allHistory = [...history, { role: 'user', content: message }, { role: 'assistant', content: cleanContent }];
              generateConversationSummary(videoId, config, allHistory).catch(() => {});
            }

            controller.enqueue(encoder.encode(`event: done\ndata: ${JSON.stringify({ state: detectedState })}\n\n`));
            controller.close();
          } catch (err: any) {
            if (assistantContent) {
              const { content: cleanContent } = stripStateMarkers(assistantContent);
              try {
                await addConversation(videoId, 'user', message);
                await addConversation(videoId, 'assistant', cleanContent);
              } catch {
                // ignore persistence error
              }
            }
            controller.enqueue(encoder.encode(`event: error\ndata: ${JSON.stringify({ message: err?.message || '请求失败' })}\n\n`));
            controller.close();
          }
        },
      });

      return new Response(stream, {
        headers: {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          Connection: 'keep-alive',
        },
      });
    } else {
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.apiKey}`,
        },
        body: JSON.stringify({
          model: config.model,
          messages,
          temperature: 0.7,
        }),
      });

      if (!res.ok) {
        const text = await res.text();
        return NextResponse.json({ error: `API 错误: ${res.status} ${text}` }, { status: 500 });
      }

      const data = await res.json();
      const rawContent = data.choices?.[0]?.message?.content || '';
      const { content: cleanContent, state: detectedState } = stripStateMarkers(rawContent);

      await addConversation(videoId, 'user', message);
      await addConversation(videoId, 'assistant', cleanContent);

      // Background summary generation every 3 turns
      if (shouldGenerateSummary) {
        const allHistory = [...history, { role: 'user', content: message }, { role: 'assistant', content: cleanContent }];
        generateConversationSummary(videoId, config, allHistory).catch(() => {});
      }

      return NextResponse.json({ reply: cleanContent, state: detectedState });
    }
  } catch (err: any) {
    const message = err?.message || '对话失败';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
