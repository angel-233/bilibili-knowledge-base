'use client';

import { useEffect, useState } from 'react';
import { Play, Clock } from 'lucide-react';

interface ContinueVideo {
  id: number;
  title: string;
  chapterTitle: string;
  lastMessageAt: string;
}

interface ContinueLearningProps {
  onContinue: (videoId: number, title: string) => void;
}

export function ContinueLearning({ onContinue }: ContinueLearningProps) {
  const [video, setVideo] = useState<ContinueVideo | null>(null);

  useEffect(() => {
    fetch('/api/continue-learning')
      .then((r) => r.json())
      .then((d) => {
        if (d.video) setVideo(d.video);
      })
      .catch(() => {});
  }, []);

  if (!video) return null;

  const lastDate = new Date(video.lastMessageAt);
  const now = new Date();
  const diffMs = now.getTime() - lastDate.getTime();
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const timeLabel =
    diffMins < 1
      ? '刚刚'
      : diffMins < 60
        ? `${diffMins} 分钟前`
        : diffHours < 24
          ? `${diffHours} 小时前`
          : `${Math.floor(diffHours / 24)} 天前`;

  return (
    <div
      className="flex items-center gap-3 p-4 rounded-xl border bg-card hover:bg-accent/30 transition-colors cursor-pointer"
      onClick={() => onContinue(video.id, video.title)}
    >
      <div className="shrink-0 w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
        <Play className="w-5 h-5 text-primary" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium truncate">{video.title}</div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
          <span>上次学到：{video.chapterTitle}</span>
          <span className="flex items-center gap-0.5">
            <Clock className="w-3 h-3" />
            {timeLabel}
          </span>
        </div>
      </div>
      <div className="shrink-0 text-xs font-medium text-primary">继续 →</div>
    </div>
  );
}
