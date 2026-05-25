'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Send, Loader2, RotateCcw, ArrowLeft, BookOpen, CheckCircle, Sparkles, Network, Square, Download, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { DiagnosticPanel } from './diagnostic-panel';
import { BirdseyePanel } from './birdseye-panel';
import { ModeSelector, getFirstMessageForMode } from './mode-selector';
import { ChatMessage } from './chat-message';
import { FeynmanChallenge, FeynmanResultCard } from './feynman-challenge';
import { ConversationMessage, FeynmanResult, VideoChapter, LearningMode } from '@/lib/types';

interface ChatExtractionProps {
  videoId: number;
  videoTitle: string;
  onBackToCard?: () => void;
}

type ChatPhase = 'birdseye' | 'birdseye_loading' | 'diagnostic' | 'mode_selection' | 'chatting' | 'loading' | 'error' | 'feynman' | 'feynman_result' | 'extracting' | 'completed' | 'wrap_prompt';

export function ChatExtraction({ videoId, videoTitle, onBackToCard }: ChatExtractionProps) {
  const [phase, setPhase] = useState<ChatPhase>('birdseye_loading');
  const [chapters, setChapters] = useState<VideoChapter[]>([]);
  const [birdseyeText, setBirdseyeText] = useState<string>('');
  const [selectedChapter, setSelectedChapter] = useState<number>(0);
  const [learningMode, setLearningMode] = useState<LearningMode>('beginner');
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [input, setInput] = useState('');
  const [streamingContent, setStreamingContent] = useState('');
  const [error, setError] = useState('');
  const [extractResult, setExtractResult] = useState<{ conceptCount: number; relationCount: number } | null>(null);
  const [feynmanResult, setFeynmanResult] = useState<FeynmanResult | null>(null);
  const [feynmanLoading, setFeynmanLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [wrapPrompt, setWrapPrompt] = useState<string | null>(null);
  const [crossVideoHints, setCrossVideoHints] = useState<Array<{ label: string; otherVideoTitle: string }>>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const messagesRef = useRef<ConversationMessage[]>([]);
  const abortControllerRef = useRef<AbortController | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const isAtBottomRef = useRef(true);
  const [showScrollButton, setShowScrollButton] = useState(false);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const handleScroll = () => {
      const threshold = 80;
      const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < threshold;
      isAtBottomRef.current = atBottom;
      if (atBottom) setShowScrollButton(false);
    };
    el.addEventListener('scroll', handleScroll);
    return () => el.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (isAtBottomRef.current) {
      scrollToBottom();
    } else if ((messages.length > 0 || streamingContent) && scrollContainerRef.current) {
      setShowScrollButton(true);
    }
  }, [messages, streamingContent]);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    setChapters([]);
    setSelectedChapter(0);
    setBirdseyeText('');
    setCrossVideoHints([]);
    setPhase('birdseye_loading');
  }, [videoId]);

  useEffect(() => {
    if (phase === 'chatting') {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [phase]);

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [input]);

  const getLLMHeaders = useCallback(() => {
    const configsRaw = localStorage.getItem('llm_configs') || '[]';
    const activeId = localStorage.getItem('llm_active_config_id') || '';
    return {
      'x-llm-config': configsRaw,
      'x-llm-active-id': activeId,
    };
  }, []);

  const loadHistory = useCallback(async () => {
    try {
      const res = await fetch(`/api/conversations?videoId=${videoId}`);
      const data = await res.json();
      if (data.conversations) {
        setMessages(data.conversations);
        const hasAssistant = data.conversations.some((c: ConversationMessage) => c.role === 'assistant');
        if (hasAssistant) {
          setPhase('chatting');
        }
      }
    } catch (err) {
    console.error(err);
  }
  }, [videoId]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const generateBirdseye = async () => {
    setPhase('birdseye_loading');
    setError('');
    try {
      const res = await fetch('/api/birdseye', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getLLMHeaders(),
        },
        body: JSON.stringify({ videoId }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || '生成鸟瞰摘要失败');
      }
      if (messagesRef.current.length === 0) {
        setBirdseyeText(data.birdseye || '');
        setPhase('birdseye');
      }
    } catch (err: any) {
      if (messagesRef.current.length === 0) {
        setError(err?.message || '生成鸟瞰摘要失败');
        setPhase('error');
      }
    }
  };

  const generateDiagnostic = async () => {
    setPhase('loading');
    setError('');
    try {
      const res = await fetch('/api/diagnostic', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getLLMHeaders(),
        },
        body: JSON.stringify({ videoId }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || '生成章节大纲失败');
      }
      if (messagesRef.current.length === 0) {
        setChapters(data.chapters || []);
        setPhase('diagnostic');
      }
    } catch (err: any) {
      if (messagesRef.current.length === 0) {
        setError(err?.message || '生成章节大纲失败');
        setPhase('error');
      }
    }
  };

  useEffect(() => {
    if (phase === 'birdseye_loading') {
      generateBirdseye();
    }
  }, []);

  const handleDiagnosticComplete = async (chapterId: number) => {
    setSelectedChapter(chapterId);
    const chapter = chapters[chapterId];
    const chapterText = chapter
      ? `用户选择从章节「${chapter.title}」开始学习。\n章节摘要：${chapter.summary}`
      : '用户选择跳过章节选择';

    try {
      const res = await fetch('/api/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ videoId, role: 'diagnostic', content: chapterText }),
      });
      if (!res.ok) throw new Error('保存章节选择失败');
    } catch (err: any) {
      setError(err?.message || '保存章节选择失败');
      return;
    }

    setMessages((prev) => [...prev, { video_id: videoId, role: 'diagnostic', content: chapterText }]);
    setPhase('mode_selection');
  };

  const fetchCrossVideoHints = async () => {
    try {
      const res = await fetch(`/api/videos/${videoId}/related-concepts`);
      if (!res.ok) return;
      const data = await res.json();
      if (data.concepts?.length > 0) {
        const unique = new Map<string, { label: string; otherVideoTitle: string }>();
        for (const c of data.concepts) {
          if (!unique.has(c.label)) {
            unique.set(c.label, { label: c.label, otherVideoTitle: c.otherVideoTitle });
          }
        }
        setCrossVideoHints(Array.from(unique.values()));
      }
    } catch (err) {
    console.error(err);
  }
  };

  const handleModeSelect = async (mode: LearningMode) => {
    setLearningMode(mode);
    const modeText = `用户选择「${mode === 'beginner' ? '零基础模式' : mode === 'review' ? '复习模式' : '深化模式'}」进行学习。`;

    try {
      const res = await fetch('/api/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ videoId, role: 'diagnostic', content: modeText }),
      });
      if (!res.ok) throw new Error('保存学习模式失败');
    } catch (err: any) {
      setError(err?.message || '保存学习模式失败');
      return;
    }

    setMessages((prev) => [...prev, { video_id: videoId, role: 'diagnostic', content: modeText }]);
    setPhase('chatting');

    // Check cross-video knowledge while entering chat
    await fetchCrossVideoHints();

    // Send mode-specific first message
    const firstMsg = getFirstMessageForMode(mode);
    await sendMessage(firstMsg);
  };

  const handleModeBack = () => {
    setPhase('diagnostic');
  };

  const handleDiagnosticSkip = async () => {
    try {
      const res = await fetch('/api/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ videoId, role: 'diagnostic', content: '用户选择跳过章节选择，从第一章开始' }),
      });
      if (!res.ok) throw new Error('保存章节选择失败');
    } catch (err: any) {
      setError(err?.message || '保存章节选择失败');
      return;
    }
    setMessages((prev) => [...prev, { video_id: videoId, role: 'diagnostic', content: '用户选择跳过章节选择，从第一章开始' }]);
    setSelectedChapter(0);
    setPhase('mode_selection');
  };

  const sendMessage = async (text: string, isExtension = false) => {
    if (isSending) return;
    setError('');
    setStreamingContent('');
    setInput('');
    setIsSending(true);
    setWrapPrompt(null);

    const useStream = localStorage.getItem('llm_disable_stream') !== 'true';
    abortControllerRef.current = new AbortController();

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getLLMHeaders(),
          'x-use-stream': useStream ? 'true' : 'false',
        },
        body: JSON.stringify({ videoId, message: text, chapterIndex: selectedChapter, learningMode, isExtension }),
        signal: abortControllerRef.current.signal,
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || '发送失败');
      }

      if (useStream && res.headers.get('content-type')?.includes('text/event-stream')) {
        const reader = res.body?.getReader();
        const decoder = new TextDecoder();
        let fullContent = '';
        let detectedState: string | null = null;

        if (!reader) throw new Error('无法读取流');

        let streamError = '';
        let currentEvent = '';
        let currentData = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split('\n');

          for (const line of lines) {
            if (line.startsWith('event: ')) {
              currentEvent = line.slice(7);
            } else if (line.startsWith('data: ')) {
              currentData = line.slice(6);
            } else if (line === '' || line === '\r') {
              if (currentEvent === 'message' && currentData) {
                try {
                  const parsed = JSON.parse(currentData);
                  if (parsed.chunk) {
                    fullContent += parsed.chunk;
                    setStreamingContent(fullContent);
                  }
                } catch {
                  // ignore parse error
                }
              } else if (currentEvent === 'done' && currentData) {
                try {
                  const parsed = JSON.parse(currentData);
                  detectedState = parsed.state || null;
                } catch (err) {
    console.error(err);
  }
              } else if (currentEvent === 'error' && currentData) {
                try {
                  const parsed = JSON.parse(currentData);
                  streamError = parsed.message || '流式传输错误';
                } catch {
                  // ignore parse error
                }
              }
              currentEvent = '';
              currentData = '';
            }
          }
        }

        if (streamError) {
          throw new Error(streamError);
        }

        setStreamingContent('');
        await loadHistory();

        // Handle state markers
        if (detectedState === 'wrapping_up') {
          setWrapPrompt('这个章节的内容似乎已经讲解完毕。是否结束学习进入费曼挑战？');
        } else if (detectedState === 'checking_understanding') {
          setWrapPrompt(null);
        }
      } else {
        const data = await res.json();
        if (data.error) throw new Error(data.error);
        if (data.state === 'wrapping_up') {
          setWrapPrompt('这个章节的内容似乎已经讲解完毕。是否结束学习进入费曼挑战？');
        }
        await loadHistory();
      }
    } catch (err: any) {
      if (err.name === 'AbortError') {
        setStreamingContent('');
        await loadHistory().catch(() => {});
      } else {
        setError(err?.message || '发送失败，请重试');
      }
    } finally {
      abortControllerRef.current = null;
      setIsSending(false);
    }
  };

  const handleSubmit = async () => {
    if (!input.trim() || isSending || streamingContent) return;
    const text = input.trim();
    setInput('');
    setMessages((prev) => [...prev, { video_id: videoId, role: 'user', content: text }]);
    await sendMessage(text);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey && !streamingContent) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleRetry = () => {
    setError('');
    if (phase === 'error') {
      if (!birdseyeText) {
        generateBirdseye();
      } else {
        generateDiagnostic();
      }
    }
  };

  const handleRegenerate = async () => {
    if (isSending || streamingContent) return;
    const lastUserMsg = [...messages].reverse().find((m) => m.role === 'user');
    if (lastUserMsg) {
      await sendMessage(lastUserMsg.content);
    }
  };

  const handleStop = () => {
    abortControllerRef.current?.abort();
  };

  const handleEndLearning = async () => {
    setPhase('feynman');
    setError('');
    setWrapPrompt(null);
    // Background summary generation
    try {
      await fetch('/api/summarize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getLLMHeaders(),
        },
        body: JSON.stringify({ videoId }),
      });
    } catch {
      // ignore background error
    }
  };

  const handleFeynmanSubmit = async (explanation: string) => {
    setFeynmanLoading(true);
    setError('');
    try {
      const res = await fetch('/api/feynman', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getLLMHeaders(),
        },
        body: JSON.stringify({ videoId, userExplanation: explanation }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || '费曼评估失败');
      }
      setFeynmanResult(data as FeynmanResult);
      setPhase('feynman_result');
    } catch (err: any) {
      setError(err?.message || '费曼评估失败');
      setPhase('chatting');
    } finally {
      setFeynmanLoading(false);
    }
  };

  const handleFeynmanComplete = async () => {
    setPhase('extracting');
    try {
      const res = await fetch('/api/extract-concepts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getLLMHeaders(),
        },
        body: JSON.stringify({ videoId }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || '概念提取失败');
      }
      setExtractResult({ conceptCount: data.conceptCount || 0, relationCount: data.relationCount || 0 });
      setPhase('completed');
    } catch (err: any) {
      setError(err?.message || '概念提取失败');
      setPhase('chatting');
    }
  };

  const handleExportChat = () => {
    const filtered = messages.filter((m) => m.role !== 'system');
    if (filtered.length === 0) return;

    const lines: string[] = [
      `# ${videoTitle}`,
      '',
      `> 导出时间: ${new Date().toLocaleString()}`,
      '',
      '---',
      '',
    ];

    for (const msg of filtered) {
      const role = msg.role === 'user' ? '👤 用户' : msg.role === 'assistant' ? '🤖 AI' : msg.role === 'diagnostic' ? '📝 诊断' : msg.role;
      lines.push(`### ${role}`);
      lines.push('');
      lines.push(msg.content);
      lines.push('');
      lines.push('---');
      lines.push('');
    }

    const blob = new Blob([lines.join('\n')], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const safeTitle = videoTitle.replace(/[\\/:*?"<>|]/g, '_').slice(0, 50);
    a.download = `${safeTitle}-学习记录.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleContinueChat = () => {
    setFeynmanResult(null);
    setExtractResult(null);
    setPhase('chatting');
    setWrapPrompt(null);
  };

  const switchChapter = async (chapterId: number) => {
    if (chapterId === selectedChapter) return;
    setSelectedChapter(chapterId);
    const chapter = chapters[chapterId];
    const switchText = `我想切换到下一章「${chapter.title}」，请开始讲解。`;
    setMessages((prev) => [...prev, { video_id: videoId, role: 'user', content: switchText }]);
    await sendMessage(switchText);
  };

  if (phase === 'birdseye_loading') {
    return (
      <div className="w-full max-w-3xl mx-auto py-12 text-center space-y-3">
        <Loader2 className="w-6 h-6 animate-spin text-primary mx-auto" />
        <div className="space-y-1">
          <p className="text-sm text-muted-foreground">AI 正在速读视频...</p>
          <p className="text-xs text-muted-foreground">为你准备 30 秒全局鸟瞰</p>
        </div>
      </div>
    );
  }

  if (phase === 'birdseye') {
    return (
      <BirdseyePanel
        text={birdseyeText}
        videoTitle={videoTitle}
        onContinue={generateDiagnostic}
      />
    );
  }

  if (phase === 'loading' && chapters.length === 0) {
    return (
      <div className="w-full max-w-3xl mx-auto py-12 text-center space-y-3">
        <Loader2 className="w-6 h-6 animate-spin text-primary mx-auto" />
        <p className="text-sm text-muted-foreground">AI 正在阅读字幕，划分知识章节...</p>
      </div>
    );
  }

  if (phase === 'error') {
    return (
      <div className="w-full max-w-3xl mx-auto py-12 text-center space-y-3">
        <p className="text-sm text-red-500">{error}</p>
        <Button onClick={handleRetry} variant="outline" size="sm">
          <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
          重试
        </Button>
      </div>
    );
  }

  if (phase === 'feynman') {
    return (
      <div className="w-full max-w-3xl mx-auto py-8">
        <FeynmanChallenge
          videoTitle={videoTitle}
          onSubmit={handleFeynmanSubmit}
          onSkip={handleFeynmanComplete}
          loading={feynmanLoading}
        />
      </div>
    );
  }

  if (phase === 'feynman_result' && feynmanResult) {
    return (
      <div className="w-full max-w-3xl mx-auto py-8">
        <FeynmanResultCard
          score={feynmanResult.score}
          feedback={feynmanResult.feedback}
          breakdown={feynmanResult.breakdown}
          onContinueChat={feynmanResult.score < 60 ? handleContinueChat : undefined}
          onComplete={feynmanResult.score >= 60 ? handleFeynmanComplete : undefined}
        />
      </div>
    );
  }

  if (phase === 'extracting') {
    return (
      <div className="w-full max-w-3xl mx-auto py-12 text-center space-y-3">
        <Loader2 className="w-6 h-6 animate-spin text-primary mx-auto" />
        <p className="text-sm text-muted-foreground">AI 正在整理知识图谱...</p>
        <p className="text-xs text-muted-foreground">从对话中提取核心概念与关系</p>
      </div>
    );
  }

  if (phase === 'completed' && extractResult) {
    return (
      <div className="w-full max-w-3xl mx-auto py-12 text-center space-y-4">
        <CheckCircle className="w-10 h-10 text-green-500 mx-auto" />
        <div className="space-y-1">
          <h3 className="text-base font-medium">学习完成</h3>
          <p className="text-sm text-muted-foreground">
            已提取 {extractResult.conceptCount} 个概念，{extractResult.relationCount} 条关系
          </p>
        </div>
        <div className="flex items-center justify-center gap-2">
          <Link href="/graph">
            <Button variant="outline" size="sm">
              <Network className="w-3.5 h-3.5 mr-1.5" />
              查看知识星空
            </Button>
          </Link>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleContinueChat}
          >
            继续对话
          </Button>
        </div>
      </div>
    );
  }

  if (phase === 'mode_selection') {
    const chapter = chapters[selectedChapter];
    return (
      <ModeSelector
        chapterTitle={chapter?.title || videoTitle}
        onSelect={handleModeSelect}
        onBack={handleModeBack}
      />
    );
  }

  if (phase === 'diagnostic') {
    return (
      <DiagnosticPanel
        chapters={chapters}
        videoTitle={videoTitle}
        onComplete={handleDiagnosticComplete}
        onSkip={handleDiagnosticSkip}
      />
    );
  }

  return (
    <div className="w-full max-w-3xl mx-auto border rounded-xl bg-background flex flex-col h-[calc(100dvh-120px)]">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b">
        <div className="flex items-center gap-2 min-w-0">
          <BookOpen className="w-4 h-4 text-primary shrink-0" />
          <span className="text-sm font-medium truncate">{videoTitle}</span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {onBackToCard && (
            <button
              onClick={onBackToCard}
              className="p-1.5 text-muted-foreground hover:text-foreground transition-colors"
              title="查看旧版卡片"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            onClick={handleExportChat}
            className="p-1.5 text-muted-foreground hover:text-foreground transition-colors"
            title="导出对话记录"
          >
            <Download className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={handleEndLearning}
            disabled={!!streamingContent || isSending}
            className="flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium text-primary hover:bg-primary/10 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            title="结束学习并提取概念"
          >
            <Sparkles className="w-3.5 h-3.5" />
            结束学习
          </button>
        </div>
      </div>

      {/* Chapter Navigation */}
      {chapters.length > 1 && (
        <div className="px-4 py-2 border-b bg-muted/30">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            <span className="text-xs text-muted-foreground shrink-0">章节：</span>
            {chapters.map((ch, idx) => (
              <button
                key={ch.id}
                onClick={() => switchChapter(ch.id)}
                className={`flex items-center gap-0.5 px-2 py-0.5 rounded text-xs whitespace-nowrap transition-colors ${
                  selectedChapter === ch.id
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-background border hover:bg-muted'
                }`}
              >
                {ch.title}
                {idx < chapters.length - 1 && selectedChapter === ch.id && (
                  <ChevronRight className="w-3 h-3" />
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Wrap prompt */}
      {wrapPrompt && (
        <div className="px-4 py-3 border-b bg-amber-50 dark:bg-amber-950/20">
          <p className="text-xs text-amber-800 dark:text-amber-300 mb-2">{wrapPrompt}</p>
          <div className="flex items-center gap-2">
            <Button size="sm" className="h-7 text-xs" onClick={handleEndLearning}>
              结束学习
            </Button>
            <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => setWrapPrompt(null)}>
              继续对话
            </Button>
          </div>
        </div>
      )}

      {/* Messages */}
      <div ref={scrollContainerRef} className="flex-1 overflow-y-auto px-4 py-6 space-y-5 relative bg-background">
        {crossVideoHints.length > 0 && (
          <div className="bg-amber-50/50 dark:bg-amber-950/10 border border-amber-200/50 dark:border-amber-900/30 rounded-lg px-3 py-2 mb-2">
            <p className="text-xs text-amber-700 dark:text-amber-300 font-medium mb-1">知识关联提示</p>
            <div className="flex flex-wrap gap-1.5">
              {crossVideoHints.map((hint) => (
                <span key={hint.label} className="inline-flex items-center gap-1 text-xs text-amber-700 dark:text-amber-400 bg-amber-100 dark:bg-amber-900/30 px-1.5 py-0.5 rounded">
                  「{hint.label}」来自《{hint.otherVideoTitle}》
                </span>
              ))}
            </div>
            <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">
              你之前学过的这些概念与本视频内容有关联，可作为理解基础。
            </p>
          </div>
        )}
        {messages
          .filter((m) => m.role !== 'diagnostic' && !m.content.startsWith('[费曼'))
          .map((msg, idx) => (
            <ChatMessage
              key={msg.id ?? idx}
              role={msg.role as 'user' | 'assistant' | 'system'}
              content={msg.content}
              onRegenerate={msg.role === 'assistant' ? handleRegenerate : undefined}
            />
          ))}
        {streamingContent && (
          <ChatMessage role="assistant" content={streamingContent} />
        )}
        {isSending && !streamingContent && (
          <div className="flex justify-start">
            <div className="bg-muted rounded-xl px-4 py-3 text-sm">
              <div className="flex items-center gap-1">
                <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '0ms' }} />
                <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '150ms' }} />
                <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}
        {error && (
          <div className="flex items-center justify-center gap-2 py-2">
            <span className="text-xs text-red-500">{error}</span>
            <button
              onClick={() => setError('')}
              className="text-xs text-muted-foreground hover:text-foreground underline"
            >
              清除
            </button>
          </div>
        )}
        <div ref={messagesEndRef} />

        {showScrollButton && (
          <button
            onClick={() => {
              scrollToBottom();
              isAtBottomRef.current = true;
              setShowScrollButton(false);
            }}
            className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-1 px-3 py-1.5 rounded-full bg-background/90 backdrop-blur border shadow-sm text-xs font-medium text-foreground hover:bg-muted transition-colors z-10"
          >
            <span>跳到底部</span>
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
          </button>
        )}
      </div>

      {/* Input */}
      <div className="px-4 py-3 border-t">
        <div className="flex items-end gap-2">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="追问、要求举例、要求简化..."
            rows={1}
            className="flex-1 min-h-[40px] max-h-[120px] rounded-lg border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-y"
            style={{ lineHeight: '1.5' }}
          />
          <Button
            onClick={streamingContent ? handleStop : handleSubmit}
            disabled={(!input.trim() && !streamingContent) || isSending}
            size="icon"
            className="h-10 w-10 shrink-0"
          >
            {streamingContent ? (
              <Square className="w-4 h-4 fill-current" />
            ) : isSending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </Button>
        </div>
        <div className="flex items-center justify-between mt-1.5">
          <p className="text-xs text-muted-foreground">
            Enter 发送 · Shift+Enter 换行
          </p>
          <button
            onClick={() => {
              setMessages((prev) => [...prev, { video_id: videoId, role: 'user', content: '/延伸' }]);
              sendMessage('请对这个话题进行延伸讨论，引入视频之外的相关知识', true);
            }}
            disabled={isSending || !!streamingContent}
            className="text-xs text-muted-foreground hover:text-primary transition-colors disabled:opacity-50"
          >
            /延伸 — 引入外部知识
          </button>
        </div>
      </div>
    </div>
  );
}
