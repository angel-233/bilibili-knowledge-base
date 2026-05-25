'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Brain, TrendingUp, Dices } from 'lucide-react';

interface MasteryItem {
  conceptId: number;
  label: string;
  score: number;
  level: 'beginner' | 'familiar' | 'proficient' | 'mastered';
  hasCard: boolean;
}

interface MasteryData {
  total: number;
  learned: number;
  masteredCount: number;
  averageScore: number;
  distribution: {
    beginner: number;
    familiar: number;
    proficient: number;
    mastered: number;
  };
  items: MasteryItem[];
}

const LEVEL_META = {
  beginner: { label: '初学', color: 'bg-red-400', bg: 'bg-red-50', text: 'text-red-600' },
  familiar: { label: '熟悉', color: 'bg-amber-400', bg: 'bg-amber-50', text: 'text-amber-600' },
  proficient: { label: '熟练', color: 'bg-blue-400', bg: 'bg-blue-50', text: 'text-blue-600' },
  mastered: { label: '精通', color: 'bg-green-400', bg: 'bg-green-50', text: 'text-green-600' },
};

export function ConceptMastery() {
  const [data, setData] = useState<MasteryData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/mastery')
      .then((r) => r.json())
      .then((d) => {
        if (d.total !== undefined) setData(d);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return null;
  if (!data || data.total === 0) return null;

  const { total, learned, masteredCount, averageScore, distribution, items } = data;
  const learnedPct = total > 0 ? Math.round((learned / total) * 100) : 0;
  const masteredPct = total > 0 ? Math.round((masteredCount / total) * 100) : 0;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
          <Brain className="w-4 h-4 text-primary" />
          概念掌握度
        </h2>
        <Link
          href="/reviews"
          className="text-xs text-primary hover:text-primary/80 font-medium"
        >
          去复习 →
        </Link>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-3">
        <div className="flex flex-col items-center p-3 rounded-xl border bg-background">
          <div className="text-lg font-semibold">{total}</div>
          <div className="text-xs text-muted-foreground">总概念</div>
        </div>
        <div className="flex flex-col items-center p-3 rounded-xl border bg-background">
          <div className="text-lg font-semibold">{learned}</div>
          <div className="text-xs text-muted-foreground">已学习</div>
        </div>
        <div className="flex flex-col items-center p-3 rounded-xl border bg-background">
          <div className="text-lg font-semibold">{masteredCount}</div>
          <div className="text-xs text-muted-foreground">已精通</div>
        </div>
      </div>

      {/* Overall progress */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground flex items-center gap-1">
            <TrendingUp className="w-3 h-3" />
            整体掌握度
          </span>
          <span className="font-medium">{averageScore} 分</span>
        </div>
        <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-primary rounded-full transition-all"
            style={{ width: `${averageScore}%` }}
          />
        </div>
      </div>

      {/* Distribution bars */}
      <div className="space-y-1.5">
        {(Object.keys(LEVEL_META) as Array<keyof typeof LEVEL_META>).map((key) => {
          const count = distribution[key];
          const pct = total > 0 ? Math.round((count / total) * 100) : 0;
          const meta = LEVEL_META[key];
          return (
            <div key={key} className="flex items-center gap-2">
              <span className={`text-xs w-8 text-right ${meta.text}`}>{meta.label}</span>
              <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                <div
                  className={`h-full ${meta.color} rounded-full transition-all`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className="text-xs text-muted-foreground w-8">{count}</span>
            </div>
          );
        })}
      </div>

      {/* Mini heatmap */}
      {items.length > 0 && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground flex items-center gap-1">
              <Dices className="w-3 h-3" />
              概念热力图
            </span>
            <span className="text-xs text-muted-foreground">最近 {items.length} 个</span>
          </div>
          <div className="flex flex-wrap gap-1">
            {items.map((item) => (
              <div
                key={item.conceptId}
                title={`${item.label} · ${item.score}分 · ${LEVEL_META[item.level].label}`}
                className={`w-5 h-5 rounded-sm ${LEVEL_META[item.level].color} ${
                  !item.hasCard ? 'opacity-40' : ''
                }`}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
