'use client';

import { useEffect, useState } from 'react';
import { Brain, Calendar, Sparkles, BookOpen } from 'lucide-react';
import Link from 'next/link';

interface ReviewStats {
  total: number;
  dueToday: number;
  newCards: number;
}

export function ReviewDashboard() {
  const [stats, setStats] = useState<ReviewStats | null>(null);

  useEffect(() => {
    fetch('/api/reviews/stats')
      .then((r) => r.json())
      .then((d) => {
        if (d.total !== undefined) setStats(d);
      })
      .catch(() => {});
  }, []);

  if (!stats) return null;

  return (
    <Link href="/reviews">
      <div className="flex items-center gap-3 p-3 rounded-xl border bg-background hover:bg-muted/30 transition-colors cursor-pointer">
        <div className="shrink-0 w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center">
          <Brain className="w-5 h-5 text-amber-700" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">今日复习</span>
            {stats.dueToday > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-medium">
                {stats.dueToday} 张待复习
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 text-xs text-muted-foreground mt-0.5">
            <span className="flex items-center gap-0.5">
              <BookOpen className="w-3 h-3" /> {stats.total} 总卡片
            </span>
            <span className="flex items-center gap-0.5">
              <Sparkles className="w-3 h-3" /> {stats.newCards} 新卡片
            </span>
          </div>
        </div>
        <Calendar className="w-4 h-4 text-muted-foreground shrink-0" />
      </div>
    </Link>
  );
}
