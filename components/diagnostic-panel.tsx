'use client';

import { useState } from 'react';
import { Loader2, ArrowRight, SkipForward, BookOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { VideoChapter } from '@/lib/types';

interface DiagnosticPanelProps {
  chapters: VideoChapter[];
  videoTitle: string;
  onComplete: (chapterId: number) => void;
  onSkip: () => void;
  loading?: boolean;
}

export function DiagnosticPanel({ chapters, videoTitle, onComplete, onSkip, loading }: DiagnosticPanelProps) {
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const isSingleChapter = chapters.length === 1;

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6 border rounded-xl p-6 bg-muted/20">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-medium flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5 text-primary" />
            选择你想深入学习的章节
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            AI 已将视频划分为 {chapters.length} 个知识单元，点击选择起点
          </p>
        </div>
        <button
          onClick={onSkip}
          className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
          disabled={loading}
        >
          <SkipForward className="w-3.5 h-3.5" />
          跳过
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
          <span className="ml-2 text-sm text-muted-foreground">AI 正在阅读字幕并划分章节...</span>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="space-y-2">
            {chapters.map((ch, idx) => (
              <button
                key={ch.id}
                onClick={() => setSelectedId(ch.id)}
                className={`w-full text-left rounded-lg border transition-colors p-3 ${
                  selectedId === ch.id
                    ? 'border-primary bg-primary/5'
                    : 'border-input hover:bg-muted/50'
                }`}
              >
                <div className="flex items-start gap-3">
                  <span className={`flex items-center justify-center w-6 h-6 rounded-full text-xs font-medium shrink-0 mt-0.5 ${
                    selectedId === ch.id
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground'
                  }`}>
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <div className={`text-sm font-medium ${selectedId === ch.id ? 'text-foreground' : 'text-muted-foreground'}`}>
                      {ch.title}
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                      {ch.summary}
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>

          <Button
            onClick={() => selectedId !== null && onComplete(selectedId)}
            disabled={selectedId === null}
            className="w-full"
          >
            <ArrowRight className="w-4 h-4 mr-1.5" />
            {isSingleChapter ? '开始学习' : '从选中章节开始学习'}
          </Button>
        </div>
      )}
    </div>
  );
}
