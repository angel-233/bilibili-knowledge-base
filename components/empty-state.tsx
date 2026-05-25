'use client';

import { Brain, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SAMPLE_ANATOMY } from './sample-data';

interface EmptyStateProps {
  onTrySample: () => void;
}

export function EmptyState({ onTrySample }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center space-y-6">
      <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center">
        <Brain className="w-8 h-8 text-muted-foreground" />
      </div>
      <div className="space-y-2">
        <h3 className="text-lg font-semibold">还没有学习记录</h3>
        <p className="text-sm text-muted-foreground max-w-sm">
          粘贴一个 B站知识视频链接，AI 私教会陪你逐层拆解、对话理解，最后帮你整理进知识星空。
        </p>
      </div>
      <Button variant="outline" onClick={onTrySample} className="gap-2">
        查看示例解剖图
        <ArrowRight className="w-4 h-4" />
      </Button>
    </div>
  );
}
