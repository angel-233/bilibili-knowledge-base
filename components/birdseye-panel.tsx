'use client';

import { ArrowRight, Compass, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface BirdseyePanelProps {
  text: string;
  videoTitle: string;
  onContinue: () => void;
  loading?: boolean;
}

export function BirdseyePanel({ text, videoTitle, onContinue, loading }: BirdseyePanelProps) {
  if (loading) {
    return (
      <div className="w-full max-w-2xl mx-auto border rounded-xl p-8 bg-muted/20 text-center space-y-4">
        <Loader2 className="w-6 h-6 animate-spin text-primary mx-auto" />
        <div className="space-y-1">
          <p className="text-sm text-muted-foreground">AI 正在速读视频...</p>
          <p className="text-xs text-muted-foreground">为你准备 30 秒全局鸟瞰</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-2xl mx-auto border rounded-xl p-6 bg-muted/20 space-y-5">
      <div className="flex items-center gap-2">
        <Compass className="w-4 h-4 text-primary" />
        <h3 className="text-sm font-medium">30 秒鸟瞰</h3>
      </div>

      <div className="bg-background border rounded-lg p-4 space-y-3">
        <p className="text-sm leading-relaxed text-foreground">{text}</p>
      </div>

      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">
          了解全局后，你可以选择一个章节深入学习
        </p>
        <Button onClick={onContinue} size="sm">
          <ArrowRight className="w-4 h-4 mr-1.5" />
          选择章节
        </Button>
      </div>
    </div>
  );
}
