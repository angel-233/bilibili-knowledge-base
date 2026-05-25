'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';

export function GraphTour() {
  const [showTour, setShowTour] = useState(false);

  useEffect(() => {
    const seen = localStorage.getItem('kg_tour_seen');
    if (!seen) {
      // Delay slightly to let the graph render first
      const t = setTimeout(() => setShowTour(true), 800);
      return () => clearTimeout(t);
    }
  }, []);

  const dismiss = () => {
    localStorage.setItem('kg_tour_seen', '1');
    setShowTour(false);
  };

  return (
    <>
      {/* First-time overlay */}
      {showTour && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
          onClick={dismiss}
        >
          <div
            className="bg-surface rounded-xl shadow-xl p-6 max-w-sm w-full mx-4 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-4xl mb-3">🌌</div>
            <h2 className="text-lg font-semibold mb-2">你的知识星空</h2>
            <p className="text-sm text-muted-foreground mb-1">
              点击任意节点查看它来自哪些视频、与哪些概念相关
            </p>
            <p className="text-sm text-muted-foreground mb-5">
              双击节点可跳回该视频继续学习
            </p>
            <Button onClick={dismiss} className="w-full">
              开始探索
            </Button>
          </div>
        </div>
      )}

      {/* Mini legend */}
      {!showTour && (
        <div className="fixed bottom-4 left-4 z-40 bg-background/80 backdrop-blur rounded-lg border shadow-sm px-3 py-2 text-xs text-muted-foreground opacity-70 hover:opacity-100 transition-opacity"
        >
          <div className="flex items-center gap-2 mb-1">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#3B82F6]" />
            <span>概念节点 — 大小 = 出现频率</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-block w-6 h-px bg-[#CBD5E1]" />
            <span>灰线 = 关联</span>
          </div>
        </div>
      )}
    </>
  );
}
