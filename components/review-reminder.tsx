'use client';

import { useEffect, useState } from 'react';
import { Bell, ArrowRight, X } from 'lucide-react';
import Link from 'next/link';

export function ReviewReminder() {
  const [dueCount, setDueCount] = useState(0);
  const [newCount, setNewCount] = useState(0);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    fetch('/api/reviews/stats')
      .then((r) => r.json())
      .then((d) => {
        if (d.dueToday > 0) {
          setDueCount(d.dueToday);
          setNewCount(d.newCards || 0);
        }
      })
      .catch(() => {});
  }, []);

  if (dueCount === 0 || dismissed) return null;

  return (
    <div className="flex items-center gap-3 p-3 rounded-xl border bg-amber-50 border-amber-200 text-amber-800">
      <Bell className="w-4 h-4 shrink-0 text-amber-600" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium">
          今日待复习 {dueCount} 张
          {newCount > 0 && (
            <span className="font-normal">（含新卡 {newCount} 张）</span>
          )}
        </p>
      </div>
      <Link
        href="/reviews"
        className="flex items-center gap-0.5 text-sm font-medium text-amber-700 hover:text-amber-900 shrink-0"
      >
        去复习
        <ArrowRight className="w-3.5 h-3.5" />
      </Link>
      <button
        onClick={() => setDismissed(true)}
        className="p-1 rounded-md hover:bg-amber-100 shrink-0"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
