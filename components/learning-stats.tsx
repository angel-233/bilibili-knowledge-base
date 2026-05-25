'use client';

import { useEffect, useState } from 'react';
import { BookOpen, Lightbulb, MessageSquare, Trophy, Brain, Flame } from 'lucide-react';
import Link from 'next/link';

interface StatsData {
  totalVideos: number;
  totalConcepts: number;
  chatVideos: number;
  feynmanAvg: number | null;
  weekVideos: number;
  dueToday: number;
}

interface StreakData {
  currentStreak: number;
  longestStreak: number;
}

export function LearningStats() {
  const [stats, setStats] = useState<StatsData | null>(null);
  const [streak, setStreak] = useState<StreakData | null>(null);

  useEffect(() => {
    fetch('/api/stats')
      .then((r) => r.json())
      .then((d) => {
        if (d.totalVideos !== undefined) setStats(d);
      })
      .catch(() => {});
    fetch('/api/streak')
      .then((r) => r.json())
      .then((d) => {
        if (d.currentStreak !== undefined) setStreak(d);
      })
      .catch(() => {});
  }, []);

  if (!stats) return null;
  if (stats.totalVideos === 0) return null;

  const items = [
    {
      icon: BookOpen,
      label: '总视频',
      value: stats.totalVideos,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
      href: undefined,
    },
    {
      icon: Lightbulb,
      label: '概念数',
      value: stats.totalConcepts,
      color: 'text-amber-600',
      bg: 'bg-amber-50',
      href: undefined,
    },
    {
      icon: MessageSquare,
      label: '对话学习',
      value: stats.chatVideos,
      color: 'text-primary',
      bg: 'bg-primary/10',
      href: undefined,
    },
    {
      icon: Trophy,
      label: '费曼均分',
      value: stats.feynmanAvg ?? '-',
      color: 'text-green-600',
      bg: 'bg-green-50',
      href: undefined,
    },
    {
      icon: Flame,
      label: '连续学习',
      value: streak?.currentStreak ?? 0,
      color: 'text-orange-600',
      bg: 'bg-orange-50',
      href: undefined,
    },
    {
      icon: Brain,
      label: stats.dueToday > 0 ? '今日待复习' : '今日无复习',
      value: stats.dueToday > 0 ? `${stats.dueToday} 张` : '-',
      color: stats.dueToday > 0 ? 'text-rose-600' : 'text-muted-foreground',
      bg: stats.dueToday > 0 ? 'bg-rose-50' : 'bg-muted/50',
      href: stats.dueToday > 0 ? '/reviews' : undefined,
    },
  ];

  return (
    <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
      {items.map((item) => {
        const content = (
          <div
            key={item.label}
            className={`flex flex-col items-center p-3 rounded-xl border bg-background hover:bg-muted/30 transition-colors ${
              item.href ? 'cursor-pointer' : ''
            }`}
          >
            <div className={`w-8 h-8 rounded-lg ${item.bg} flex items-center justify-center mb-1.5`}>
              <item.icon className={`w-4 h-4 ${item.color}`} />
            </div>
            <span className="text-lg font-semibold leading-tight">{item.value}</span>
            <span className="text-xs text-muted-foreground">{item.label}</span>
          </div>
        );
        if (item.href) {
          return (
            <Link href={item.href} key={item.label}>
              {content}
            </Link>
          );
        }
        return content;
      })}
    </div>
  );
}
